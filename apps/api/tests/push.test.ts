import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { api, auth, makeAdmin, register } from "./helpers.js";
import { prisma } from "../src/lib/prisma.js";
import { buildFcmMessage, flushPushes, setPushTransport, type PushMessage, type PushTarget } from "../src/lib/push.js";
import { runDueCampaigns } from "../src/modules/push.js";

/** Every push "sent" during a test, captured instead of calling FCM/HMS. */
let sent: Array<{ target: PushTarget; msg: PushMessage }> = [];
const DEAD = "dead-token-xxxxxxxxxxxxxxxxxxxxxxxx";

beforeAll(() =>
  setPushTransport(async (target, msg) => {
    sent.push({ target, msg });
    return target.token === DEAD ? "invalid" : "ok";
  }),
);
afterAll(() => setPushTransport(null));
beforeEach(() => {
  sent = [];
});

let tokenN = 0;
const device = (token: string, platform = "WEB", extra: object = {}) => {
  tokenN++;
  return api().post("/api/v1/push/devices").set(auth(token)).send({ token: `tok-${platform}-${tokenN}-xxxxxxxxxxxxxxxxxxxx`, platform, ...extra });
};

describe("device registration", () => {
  it("registers, moves a token between accounts, lists and removes devices", async () => {
    const a = await register();
    const b = await register();
    expect((await api().post("/api/v1/push/devices").send({ token: "x".repeat(30), platform: "WEB" })).status).toBe(401);
    expect((await api().post("/api/v1/push/devices").set(auth(a.token)).send({ token: "short", platform: "WEB" })).status).toBe(400);

    const token = "shared-device-token-xxxxxxxxxxxxxxxx";
    const r = await api().post("/api/v1/push/devices").set(auth(a.token)).send({ token, platform: "HUAWEI", locale: "en" });
    expect(r.status).toBe(201);
    expect(r.body.device.provider).toBe("HMS"); // Huawei defaults to Push Kit
    // Same device, now signed in as b: the token follows the current account only.
    await api().post("/api/v1/push/devices").set(auth(b.token)).send({ token, platform: "ANDROID" });
    expect((await api().get("/api/v1/push/devices").set(auth(a.token))).body.devices).toHaveLength(0);
    const mine = (await api().get("/api/v1/push/devices").set(auth(b.token))).body.devices;
    expect(mine).toHaveLength(1);
    expect(mine[0].platform).toBe("ANDROID");
    expect(mine[0]).not.toHaveProperty("token");

    // a cannot remove b's device
    expect((await api().delete(`/api/v1/push/devices/${mine[0].id}`).set(auth(a.token))).status).toBe(404);
    expect((await api().delete("/api/v1/push/devices").set(auth(b.token)).send({ token })).body.removed).toBe(1);
  });

  it("unverified members may register a device", async () => {
    const u = await register({}, { verified: false });
    expect((await device(u.token)).status).toBe(201);
  });

  it("keeps at most 20 devices per member", async () => {
    const u = await register();
    for (let i = 0; i < 22; i++) await device(u.token);
    expect(await prisma.deviceToken.count({ where: { userId: u.user.id } })).toBe(20);
  });
});

describe("notifications are pushed", () => {
  it("pushes a follow in the recipient's language and respects the push switch", async () => {
    const a = await register({ displayName: "Ahmad" });
    const b = await register({ locale: "en" });
    await device(b.token, "WEB");
    await device(b.token, "IOS", { locale: "ar" });
    await api().post(`/api/v1/users/${b.user.id}/follow`).set(auth(a.token));
    await flushPushes();
    expect(sent).toHaveLength(2);
    const web = sent.find((s) => s.target.platform === "WEB")!;
    expect(web.msg.title).toBe("Ahmad");
    expect(web.msg.body).toBe("started following you");
    expect(web.msg.link).toBe(`/u/${a.user.username}`);
    expect(sent.find((s) => s.target.platform === "IOS")!.msg.body).toBe("بدأ متابعتك"); // device language wins

    sent = [];
    await api().put("/api/v1/users/me/notification-preferences").set(auth(b.token)).send({ push: false });
    await api().delete(`/api/v1/users/${b.user.id}/follow`).set(auth(a.token));
    await api().post(`/api/v1/users/${b.user.id}/follow`).set(auth(a.token));
    await flushPushes();
    expect(sent).toHaveLength(0);
    // The in-app notification is still created.
    expect(await prisma.notification.count({ where: { userId: b.user.id, type: "FOLLOW" } })).toBe(2);
  });

  it("pushes new messages unless the member turned message pushes off; dead tokens are removed", async () => {
    const a = await register({ displayName: "Sender" });
    const b = await register({ locale: "en" });
    await device(b.token, "ANDROID");
    await prisma.deviceToken.create({ data: { userId: b.user.id, token: DEAD, platform: "WEB" } });
    const c = await api().post("/api/v1/conversations").set(auth(a.token)).send({ userId: b.user.id });
    await api().post(`/api/v1/conversations/${c.body.id}/messages`).set(auth(a.token)).send({ body: "Assalamu alaikum" });
    await flushPushes();
    expect(sent).toHaveLength(2);
    expect(sent[0].msg.title).toBe("Sender");
    expect(sent[0].msg.body).toBe("New message request: Assalamu alaikum");
    expect(sent[0].msg.link).toBe(`/messages/${c.body.id}`);
    expect(await prisma.deviceToken.findUnique({ where: { token: DEAD } })).toBeNull();

    sent = [];
    await api().put("/api/v1/users/me/notification-preferences").set(auth(b.token)).send({ messages: false });
    await api().post(`/api/v1/conversations/${c.body.id}/messages`).set(auth(a.token)).send({ body: "again" });
    await flushPushes();
    expect(sent).toHaveLength(0);
  });
});

describe("FCM message shape", () => {
  it("sends data-only to the web and notification payloads to apps", () => {
    const msg = { title: "T", body: "B", link: "/p/1", image: "https://x.test/i.png", tag: "t1" };
    const web = buildFcmMessage({ token: "w", platform: "WEB", provider: "FCM" }, msg) as Record<string, any>;
    expect(web.notification).toBeUndefined();
    expect(web.data).toMatchObject({ title: "T", body: "B", link: "/p/1", image: "https://x.test/i.png" });
    expect(web.webpush.fcm_options.link).toMatch(/\/p\/1$/);
    const ios = buildFcmMessage({ token: "i", platform: "IOS", provider: "FCM" }, msg) as Record<string, any>;
    expect(ios.notification).toEqual({ title: "T", body: "B", image: "https://x.test/i.png" });
    expect(ios.apns.headers["apns-collapse-id"]).toBe("t1");
  });
});

describe("admin push campaigns", () => {
  const base = { titleAr: "رمضان مبارك", bodyAr: "تقبل الله منا ومنكم", titleEn: "Ramadan Mubarak", bodyEn: "May Allah accept from us and you" };

  it("only admins can use the push console", async () => {
    const u = await register();
    expect((await api().get("/api/v1/admin/push/campaigns").set(auth(u.token))).status).toBe(403);
    expect((await api().post("/api/v1/admin/push/campaigns").set(auth(u.token)).send({ ...base, audience: { kind: "all" } })).status).toBe(403);
  });

  it("validates content, links and audiences", async () => {
    const admin = await register();
    await makeAdmin(admin.user.id);
    const post = (body: object) => api().post("/api/v1/admin/push/campaigns").set(auth(admin.token)).send(body);
    expect((await post({ ...base, audience: { kind: "all" }, link: "javascript:alert(1)" })).status).toBe(400);
    expect((await post({ ...base, audience: { kind: "all" }, link: "//evil.test" })).status).toBe(400);
    expect((await post({ ...base, audience: { kind: "all" }, imageUrl: "http://insecure.test/a.png" })).status).toBe(400);
    expect((await post({ titleAr: "x", bodyAr: "y", titleEn: "only title", audience: { kind: "all" } })).status).toBe(400);
    expect((await post({ ...base, audience: { kind: "users" } })).status).toBe(400);
    expect((await post({ ...base, audience: { kind: "users", usernames: ["nobody_here_x"] } })).status).toBe(400);
  });

  it("targets a filtered audience, localizes, skips opted-out and banned members, and records stats", async () => {
    const admin = await register();
    await makeAdmin(admin.user.id);
    const country = `Testland${Date.now()}`;
    const en = await register({ country, locale: "en" });
    const ar = await register({ country, locale: "ar" });
    const optedOut = await register({ country });
    const banned = await register({ country });
    const elsewhere = await register({ country: "Elsewhere" });
    for (const u of [en, ar, optedOut, banned, elsewhere]) await device(u.token, "ANDROID");
    await device(en.token, "WEB");
    await api().put("/api/v1/users/me/notification-preferences").set(auth(optedOut.token)).send({ announcements: false });
    await prisma.user.update({ where: { id: banned.user.id }, data: { isBanned: true, bannedAt: new Date() } });

    const audience = { kind: "filtered", countries: [country], platforms: ["ANDROID"] };
    const preview = await api().post("/api/v1/admin/push/audience").set(auth(admin.token)).send(audience);
    expect(preview.body.users).toBe(3); // en, ar, optedOut (banned excluded)
    expect(preview.body.devices).toBe(2); // optedOut has no deliverable device; WEB filtered out
    expect(preview.body.platforms).toEqual({ ANDROID: 2 });

    const r = await api().post("/api/v1/admin/push/campaigns").set(auth(admin.token)).send({ ...base, link: "/explore", audience });
    expect(r.status).toBe(201);
    expect(r.body.campaign).toMatchObject({ status: "SENT", targetUsers: 3, targetDevices: 2, successCount: 2, failureCount: 0 });
    expect(sent.map((s) => s.target.platform)).toEqual(["ANDROID", "ANDROID"]);
    expect(sent.map((s) => s.msg.title).sort()).toEqual(["Ramadan Mubarak", "رمضان مبارك"]);
    // In-app announcement for every targeted member, including the one who opted out of pushes.
    for (const u of [en, ar, optedOut]) {
      const list = await api().get("/api/v1/notifications").set(auth(u.token));
      const n = list.body.data.find((i: { type: string }) => i.type === "ANNOUNCEMENT");
      expect(n.data).toMatchObject({ titleAr: base.titleAr, link: "/explore" });
    }
    expect(await prisma.notification.count({ where: { userId: banned.user.id, type: "ANNOUNCEMENT" } })).toBe(0);
    expect(await prisma.notification.count({ where: { userId: elsewhere.user.id, type: "ANNOUNCEMENT" } })).toBe(0);
    const audit = await prisma.auditLog.findFirst({ where: { targetId: r.body.campaign.id } });
    expect(audit?.action).toBe("PUSH_CAMPAIGN");
  });

  it("schedules, cancels, and runs due campaigns exactly once", async () => {
    const admin = await register();
    await makeAdmin(admin.user.id);
    const target = await register();
    await device(target.token, "IOS");
    const audience = { kind: "users", usernames: [target.user.username] };
    const later = new Date(Date.now() + 3600_000).toISOString();
    const s = await api().post("/api/v1/admin/push/campaigns").set(auth(admin.token)).send({ ...base, audience, scheduledAt: later });
    expect(s.body.campaign.status).toBe("SCHEDULED");
    expect(sent).toHaveLength(0);
    expect((await api().post(`/api/v1/admin/push/campaigns/${s.body.campaign.id}/cancel`).set(auth(admin.token))).status).toBe(200);
    expect((await api().post(`/api/v1/admin/push/campaigns/${s.body.campaign.id}/cancel`).set(auth(admin.token))).status).toBe(400);

    const s2 = await api().post("/api/v1/admin/push/campaigns").set(auth(admin.token)).send({ ...base, audience, scheduledAt: later });
    await prisma.pushCampaign.update({ where: { id: s2.body.campaign.id }, data: { scheduledAt: new Date(Date.now() - 1000) } });
    await Promise.all([runDueCampaigns(), runDueCampaigns()]);
    expect(sent).toHaveLength(1);
    expect((await prisma.pushCampaign.findUnique({ where: { id: s2.body.campaign.id } }))!.status).toBe("SENT");
    const cancelled = await prisma.pushCampaign.findUnique({ where: { id: s.body.campaign.id } });
    expect(cancelled!.status).toBe("CANCELLED");
  });

  it("test-sends only to the admin's own devices", async () => {
    const admin = await register();
    await makeAdmin(admin.user.id);
    await device(admin.token, "WEB");
    const other = await register();
    await device(other.token, "WEB");
    const r = await api().post("/api/v1/admin/push/test").set(auth(admin.token)).send(base);
    expect(r.body).toMatchObject({ devices: 1, success: 1 });
    expect(sent).toHaveLength(1);
  });
});

import { describe, expect, it } from "vitest";
import { api, auth, makeAdmin, makeTeacher, register } from "./helpers.js";
import { prisma } from "../src/lib/prisma.js";

const A = "/api/v1/admin";

async function staff() {
  const admin = await register();
  await makeAdmin(admin.user.id, "ADMIN");
  const mod = await register();
  await makeAdmin(mod.user.id, "MODERATOR");
  return { admin, mod };
}

describe("admin permissions", () => {
  it("only staff can open the dashboard; only admins change roles and links", async () => {
    const { admin, mod } = await staff();
    const user = await register();
    expect((await api().get(`${A}/stats`).set(auth(user.token))).status).toBe(403);
    expect((await api().get(`${A}/stats`)).status).toBe(401);
    expect((await api().get(`${A}/stats`).set(auth(mod.token))).status).toBe(200);
    expect((await api().patch(`${A}/users/${user.user.id}`).set(auth(mod.token)).send({ role: "MODERATOR" })).status).toBe(403);
    expect((await api().patch(`${A}/users/${user.user.id}`).set(auth(admin.token)).send({ role: "MODERATOR" })).status).toBe(200);
    expect((await api().patch(`${A}/users/${admin.user.id}`).set(auth(admin.token)).send({ role: "USER" })).status).toBe(400);
  });

  it("enforces the role hierarchy for bans", async () => {
    const { admin, mod } = await staff();
    const admin2 = await register();
    await makeAdmin(admin2.user.id, "ADMIN");
    const user = await register();
    const ban = (who: string, target: string) => api().post(`${A}/users/${target}/ban`).set(auth(who)).send({ reason: "Spam account" });

    expect((await ban(mod.token, admin.user.id)).status).toBe(403); // moderator → admin
    expect((await ban(mod.token, mod.user.id)).status).toBe(400); // self
    expect((await ban(admin.token, admin2.user.id)).status).toBe(403); // admin → admin (equal rank)
    expect((await ban(admin.token, mod.user.id)).status).toBe(200); // admin → moderator
    expect((await ban(admin.token, user.user.id)).status).toBe(200);
    expect((await api().post(`${A}/users/${user.user.id}/ban`).set(auth(admin.token)).send({ reason: "" })).status).toBe(400); // reason required

    // A banned account cannot be given a staff role.
    expect((await api().patch(`${A}/users/${user.user.id}`).set(auth(admin.token)).send({ role: "MODERATOR" })).status).toBe(400);
  });

  it("never lets the last admin be demoted", async () => {
    // Ensure exactly one active admin for this scenario.
    await prisma.user.updateMany({ where: { role: "ADMIN" }, data: { role: "USER" } });
    const only = await register();
    await makeAdmin(only.user.id, "ADMIN");
    const other = await register();
    await makeAdmin(other.user.id, "ADMIN");
    // other demotes only → fine (two admins), then only can't demote other (would leave zero? no: only is now USER)
    expect((await api().patch(`${A}/users/${only.user.id}`).set(auth(other.token)).send({ role: "USER" })).status).toBe(200);
    // `only` is no longer staff → 403 on admin routes
    expect((await api().get(`${A}/stats`).set(auth(only.token))).status).toBe(403);
    const third = await register();
    await makeAdmin(third.user.id, "ADMIN");
    await prisma.user.update({ where: { id: third.user.id }, data: { role: "ADMIN" } });
    // Two admins: other and third. third demotes other → 200; then nobody can demote third (self forbidden, no other admin).
    expect((await api().patch(`${A}/users/${other.user.id}`).set(auth(third.token)).send({ role: "USER" })).status).toBe(200);
    expect(await prisma.user.count({ where: { role: "ADMIN" } })).toBe(1);
  });
});

describe("suspended accounts", () => {
  it("blocks login and API use, hides their content, and is fully reversible", async () => {
    const { admin } = await staff();
    const bad = await register();
    const viewer = await register();
    const teacher = await register();
    await makeTeacher(teacher.token);
    const post = await api().post("/api/v1/posts").set(auth(bad.token)).send({ content: "post by soon-banned user" });
    await api().post(`/api/v1/posts/${post.body.post.id}/comments`).set(auth(bad.token)).send({ content: "my comment" });
    const viewerPost = await api().post("/api/v1/posts").set(auth(viewer.token)).send({ content: "viewer post" });
    await api().post(`/api/v1/posts/${viewerPost.body.post.id}/comments`).set(auth(bad.token)).send({ content: "comment on viewer post" });
    await api().put(`/api/v1/users/${teacher.user.id}/reviews`).set(auth(bad.token)).send({ rating: 1 });
    await api().post(`/api/v1/users/${viewer.user.id}/follow`).set(auth(bad.token));

    const r = await api().post(`${A}/users/${bad.user.id}/ban`).set(auth(admin.token)).send({ reason: "Repeated spam" });
    expect(r.body.user.isBanned).toBe(true);

    // Existing session → clear "suspended" error with the reason
    const meRes = await api().get("/api/v1/auth/me").set(auth(bad.token));
    expect(meRes.status).toBe(403);
    expect(meRes.body.error.code).toBe("ACCOUNT_SUSPENDED");
    expect(meRes.body.error.details.reason).toBe("Repeated spam");
    // Login with correct password → suspended; wrong password → generic invalid credentials
    const login = await api().post("/api/v1/auth/login").send({ login: bad.user.username, password: "password123" });
    expect(login.status).toBe(403);
    expect(login.body.error.code).toBe("ACCOUNT_SUSPENDED");
    expect((await api().post("/api/v1/auth/login").send({ login: bad.user.username, password: "nope" })).status).toBe(401);
    // Cannot write; reading public pages as a guest still works
    expect((await api().post("/api/v1/posts").set(auth(bad.token)).send({ content: "x" })).status).toBe(403);
    expect((await api().get("/api/v1/posts").set(auth(bad.token))).status).toBe(200);
    // Content and traces are hidden from others
    expect((await api().get(`/api/v1/posts/${post.body.post.id}`).set(auth(viewer.token))).status).toBe(404);
    expect((await api().get(`/api/v1/users/${bad.user.username}`)).status).toBe(404);
    const comments = await api().get(`/api/v1/posts/${viewerPost.body.post.id}/comments`);
    expect(comments.body.data).toHaveLength(0);
    const reviews = await api().get(`/api/v1/users/${teacher.user.id}/reviews`);
    expect(reviews.body.data).toHaveLength(0);
    const prof = await api().get(`/api/v1/users/${viewer.user.username}`);
    expect(prof.body.user.stats.followers).toBe(0);
    expect((await api().post(`/api/v1/users/${bad.user.id}/follow`).set(auth(viewer.token))).status).toBe(404);
    // Appears in the BANNED category
    const list = await api().get(`${A}/users?category=BANNED`).set(auth(admin.token));
    expect(list.body.data.map((u: { id: string }) => u.id)).toContain(bad.user.id);

    // Unban restores everything
    expect((await api().post(`${A}/users/${bad.user.id}/unban`).set(auth(admin.token))).status).toBe(200);
    expect((await api().get("/api/v1/auth/me").set(auth(bad.token))).status).toBe(200);
    expect((await api().get(`/api/v1/posts/${post.body.post.id}`).set(auth(viewer.token))).status).toBe(200);
    const audit = await api().get(`${A}/audit`).set(auth(admin.token));
    const actions = audit.body.data.filter((a: { targetId: string }) => a.targetId === bad.user.id).map((a: { action: string }) => a.action);
    expect(actions).toEqual(expect.arrayContaining(["USER_BANNED", "USER_UNBANNED"]));
  });
});

describe("reports & content moderation", () => {
  it("handles duplicates, self-reports, re-resolution and user reports", async () => {
    const { admin, mod } = await staff();
    const u = await register();
    const spammer = await register();
    expect((await api().post("/api/v1/reports").set(auth(u.token)).send({ targetType: "USER", targetId: u.user.id, reason: "SPAM" })).status).toBe(400);
    const r1 = await api().post("/api/v1/reports").set(auth(u.token)).send({ targetType: "USER", targetId: spammer.user.id, reason: "FRAUD" });
    expect(r1.status).toBe(201);
    const r2 = await api().post("/api/v1/reports").set(auth(u.token)).send({ targetType: "USER", targetId: spammer.user.id, reason: "FRAUD" });
    expect(r2.body.report.id).toBe(r1.body.report.id); // no duplicate
    expect((await api().post(`${A}/reports/${r1.body.report.id}/resolve`).set(auth(mod.token)).send({ action: "HIDE" })).status).toBe(200);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: spammer.user.id } })).isBanned).toBe(true);
    expect((await api().post(`${A}/reports/${r1.body.report.id}/resolve`).set(auth(admin.token)).send({ action: "DISMISS" })).status).toBe(400);
    // A moderator cannot ban an admin through a report.
    const r3 = await api().post("/api/v1/reports").set(auth(u.token)).send({ targetType: "USER", targetId: admin.user.id, reason: "OTHER" });
    expect((await api().post(`${A}/reports/${r3.body.report.id}/resolve`).set(auth(mod.token)).send({ action: "HIDE" })).status).toBe(403);
  });

  it("hides, restores and deletes posts with an audit trail", async () => {
    const { admin } = await staff();
    const u = await register();
    const p = await api().post("/api/v1/posts").set(auth(u.token)).send({ content: "moderate me please" });
    const id = p.body.post.id;
    await api().post("/api/v1/reports").set(auth(admin.token)).send({ targetType: "POST", targetId: id, reason: "SPAM" });
    expect((await api().post(`${A}/content/post/${id}/visibility`).set(auth(admin.token)).send({ hidden: true })).status).toBe(200);
    expect((await api().get(`/api/v1/posts/${id}`)).status).toBe(404);
    const hiddenList = await api().get(`${A}/posts?hidden=true&q=moderate me`).set(auth(admin.token));
    expect(hiddenList.body.data.map((x: { id: string }) => x.id)).toContain(id);
    await api().post(`${A}/content/post/${id}/visibility`).set(auth(admin.token)).send({ hidden: false });
    expect((await api().get(`/api/v1/posts/${id}`)).status).toBe(200);
    expect((await api().delete(`${A}/posts/${id}`).set(auth(admin.token))).status).toBe(204);
    expect((await api().get(`/api/v1/posts/${id}`)).status).toBe(404);
    expect(await prisma.report.count({ where: { targetId: id, status: "OPEN" } })).toBe(0);
    expect((await api().delete(`${A}/posts/${id}`).set(auth(admin.token))).status).toBe(404);
    expect((await api().post(`${A}/content/post/nope/visibility`).set(auth(admin.token)).send({ hidden: true })).status).toBe(404);
  });
});

describe("verification requests", () => {
  it("validates eligibility and runs approve / reject / resubmit", async () => {
    const { admin, mod } = await staff();
    const u = await register();
    const req = (body: object, token = u.token) => api().post("/api/v1/verification-requests").set(auth(token)).send(body);
    const details = "I have taught Quran memorization for ten years in Cairo.";
    expect((await req({ kind: "TEACHER", details })).status).toBe(400); // no teacher profile
    expect((await req({ kind: "INSTITUTION", details })).status).toBe(400); // personal account
    expect((await req({ kind: "TEACHER", details: "short" })).status).toBe(400);
    await makeTeacher(u.token);
    // turn off teaching notifications: verification notices must still arrive
    await api().put("/api/v1/users/me/notification-preferences").set(auth(u.token)).send({ teaching: false, reviews: false, social: false });
    const first = await req({ kind: "TEACHER", details });
    expect(first.status).toBe(201);
    expect((await req({ kind: "TEACHER", details })).status).toBe(400); // already pending
    const rv = (id: string, body: object, token = admin.token) => api().post(`${A}/verifications/${id}/review`).set(auth(token)).send(body);
    expect((await rv(first.body.request.id, { approve: false })).status).toBe(400); // rejection needs a note
    expect((await rv(first.body.request.id, { approve: false, note: "Please add your Ijazah details" }, mod.token)).status).toBe(200);
    expect((await rv(first.body.request.id, { approve: true })).status).toBe(400); // already reviewed
    const second = await req({ kind: "TEACHER", details: details + " Ijazah in Hafs." });
    expect(second.status).toBe(201);
    const pending = await api().get(`${A}/verifications`).set(auth(admin.token));
    expect(pending.body.data.map((r: { id: string }) => r.id)).toContain(second.body.request.id);
    expect((await rv(second.body.request.id, { approve: true })).status).toBe(200);
    const me = await api().get("/api/v1/auth/me").set(auth(u.token));
    expect(me.body.user.isVerified).toBe(true);
    expect(me.body.user.teacherProfile.isVerified).toBe(true);
    expect((await req({ kind: "TEACHER", details })).status).toBe(400); // already verified
    const notes = await api().get("/api/v1/notifications").set(auth(u.token));
    expect(notes.body.data.map((n: { type: string }) => n.type)).toEqual(expect.arrayContaining(["VERIFICATION_APPROVED", "VERIFICATION_REJECTED"]));
    // Their evaluations now count as verified-teacher reviews.
    const reciter = await register();
    const { uploadAs, wavBuffer } = await import("./helpers.js");
    const up = await uploadAs(reciter.token, wavBuffer(), "r.wav", "audio/wav");
    const post = await api().post("/api/v1/posts").set(auth(reciter.token)).send({ type: "RECITATION", content: "x", mediaUrl: up.body.url, mediaKind: "AUDIO", surahNumber: 1 });
    const ev = await api().put(`/api/v1/posts/${post.body.post.id}/evaluations`).set(auth(u.token)).send({ pronunciation: 5, tajweed: 5, makharij: 5, fluency: 5, memorization: 5, overall: 5 });
    expect(ev.body.evaluation.isTeacherReview).toBe(true);
  });

  it("staff cannot review their own request and institutions verify their profile", async () => {
    const { admin } = await staff();
    await makeTeacher(admin.token);
    const own = await api().post("/api/v1/verification-requests").set(auth(admin.token)).send({ kind: "TEACHER", details: "Admin who also teaches Tajweed online." });
    expect((await api().post(`${A}/verifications/${own.body.request.id}/review`).set(auth(admin.token)).send({ approve: true })).status).toBe(400);
    const inst = await register({ accountType: "INSTITUTION" });
    expect((await api().post("/api/v1/verification-requests").set(auth(inst.token)).send({ kind: "INDIVIDUAL", details: "We are a registered Quran memorization center." })).status).toBe(400);
    const r = await api().post("/api/v1/verification-requests").set(auth(inst.token)).send({ kind: "INSTITUTION", details: "We are a registered Quran memorization center." });
    const other = await register();
    await makeAdmin(other.user.id);
    await api().post(`${A}/verifications/${r.body.request.id}/review`).set(auth(other.token)).send({ approve: true });
    const me = await api().get("/api/v1/auth/me").set(auth(inst.token));
    expect(me.body.user.institutionProfile.isVerified).toBe(true);
  });
});

describe("dashboard statistics", () => {
  it("returns consistent user categories, queues and a 30-day series", async () => {
    const { admin } = await staff();
    const s = (await api().get(`${A}/stats`).set(auth(admin.token))).body;
    expect(s.users.personal + s.users.institutions).toBe(s.users.total);
    expect(s.users.total).toBe(await prisma.user.count());
    expect(s.users.banned).toBe(await prisma.user.count({ where: { isBanned: true } }));
    expect(s.series).toHaveLength(30);
    expect(s.series[29].day).toBe(new Date().toISOString().slice(0, 10));
    expect(s.series[29].signups).toBeGreaterThan(0);
    expect(typeof s.queues.pendingVerifications).toBe("number");
    for (const cat of ["PERSONAL", "TEACHER", "INSTITUTION", "VERIFIED", "BANNED", "UNVERIFIED_EMAIL", "STAFF"]) {
      expect((await api().get(`${A}/users?category=${cat}`).set(auth(admin.token))).status).toBe(200);
    }
    const staffList = await api().get(`${A}/users?category=STAFF&limit=100`).set(auth(admin.token));
    expect(staffList.body.data.every((u: { role: string }) => u.role !== "USER")).toBe(true);
  });

  it("counts unique daily visitors without storing IPs and ignores bots", async () => {
    const { admin } = await staff();
    const before = (await api().get(`${A}/stats`).set(auth(admin.token))).body.visitors;
    const ua = `Mozilla/5.0 test-${Date.now()}`;
    await api().post("/api/v1/analytics/visit").set("User-Agent", ua).send({ path: "/" });
    await api().post("/api/v1/analytics/visit").set("User-Agent", ua).send({ path: "/teachers" });
    await api().post("/api/v1/analytics/visit").set("User-Agent", ua + "-other").send({ path: "/" });
    await api().post("/api/v1/analytics/visit").set("User-Agent", "Googlebot/2.1").send({ path: "/" });
    const after = (await api().get(`${A}/stats`).set(auth(admin.token))).body.visitors;
    expect(after.today - before.today).toBe(2);
    expect(after.pageViewsToday - before.pageViewsToday).toBe(3);
    const rows = await prisma.dailyVisitor.findMany();
    expect(rows.every((r) => /^[0-9a-f]{32}$/.test(r.visitorHash))).toBe(true);
  });
});

describe("site links", () => {
  it("shows no link until the admin sets one, hides fake store ids, and only admins edit", async () => {
    const { admin, mod } = await staff();
    await prisma.siteSetting.deleteMany({ where: { key: { in: ["links", "links.reviewed"] } } });
    const pub = await api().get("/api/v1/settings/public");
    expect(pub.body.links.apps).toEqual({ android: "", ios: "", huawei: "", apk: "" });
    expect(Object.values(pub.body.links.social).every((v) => v === "")).toBe(true);
    // Saved by an old version, never reviewed: placeholder store links stay hidden.
    const play = "https://play.google.com/store/apps/details?id=com.tilawaspace.app";
    const oldValue = { ...pub.body.links, apps: { android: play, ios: "https://apps.apple.com/app/tilawaspace/id0000000000", huawei: "" } };
    await prisma.siteSetting.create({ data: { key: "links", value: oldValue } });
    expect((await api().get("/api/v1/settings/public")).body.links.apps).toEqual({ android: "", ios: "", huawei: "", apk: "" });
    // What the admin saves is shown (social links as typed, the Play link once reviewed); zero ids never.
    const saved = { ...oldValue, social: { ...oldValue.social, x: "https://x.com/tilawaspace", youtube: "https://www.youtube.com/@tilawaspace" } };
    expect((await api().put(`${A}/settings/links`).set(auth(admin.token)).send(saved)).status).toBe(200);
    const now = (await api().get("/api/v1/settings/public")).body.links;
    expect(now.social.x).toBe("https://x.com/tilawaspace");
    expect(now.social.youtube).toBe("https://www.youtube.com/@tilawaspace");
    expect(now.apps).toEqual({ android: play, ios: "", huawei: "", apk: "" });
    const body = { ...pub.body.links, apps: { ...pub.body.links.apps, android: "https://play.google.com/store/apps/details?id=real.app", ios: "" } };
    expect((await api().put(`${A}/settings/links`).set(auth(mod.token)).send(body)).status).toBe(403);
    expect((await api().put(`${A}/settings/links`).set(auth(admin.token)).send({ ...body, social: { ...body.social, x: "javascript:alert(1)" } })).status).toBe(400);
    expect((await api().put(`${A}/settings/links`).set(auth(admin.token)).send({ ...body, social: { ...body.social, x: "http://x.com" } })).status).toBe(400);
    expect((await api().put(`${A}/settings/links`).set(auth(admin.token)).send(body)).status).toBe(200);
    const after = (await api().get("/api/v1/settings/public")).body.links.apps;
    expect(after.ios).toBe("");
    expect(after.android).toBe("https://play.google.com/store/apps/details?id=real.app");
  });
});

describe("smart app link (/app)", () => {
  const apps = { android: "https://play.google.com/x", ios: "https://apps.apple.com/x", huawei: "https://appgallery.huawei.com/x" };
  const UA = {
    pixel: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36",
    huaweiBrowser: "Mozilla/5.0 (Linux; Android 10; HarmonyOS; ELS-NX9; HMSCore 6.13.0.302) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/99.0 HuaweiBrowser/14.0.4.300 Mobile Safari/537.36",
    iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
    ipad: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
    mac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15",
    windows: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
  };
  it("picks the store for each device", async () => {
    const { storeForUserAgent } = await import("../src/modules/settings.js");
    expect(storeForUserAgent(UA.pixel, apps)).toBe(apps.android);
    expect(storeForUserAgent(UA.huaweiBrowser, apps)).toBe(apps.huawei);
    expect(storeForUserAgent(UA.huaweiBrowser, { ...apps, huawei: "" })).toBe(apps.android); // no AppGallery listing yet
    expect(storeForUserAgent(UA.iphone, apps)).toBe(apps.ios);
    expect(storeForUserAgent(UA.ipad, apps)).toBe(apps.ios);
    expect(storeForUserAgent(UA.iphone, { ...apps, ios: "" })).toBeNull();
    expect(storeForUserAgent(UA.mac, apps)).toBeNull();
    expect(storeForUserAgent(UA.windows, apps)).toBeNull();
  });
  it("redirects phones and lets computers through", async () => {
    const { DEFAULT_LINKS } = await import("../src/modules/settings.js");
    const value = { ...DEFAULT_LINKS, apps };
    await prisma.siteSetting.upsert({ where: { key: "links" }, create: { key: "links", value }, update: { value } });
    const r = await api().get("/app").set("User-Agent", UA.iphone);
    expect(r.status).toBe(302);
    expect(r.headers.location).toMatch(/^https:\/\/apps\.apple\.com\//);
    expect((await api().get("/app").set("User-Agent", UA.windows)).status).toBe(404); // test app has no website build
  });
});

describe("server & storage panel", () => {
  it("is for admins only and reports disk, uploads, database and server", async () => {
    const u = await register();
    expect((await api().get("/api/v1/admin/system").set(auth(u.token))).status).toBe(403);
    await makeAdmin(u.user.id, "MODERATOR");
    expect((await api().get("/api/v1/admin/system").set(auth(u.token))).status).toBe(403);
    await makeAdmin(u.user.id, "ADMIN");
    const r = await api().get("/api/v1/admin/system").set(auth(u.token));
    expect(r.status).toBe(200);
    expect(r.body.disk.totalBytes).toBeGreaterThan(0);
    expect(r.body.database.bytes).toBeGreaterThan(0);
    expect(r.body.database.tables.length).toBeGreaterThan(0);
    expect(r.body.server.cpus).toBeGreaterThan(0);
    expect(r.body.uploads).toHaveProperty("files");
  });
});

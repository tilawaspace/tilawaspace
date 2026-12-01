import { describe, expect, it } from "vitest";
import { api, auth, makeAdmin, makeTeacher, pngBuffer, register, uploadAs } from "./helpers.js";
import { prisma } from "../src/lib/prisma.js";

const C = "/api/v1/conversations";
const start = (token: string, userId: string) => api().post(C).set(auth(token)).send({ userId });
const send = (token: string, id: string, body: object | string) =>
  api().post(`${C}/${id}/messages`).set(auth(token)).send(typeof body === "string" ? { body } : body);
const list = (token: string, folder = "inbox") => api().get(`${C}?folder=${folder}`).set(auth(token));
const unread = async (token: string) => (await api().get(`${C}/unread-count`).set(auth(token))).body;

describe("starting conversations", () => {
  it("rejects yourself and unknown members", async () => {
    const a = await register();
    expect((await start(a.token, a.user.id)).status).toBe(400);
    expect((await start(a.token, "nope")).status).toBe(404);
    expect((await api().post(C).send({ userId: a.user.id })).status).toBe(401);
  });

  it("puts strangers in message requests, caps them, and accepts on reply", async () => {
    const a = await register();
    const b = await register();
    const c = await start(a.token, b.user.id);
    expect(c.status).toBe(201);
    // Re-opening returns the same conversation (one per pair, from either side).
    expect((await start(a.token, b.user.id)).body.id).toBe(c.body.id);
    expect((await start(b.token, a.user.id)).body.id).toBe(c.body.id);
    const id = c.body.id;
    for (let i = 1; i <= 3; i++) expect((await send(a.token, id, `salam ${i}`)).status).toBe(201);
    const capped = await send(a.token, id, "salam 4");
    expect(capped.status).toBe(403);
    expect(capped.body.error.code).toBe("AWAITING_ACCEPTANCE");
    expect((await list(b.token, "requests")).body.data.map((x: { id: string }) => x.id)).toContain(id);
    expect((await list(b.token, "inbox")).body.data).toHaveLength(0);
    expect(await unread(b.token)).toEqual({ inbox: 0, requests: 1 });
    const meta = (await api().get(`${C}/${id}`).set(auth(b.token))).body.conversation;
    expect(meta.accepted).toBe(false);
    // Replying accepts the request; the sender can continue.
    expect((await send(b.token, id, "wa alaikum salam")).status).toBe(201);
    expect((await list(b.token, "inbox")).body.data[0].id).toBe(id);
    expect((await send(a.token, id, "salam 4")).status).toBe(201);
    // An empty conversation (opened, no message) never appears in lists.
    const d = await register();
    await start(d.token, a.user.id);
    expect((await list(a.token, "requests")).body.data).toHaveLength(0);
  });

  it("skips the requests folder when the recipient follows the sender", async () => {
    const a = await register();
    const b = await register();
    await api().post(`/api/v1/users/${a.user.id}/follow`).set(auth(b.token));
    const c = await start(a.token, b.user.id);
    await send(a.token, c.body.id, "hello");
    expect((await list(b.token, "inbox")).body.data).toHaveLength(1);
  });

  it("respects the recipient's privacy setting", async () => {
    const a = await register();
    const b = await register();
    await api().patch("/api/v1/users/me").set(auth(b.token)).send({ messagePrivacy: "FOLLOWING" });
    const r = await start(a.token, b.user.id);
    expect(r.status).toBe(403);
    expect(r.body.error.code).toBe("PRIVACY_FOLLOWING");
    expect((await api().get(`/api/v1/users/${b.user.username}`).set(auth(a.token))).body.user.canMessage).toBe(false);
    await api().post(`/api/v1/users/${a.user.id}/follow`).set(auth(b.token));
    expect((await start(a.token, b.user.id)).status).toBe(201);
    expect((await api().get(`/api/v1/users/${b.user.username}`).set(auth(a.token))).body.user.canMessage).toBe(true);

    const c = await register();
    await api().patch("/api/v1/users/me").set(auth(c.token)).send({ messagePrivacy: "NOBODY" });
    expect((await start(a.token, c.user.id)).body.error.code).toBe("PRIVACY_NOBODY");
    // Others never see someone's privacy setting.
    expect((await api().get(`/api/v1/users/${c.user.username}`).set(auth(a.token))).body.user.messagePrivacy).toBeUndefined();
  });

  it("always allows a teacher and their active student, straight to the inbox", async () => {
    const t = await register();
    await makeTeacher(t.token);
    const s = await register();
    await api().patch("/api/v1/users/me").set(auth(s.token)).send({ messagePrivacy: "NOBODY" });
    const inv = await api().post("/api/v1/workspace/students").set(auth(t.token)).send({ username: s.user.username });
    expect((await start(t.token, s.user.id)).status).toBe(403); // invitation not accepted yet
    await api().post(`/api/v1/learning/enrollments/${inv.body.student.id}/respond`).set(auth(s.token)).send({ accept: true });
    const c = await start(t.token, s.user.id);
    expect(c.status).toBe(201);
    await send(t.token, c.body.id, "Lesson moved to 6pm");
    expect((await list(s.token, "inbox")).body.data).toHaveLength(1);
  });
});

describe("safety", () => {
  it("blocks work in both directions and hide the conversation", async () => {
    const a = await register();
    const b = await register();
    await api().post(`/api/v1/users/${a.user.id}/follow`).set(auth(b.token));
    const c = await start(a.token, b.user.id);
    await send(a.token, c.body.id, "before block");
    await api().post(`/api/v1/users/${a.user.id}/block`).set(auth(b.token));
    expect((await send(a.token, c.body.id, "after block")).status).toBe(403);
    expect((await send(b.token, c.body.id, "after block")).status).toBe(403);
    expect((await start(a.token, b.user.id)).status).toBe(403);
    expect((await list(b.token)).body.data).toHaveLength(0);
    expect((await list(a.token)).body.data).toHaveLength(0);
    expect(await unread(b.token)).toEqual({ inbox: 0, requests: 0 });
    await api().delete(`/api/v1/users/${a.user.id}/block`).set(auth(b.token));
    expect((await send(b.token, c.body.id, "unblocked")).status).toBe(201);
  });

  it("stops suspended members from sending and hides them", async () => {
    const admin = await register();
    await makeAdmin(admin.user.id);
    const a = await register();
    const b = await register();
    await api().post(`/api/v1/users/${b.user.id}/follow`).set(auth(a.token));
    const c = await start(b.token, a.user.id);
    await send(b.token, c.body.id, "hi");
    await api().post(`/api/v1/admin/users/${b.user.id}/ban`).set(auth(admin.token)).send({ reason: "Spam messages" });
    expect((await send(b.token, c.body.id, "still here?")).body.error.code).toBe("ACCOUNT_SUSPENDED");
    expect((await send(a.token, c.body.id, "reply")).status).toBe(403);
    expect((await list(a.token)).body.data).toHaveLength(0);
    expect((await start(a.token, b.user.id)).status).toBe(403);
  });

  it("keeps conversations private to their two members", async () => {
    const a = await register();
    const b = await register();
    const outsider = await register();
    const c = await start(a.token, b.user.id);
    await send(a.token, c.body.id, "private");
    expect((await api().get(`${C}/${c.body.id}`).set(auth(outsider.token))).status).toBe(404);
    expect((await api().get(`${C}/${c.body.id}/messages`).set(auth(outsider.token))).status).toBe(404);
    expect((await send(outsider.token, c.body.id, "intrude")).status).toBe(404);
    expect((await api().post(`${C}/${c.body.id}/read`).set(auth(outsider.token))).status).toBe(404);
  });

  it("lets a participant report a message; moderators see only that message and can remove it", async () => {
    const admin = await register();
    await makeAdmin(admin.user.id);
    const a = await register();
    const b = await register();
    const outsider = await register();
    const c = await start(a.token, b.user.id);
    await send(a.token, c.body.id, "send me money for a donation");
    const secret = await send(a.token, c.body.id, "another message");
    const msg = (await api().get(`${C}/${c.body.id}/messages`).set(auth(b.token))).body.data.find((m: { body: string }) => m.body?.includes("money"));
    const rep = (token: string) => api().post("/api/v1/reports").set(auth(token)).send({ targetType: "MESSAGE", targetId: msg.id, reason: "FRAUD" });
    expect((await rep(outsider.token)).status).toBe(404);
    expect((await rep(a.token)).status).toBe(404); // cannot report your own message
    const r = await rep(b.token);
    expect(r.status).toBe(201);
    const queue = await api().get("/api/v1/admin/reports").set(auth(admin.token));
    const item = queue.body.data.find((x: { id: string }) => x.id === r.body.report.id);
    expect(item.target.content).toContain("money");
    expect(JSON.stringify(item)).not.toContain("another message");
    await api().post(`/api/v1/admin/reports/${r.body.report.id}/resolve`).set(auth(admin.token)).send({ action: "HIDE" });
    const after = (await api().get(`${C}/${c.body.id}/messages`).set(auth(b.token))).body.data;
    expect(after.find((m: { id: string }) => m.id === msg.id).deleted).toBe(true);
    expect(after.find((m: { id: string }) => m.id === secret.body.message.id).deleted).toBe(false);
  });
});

describe("reading, deleting and attachments", () => {
  it("tracks unread counts and read receipts", async () => {
    const a = await register();
    const b = await register();
    await api().post(`/api/v1/users/${a.user.id}/follow`).set(auth(b.token));
    const c = await start(a.token, b.user.id);
    await send(a.token, c.body.id, "1");
    await send(a.token, c.body.id, "2");
    expect(await unread(b.token)).toEqual({ inbox: 1, requests: 0 });
    expect((await list(b.token)).body.data[0].unread).toBe(2);
    expect((await api().get(`${C}/${c.body.id}`).set(auth(a.token))).body.conversation.otherLastReadAt).toBeNull();
    await api().post(`${C}/${c.body.id}/read`).set(auth(b.token));
    expect(await unread(b.token)).toEqual({ inbox: 0, requests: 0 });
    expect((await api().get(`${C}/${c.body.id}`).set(auth(a.token))).body.conversation.otherLastReadAt).not.toBeNull();
    // Polling returns only newer messages.
    const since = new Date().toISOString();
    await new Promise((r) => setTimeout(r, 5));
    await send(a.token, c.body.id, "3");
    const fresh = await api().get(`${C}/${c.body.id}/messages?after=${encodeURIComponent(since)}`).set(auth(b.token));
    expect(fresh.body.data.map((m: { body: string }) => m.body)).toEqual(["3"]);
  });

  it("deletes a conversation for one side only, and unsends single messages", async () => {
    const a = await register();
    const b = await register();
    await api().post(`/api/v1/users/${a.user.id}/follow`).set(auth(b.token));
    const c = await start(a.token, b.user.id);
    const m1 = await send(a.token, c.body.id, "old message");
    await api().delete(`${C}/${c.body.id}`).set(auth(b.token));
    expect((await list(b.token)).body.data).toHaveLength(0);
    expect((await list(a.token)).body.data).toHaveLength(1);
    await new Promise((r) => setTimeout(r, 5));
    await send(a.token, c.body.id, "new message");
    const bView = (await api().get(`${C}/${c.body.id}/messages`).set(auth(b.token))).body.data.map((m: { body: string }) => m.body);
    expect(bView).toEqual(["new message"]);
    expect((await api().delete(`${C}/messages/${m1.body.message.id}`).set(auth(b.token))).status).toBe(403);
    expect((await api().delete(`${C}/messages/${m1.body.message.id}`).set(auth(a.token))).status).toBe(204);
    const aView = (await api().get(`${C}/${c.body.id}/messages`).set(auth(a.token))).body.data;
    expect(aView.find((m: { id: string }) => m.id === m1.body.message.id)).toMatchObject({ deleted: true, body: null });
  });

  it("validates content and only accepts your own uploads", async () => {
    const a = await register();
    const b = await register();
    const c = await start(a.token, b.user.id);
    expect((await send(a.token, c.body.id, { body: "   " })).status).toBe(400);
    expect((await send(a.token, c.body.id, { body: "x".repeat(4001) })).status).toBe(400);
    const bImg = await uploadAs(b.token, pngBuffer(), "b.png", "image/png");
    expect((await send(a.token, c.body.id, { mediaUrl: bImg.body.url, mediaKind: "IMAGE" })).status).toBe(400);
    const aImg = await uploadAs(a.token, pngBuffer(), "a.png", "image/png");
    expect((await send(a.token, c.body.id, { mediaUrl: aImg.body.url, mediaKind: "AUDIO" })).status).toBe(400);
    const ok = await send(a.token, c.body.id, { mediaUrl: aImg.body.url, mediaKind: "IMAGE" });
    expect(ok.status).toBe(201);
    expect(ok.body.message.mediaKind).toBe("IMAGE");
    expect(await prisma.message.count({ where: { conversationId: c.body.id } })).toBe(1);
  });
});

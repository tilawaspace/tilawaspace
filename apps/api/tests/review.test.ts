import { describe, expect, it } from "vitest";
import { api, auth, makeAdmin, makeTeacher, register, uploadAs, wavBuffer } from "./helpers.js";
import { prisma } from "../src/lib/prisma.js";

const R = "/api/v1/review";

async function reviewer(opts: { gender?: "MALE" | "FEMALE"; audience?: "ALL" | "MALE" | "FEMALE"; maxOpen?: number; services?: string[] } = {}) {
  const t = await register({ gender: opts.gender ?? "MALE" });
  await makeTeacher(t.token);
  const res = await api().put(`${R}/reviewers/me`).set(auth(t.token)).send({
    isAvailable: true, services: opts.services ?? ["HIFZ_TEST", "REVISION", "CORRECTION"], audience: opts.audience ?? "ALL", maxOpen: opts.maxOpen ?? 5, languages: ["Arabic"],
  });
  expect(res.status).toBe(200);
  return t;
}
const ask = (token: string, reviewerId: string, body: object = {}) =>
  api().post(`${R}/requests`).set(auth(token)).send({ reviewerId, service: "HIFZ_TEST", surahNumber: 67, ayahFrom: 1, ayahTo: 10, message: "Please test my memorization", ...body });
const act = (token: string, id: string, action: string, body: object = {}) => api().post(`${R}/requests/${id}/${action}`).set(auth(token)).send(body);
async function recording(token: string) {
  return (await uploadAs(token, wavBuffer(), "rec.wav", "audio/wav")).body.url as string;
}

describe("becoming a reviewer", () => {
  it("is limited to teachers and verified members and needs at least one service", async () => {
    const u = await register();
    expect((await api().put(`${R}/reviewers/me`).set(auth(u.token)).send({ isAvailable: true, services: ["REVISION"] })).status).toBe(403);
    expect((await api().get(`${R}/reviewers/me`).set(auth(u.token))).body.eligible).toBe(false);
    await prisma.user.update({ where: { id: u.user.id }, data: { isVerified: true } }); // verified volunteer
    expect((await api().put(`${R}/reviewers/me`).set(auth(u.token)).send({ isAvailable: true, services: [] })).status).toBe(400);
    expect((await api().put(`${R}/reviewers/me`).set(auth(u.token)).send({ isAvailable: true, services: ["REVISION"] })).status).toBe(200);
  });

  it("lists only available, compatible reviewers", async () => {
    const brother = await register({ gender: "MALE" });
    const sisterOnly = await reviewer({ gender: "FEMALE", audience: "FEMALE" });
    const open = await reviewer();
    const off = await reviewer();
    await api().put(`${R}/reviewers/me`).set(auth(off.token)).send({ isAvailable: false });
    const ids = (await api().get(`${R}/reviewers`).set(auth(brother.token))).body.data.map((r: { user: { id: string } }) => r.user.id);
    expect(ids).toContain(open.user.id);
    expect(ids).not.toContain(sisterOnly.user.id);
    expect(ids).not.toContain(off.user.id);
    const sister = await register({ gender: "FEMALE" });
    const ids2 = (await api().get(`${R}/reviewers`).set(auth(sister.token))).body.data.map((r: { user: { id: string } }) => r.user.id);
    expect(ids2).toContain(sisterOnly.user.id);
    // A member who never set a gender only sees reviewers open to everyone.
    const unknown = await register();
    const ids3 = (await api().get(`${R}/reviewers`).set(auth(unknown.token))).body.data.map((r: { user: { id: string } }) => r.user.id);
    expect(ids3).not.toContain(sisterOnly.user.id);
    expect((await ask(brother.token, sisterOnly.user.id)).status).toBe(400);
    expect((await ask(unknown.token, sisterOnly.user.id)).status).toBe(400);
  });
});

describe("request lifecycle", () => {
  it("runs request → accept → submit → feedback → rating, with notifications", async () => {
    const t = await reviewer();
    const m = await register();
    const req = await ask(m.token, t.user.id);
    expect(req.status).toBe(201);
    const id = req.body.request.id;
    expect(req.body.request.surahNameEn).toBe("Al-Mulk");
    // Not yet accepted: cannot submit
    expect((await act(m.token, id, "submit", { recordingUrl: await recording(m.token), recordingKind: "AUDIO" })).status).toBe(400);
    // Only the reviewer can accept
    expect((await act(m.token, id, "accept")).status).toBe(403);
    expect((await act(t.token, id, "accept")).status).toBe(200);
    expect((await act(t.token, id, "accept")).status).toBe(400);
    // Submit: must be the member's own audio
    const other = await register();
    const foreign = await recording(other.token);
    expect((await act(m.token, id, "submit", { recordingUrl: foreign, recordingKind: "AUDIO" })).status).toBe(400);
    const url = await recording(m.token);
    const sub = await act(m.token, id, "submit", { recordingUrl: url, recordingKind: "AUDIO", note: "First attempt" });
    expect(sub.body.request.status).toBe("SUBMITTED");
    // Feedback validation
    expect((await act(t.token, id, "feedback", { overall: 8 })).status).toBe(400); // needs text or audio
    expect((await act(t.token, id, "feedback", { overall: 11, feedbackText: "x" })).status).toBe(400);
    expect((await act(t.token, id, "feedback", { overall: 8, feedbackText: "x", mistakes: [{ ayah: 11, type: "TAJWEED" }] })).status).toBe(400); // outside 1–10
    expect((await act(m.token, id, "feedback", { overall: 8, feedbackText: "x" })).status).toBe(403);
    const audio = await recording(t.token);
    const fb = await act(t.token, id, "feedback", {
      overall: 8, memorization: 9, tajweed: 7, fluency: 8,
      feedbackText: "Excellent memorization. Watch the ghunnah.",
      feedbackAudioUrl: audio,
      mistakes: [{ ayah: 5, type: "TAJWEED", note: "Ikhfa" }, { ayah: 2, type: "MEMORIZATION", note: "Skipped a word" }],
    });
    expect(fb.body.request.status).toBe("COMPLETED");
    expect(fb.body.request.mistakes.map((x: { ayah: number }) => x.ayah)).toEqual([2, 5]); // sorted
    // Fresh feedback stays in the member's open list until rated, then moves to history.
    const openList = async () => (await api().get(`${R}/requests?as=member&status=open`).set(auth(m.token))).body.data.map((x: { id: string }) => x.id);
    const closedList = async () => (await api().get(`${R}/requests?as=member&status=closed`).set(auth(m.token))).body.data.map((x: { id: string }) => x.id);
    expect(await openList()).toContain(id);
    expect(await closedList()).not.toContain(id);
    // Member rates once
    expect((await act(t.token, id, "rate", { rating: 5 })).status).toBe(403);
    expect((await act(m.token, id, "rate", { rating: 5, thanks: "Jazak Allahu khairan" })).status).toBe(200);
    expect((await act(m.token, id, "rate", { rating: 4 })).status).toBe(400);
    expect(await openList()).not.toContain(id);
    expect(await closedList()).toContain(id);
    const types = (await api().get("/api/v1/notifications").set(auth(m.token))).body.data.map((n: { type: string }) => n.type);
    expect(types).toEqual(expect.arrayContaining(["REVIEW_ACCEPTED", "REVIEW_COMPLETED"]));
    const tTypes = (await api().get("/api/v1/notifications").set(auth(t.token))).body.data.map((n: { type: string }) => n.type);
    expect(tTypes).toEqual(expect.arrayContaining(["REVIEW_REQUESTED", "REVIEW_SUBMITTED", "REVIEW_RATED"]));
    // Directory shows the reviewer's stats
    const dir = await api().get(`${R}/reviewers`).set(auth(other.token));
    const entry = dir.body.data.find((r: { user: { id: string } }) => r.user.id === t.user.id);
    expect(entry).toMatchObject({ completed: 1, rating: 5, ratingCount: 1 });
  });

  it("supports re-recording up to the attempt limit", async () => {
    const t = await reviewer();
    const m = await register();
    const id = (await ask(m.token, t.user.id)).body.request.id;
    await act(t.token, id, "accept");
    for (let attempt = 1; attempt <= 3; attempt++) {
      await act(m.token, id, "submit", { recordingUrl: await recording(m.token), recordingKind: "AUDIO" });
      const r = await act(t.token, id, "resubmit", { note: "Please recite more slowly" });
      if (attempt < 3) {
        expect(r.body.request).toMatchObject({ status: "ACCEPTED", attempt: attempt + 1, recordingUrl: null, resubmitNote: "Please recite more slowly" });
      } else expect(r.status).toBe(400); // third recording must get feedback
    }
    expect((await act(t.token, id, "feedback", { overall: 7, feedbackText: "Better now" })).status).toBe(200);
  });

  it("handles decline, cancel and invalid transitions", async () => {
    const t = await reviewer();
    const m = await register();
    const a = (await ask(m.token, t.user.id)).body.request.id;
    expect((await act(t.token, a, "decline", { reason: "Travelling this week" })).body.request).toMatchObject({ status: "DECLINED", declineReason: "Travelling this week" });
    expect((await act(t.token, a, "accept")).status).toBe(400);
    const b = (await ask(m.token, t.user.id)).body.request.id; // allowed again after the first closed
    await act(t.token, b, "accept");
    expect((await act(t.token, b, "cancel")).status).toBe(403); // reviewer cannot "cancel"
    expect((await act(m.token, b, "cancel")).body.request.status).toBe("CANCELLED");
    expect((await act(m.token, b, "submit", { recordingUrl: await recording(m.token), recordingKind: "AUDIO" })).status).toBe(400);
  });

  it("enforces limits: one open request per reviewer, member limit, reviewer capacity", async () => {
    const m = await register();
    const t1 = await reviewer({ maxOpen: 1 });
    const t2 = await reviewer();
    const t3 = await reviewer();
    const t4 = await reviewer();
    const first = (await ask(m.token, t1.user.id)).body.request.id;
    expect((await ask(m.token, t1.user.id)).status).toBe(400); // duplicate open request
    await ask(m.token, t2.user.id);
    await ask(m.token, t3.user.id);
    expect((await ask(m.token, t4.user.id)).status).toBe(400); // member limit (3)
    await act(t1.token, first, "accept");
    // t1 is now full (maxOpen 1): new requests and accepting more are refused
    const other = await register();
    expect((await ask(other.token, t1.user.id)).status).toBe(400);
    const dir = (await api().get(`${R}/reviewers`).set(auth(other.token))).body.data;
    expect(dir.find((r: { user: { id: string } }) => r.user.id === t1.user.id).isFull).toBe(true);
    expect((await ask(m.token, m.user.id)).status).toBe(400); // yourself
  });

  it("expires unanswered requests and stale acceptances", async () => {
    const t = await reviewer();
    const m = await register();
    const a = (await ask(m.token, t.user.id)).body.request.id;
    await prisma.recitationRequest.update({ where: { id: a }, data: { createdAt: new Date(Date.now() - 8 * 86_400_000) } });
    expect((await api().get(`${R}/requests/${a}`).set(auth(m.token))).body.request.status).toBe("EXPIRED");
    const b = (await ask(m.token, t.user.id)).body.request.id;
    await act(t.token, b, "accept");
    await prisma.recitationRequest.update({ where: { id: b }, data: { acceptedAt: new Date(Date.now() - 15 * 86_400_000) } });
    expect((await act(m.token, b, "submit", { recordingUrl: await recording(m.token), recordingKind: "AUDIO" })).status).toBe(400);
  });
});

describe("privacy & safety", () => {
  it("keeps requests private and stops work across blocks and suspensions", async () => {
    const admin = await register();
    await makeAdmin(admin.user.id);
    const t = await reviewer();
    const m = await register();
    const outsider = await register();
    const id = (await ask(m.token, t.user.id)).body.request.id;
    expect((await api().get(`${R}/requests/${id}`).set(auth(outsider.token))).status).toBe(404);
    expect((await api().get(`${R}/requests/${id}`).set(auth(admin.token))).status).toBe(404); // staff cannot browse private reviews either
    await act(t.token, id, "accept");
    // Accepted review = trusted relation → they can message each other directly.
    expect((await api().post("/api/v1/conversations").set(auth(t.token)).send({ userId: m.user.id })).status).toBe(201);
    await api().post(`/api/v1/users/${t.user.id}/block`).set(auth(m.token));
    expect((await act(m.token, id, "submit", { recordingUrl: await recording(m.token), recordingKind: "AUDIO" })).status).toBe(403);
    await api().delete(`/api/v1/users/${t.user.id}/block`).set(auth(m.token));
    await api().post(`/api/v1/admin/users/${t.user.id}/ban`).set(auth(admin.token)).send({ reason: "Misconduct" });
    expect((await api().get(`${R}/requests/${id}`).set(auth(m.token))).status).toBe(404);
    expect((await api().get(`${R}/requests?as=member`).set(auth(m.token))).body.data).toHaveLength(0);
    expect((await api().get(`${R}/reviewers`).set(auth(m.token))).body.data.find((r: { user: { id: string } }) => r.user.id === t.user.id)).toBeUndefined();
  });

  it("summarises what needs attention", async () => {
    const t = await reviewer();
    const m = await register();
    const id = (await ask(m.token, t.user.id)).body.request.id;
    expect((await api().get(`${R}/summary`).set(auth(t.token))).body.reviewer.toAnswer).toBe(1);
    await act(t.token, id, "accept");
    expect((await api().get(`${R}/summary`).set(auth(m.token))).body.member.toRecord).toBe(1);
  });
});

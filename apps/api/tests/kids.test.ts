import { describe, expect, it } from "vitest";
import { api, auth, makeAdmin, makeTeacher, register } from "./helpers.js";
import { prisma } from "../src/lib/prisma.js";

const K = "/api/v1/kids";
const W = "/api/v1/workspace";
const year = new Date().getUTCFullYear();
const addChild = (token: string, body: object = {}) => api().post(`${K}/children`).set(auth(token)).send({ name: "Maryam", birthYear: year - 8, gender: "FEMALE", ...body });

async function teacher() {
  const t = await register();
  await makeTeacher(t.token);
  return t;
}

describe("child profiles", () => {
  it("parents manage their own children only", async () => {
    const p = await register();
    const other = await register();
    const c = await addChild(p.token);
    expect(c.status).toBe(201);
    expect(c.body.child.age).toBe(8);
    expect((await addChild(p.token, { birthYear: year - 20 })).status).toBe(400); // adults are not "kids"
    expect((await addChild(p.token, { name: "" })).status).toBe(400);
    expect((await addChild(p.token, { avatar: "dragon" })).status).toBe(400);
    const id = c.body.child.id;
    expect((await api().get(`${K}/children/${id}`).set(auth(other.token))).status).toBe(404);
    expect((await api().patch(`${K}/children/${id}`).set(auth(other.token)).send({ name: "x" })).status).toBe(404);
    expect((await api().delete(`${K}/children/${id}`).set(auth(other.token))).status).toBe(404);
    expect((await api().get(`${K}/children`).set(auth(other.token))).body.children).toHaveLength(0);
    expect((await api().patch(`${K}/children/${id}`).set(auth(p.token)).send({ name: "Maryam A.", avatar: "moon" })).body.child.name).toBe("Maryam A.");
    expect((await api().get(`${K}/children`)).status).toBe(401);
  });

  it("limits a parent to 10 children", async () => {
    const p = await register();
    for (let i = 0; i < 10; i++) expect((await addChild(p.token, { name: `Child ${i}` })).status).toBe(201);
    expect((await addChild(p.token, { name: "Eleventh" })).status).toBe(400);
  });
});

describe("linking a child with a teacher", () => {
  it("teacher invites a parent; parent links a child and follows progress", async () => {
    const t = await teacher();
    const parent = await register();
    const child = (await addChild(parent.token)).body.child;
    // Teacher adds an offline student and invites the parent in one step
    const s = await api().post(`${W}/students`).set(auth(t.token)).send({ studentName: "Maryam", guardianUsername: parent.user.username, privateNotes: "shy, needs encouragement" });
    expect(s.status).toBe(201);
    expect(s.body.student.guardianStatus).toBe("INVITED");
    const eid = s.body.student.id;
    const inv = await api().get(`${K}/invitations`).set(auth(parent.token));
    expect(inv.body.invitations.map((i: { id: string }) => i.id)).toEqual([eid]);
    expect((await api().get("/api/v1/notifications").set(auth(parent.token))).body.data[0].type).toBe("GUARDIAN_INVITATION");
    // Accepting must name exactly one child, and it must be your own
    expect((await api().post(`${K}/invitations/${eid}/respond`).set(auth(parent.token)).send({ accept: true })).status).toBe(400);
    const stranger = await register();
    const strangersChild = (await addChild(stranger.token)).body.child;
    expect((await api().post(`${K}/invitations/${eid}/respond`).set(auth(parent.token)).send({ accept: true, childId: strangersChild.id })).status).toBe(404);
    expect((await api().post(`${K}/invitations/${eid}/respond`).set(auth(stranger.token)).send({ accept: true, childId: strangersChild.id })).status).toBe(404);
    const ok = await api().post(`${K}/invitations/${eid}/respond`).set(auth(parent.token)).send({ accept: true, childId: child.id });
    expect(ok.body.linked).toBe(true);
    expect((await api().post(`${K}/invitations/${eid}/respond`).set(auth(parent.token)).send({ accept: true, childId: child.id })).status).toBe(404); // no longer pending

    // Teacher activity reaches the parent
    await api().post(`${W}/students/${eid}/progress`).set(auth(t.token)).send({ surahNumber: 112, ayahFrom: 1, ayahTo: 4 });
    await api().post(`${W}/students/${eid}/assessments`).set(auth(t.token)).send({ memorization: 9, tajweed: 7 });
    const lesson = await api().post(`${W}/lessons`).set(auth(t.token)).send({ title: "Juz Amma", startsAt: new Date(Date.now() + 86_400_000).toISOString(), enrollmentId: eid });
    expect(lesson.status).toBe(201);
    const types = (await api().get("/api/v1/notifications").set(auth(parent.token))).body.data.map((n: { type: string }) => n.type);
    expect(types).toEqual(expect.arrayContaining(["ASSESSMENT", "LESSON_SCHEDULED"]));
    const childNotes = (await api().get("/api/v1/notifications").set(auth(parent.token))).body.data.filter((n: { type: string }) => n.type === "ASSESSMENT");
    expect(childNotes[0].data).toMatchObject({ childId: child.id, studentName: "Maryam" }); // opens the child's page
    expect((await api().post(`${W}/lessons/${lesson.body.lessons[0].id}/remind`).set(auth(t.token))).body.sent).toBe(1);
    const ov = await api().get(`${K}/children/${child.id}/overview`).set(auth(parent.token));
    expect(ov.body.enrollments).toHaveLength(1);
    const e = ov.body.enrollments[0];
    expect(e.teacher.id).toBe(t.user.id);
    expect(e.progress[0].surahNumber).toBe(112);
    expect(e.assessments[0].memorization).toBe(9);
    expect(e.upcomingLessons).toHaveLength(1);
    expect(e.privateNotes).toBeUndefined(); // teacher's private notes never reach parents
    const month = new Date().toISOString().slice(0, 7);
    expect((await api().get(`${K}/children/${child.id}/enrollments/${eid}/reports/${month}`).set(auth(parent.token))).body.report.memorization.newAyahs).toBe(4);
    expect((await api().get(`${K}/children/${child.id}/enrollments/${eid}/reports/${month}`).set(auth(stranger.token))).status).toBe(404);
    // Parent and teacher may message each other directly
    expect((await api().post("/api/v1/conversations").set(auth(parent.token)).send({ userId: t.user.id })).status).toBe(201);
    // The teacher sees who follows the student
    const det = await api().get(`${W}/students/${eid}`).set(auth(t.token));
    expect(det.body.student.guardianUser.id).toBe(parent.user.id);
    expect(det.body.student.guardianStatus).toBe("LINKED");
    // A second teacher record for the same child with the same teacher is refused
    const s2 = await api().post(`${W}/students`).set(auth(t.token)).send({ studentName: "Maryam again", guardianUsername: parent.user.username });
    expect((await api().post(`${K}/invitations/${s2.body.student.id}/respond`).set(auth(parent.token)).send({ accept: true, childId: child.id })).status).toBe(400);
  });

  it("validates guardian invitations and supports decline, unlink and re-invite", async () => {
    const t = await teacher();
    const parent = await register();
    const inst = await register({ accountType: "INSTITUTION" });
    const s = (await api().post(`${W}/students`).set(auth(t.token)).send({ studentName: "Yahya" })).body.student;
    const invite = (u: string) => api().post(`${W}/students/${s.id}/guardian`).set(auth(t.token)).send({ username: u });
    expect((await invite(t.user.username)).status).toBe(400); // yourself
    expect((await invite("nobody_here")).status).toBe(404);
    expect((await invite(inst.user.username)).status).toBe(400);
    await api().post(`/api/v1/users/${t.user.id}/block`).set(auth(parent.token));
    expect((await invite(parent.user.username)).status).toBe(404); // blocked
    await api().delete(`/api/v1/users/${t.user.id}/block`).set(auth(parent.token));
    expect((await invite(`@${parent.user.username.toUpperCase()}`)).status).toBe(200); // tolerant username input
    // Decline
    expect((await api().post(`${K}/invitations/${s.id}/respond`).set(auth(parent.token)).send({ accept: false })).body.linked).toBe(false);
    expect((await api().get(`${K}/invitations`).set(auth(parent.token))).body.invitations).toHaveLength(0);
    // Re-invite, accept with a brand-new child
    await invite(parent.user.username);
    const r = await api().post(`${K}/invitations/${s.id}/respond`).set(auth(parent.token)).send({ accept: true, newChild: { name: "Yahya", birthYear: year - 6 } });
    expect(r.body.linked).toBe(true);
    expect((await invite(parent.user.username)).status).toBe(400); // already linked
    // Parent unlinks: teacher keeps the record, parent no longer sees it
    expect((await api().delete(`${K}/children/${r.body.childId}/enrollments/${s.id}`).set(auth(parent.token))).status).toBe(204);
    expect((await api().get(`${K}/children/${r.body.childId}/overview`).set(auth(parent.token))).body.enrollments).toHaveLength(0);
    expect((await api().get(`${W}/students/${s.id}`).set(auth(t.token))).body.student).toMatchObject({ guardianStatus: "NONE", studentName: "Yahya" });
    const tTypes = (await api().get("/api/v1/notifications").set(auth(t.token))).body.data.map((n: { type: string }) => n.type);
    expect(tTypes).toEqual(expect.arrayContaining(["GUARDIAN_DECLINED", "GUARDIAN_LINKED", "GUARDIAN_UNLINKED"]));
  });

  it("deleting a child unlinks teachers without deleting their records; teacher can unlink too", async () => {
    const t = await teacher();
    const parent = await register();
    const s = (await api().post(`${W}/students`).set(auth(t.token)).send({ studentName: "Aisha", guardianUsername: parent.user.username })).body.student;
    const r = await api().post(`${K}/invitations/${s.id}/respond`).set(auth(parent.token)).send({ accept: true, newChild: { name: "Aisha" } });
    await api().delete(`${K}/children/${r.body.childId}`).set(auth(parent.token));
    const e = await prisma.enrollment.findUniqueOrThrow({ where: { id: s.id } });
    expect(e).toMatchObject({ childId: null, guardianUserId: null, guardianStatus: "NONE", studentName: "Aisha" });
    // teacher-side unlink
    await api().post(`${W}/students/${s.id}/guardian`).set(auth(t.token)).send({ username: parent.user.username });
    const r2 = await api().post(`${K}/invitations/${s.id}/respond`).set(auth(parent.token)).send({ accept: true, newChild: { name: "Aisha" } });
    expect((await api().delete(`${W}/students/${s.id}/guardian`).set(auth(t.token))).status).toBe(204);
    expect((await api().get(`${K}/children/${r2.body.childId}/overview`).set(auth(parent.token))).body.enrollments).toHaveLength(0);
    // Another teacher cannot touch this student
    const t2 = await teacher();
    expect((await api().post(`${W}/students/${s.id}/guardian`).set(auth(t2.token)).send({ username: parent.user.username })).status).toBe(404);
  });

  it("hides a suspended teacher's records and invitations from parents", async () => {
    const admin = await register();
    await makeAdmin(admin.user.id);
    const t = await teacher();
    const parent = await register();
    const s = (await api().post(`${W}/students`).set(auth(t.token)).send({ studentName: "Omar", guardianUsername: parent.user.username })).body.student;
    const r = await api().post(`${K}/invitations/${s.id}/respond`).set(auth(parent.token)).send({ accept: true, newChild: { name: "Omar" } });
    const s2 = (await api().post(`${W}/students`).set(auth(t.token)).send({ studentName: "Omar 2", guardianUsername: parent.user.username })).body.student;
    await api().post(`/api/v1/admin/users/${t.user.id}/ban`).set(auth(admin.token)).send({ reason: "Misconduct" });
    expect((await api().get(`${K}/children/${r.body.childId}/overview`).set(auth(parent.token))).body.enrollments).toHaveLength(0);
    expect((await api().get(`${K}/invitations`).set(auth(parent.token))).body.invitations).toHaveLength(0);
    expect((await api().post(`${K}/invitations/${s2.id}/respond`).set(auth(parent.token)).send({ accept: false })).status).toBe(404);
  });
});

describe("memorization checklist, games and rewards", () => {
  it("tracks surahs and awards server-computed stars, badges and streaks", async () => {
    const p = await register();
    const id = (await addChild(p.token)).body.child.id;
    const set = (n: number | string, status: string | null) => api().put(`${K}/children/${id}/surahs/${n}`).set(auth(p.token)).send({ status });
    expect((await set(115, "MEMORIZED")).status).toBe(400);
    expect((await set(0, "MEMORIZED")).status).toBe(400);
    expect((await set(114, "DONE")).status).toBe(400);
    let r = await set(114, "MEMORIZED");
    expect(r.body.rewards).toMatchObject({ memorized: 1, totalStars: 5 });
    expect(r.body.rewards.badges.find((b: { id: string }) => b.id === "SURAH_1").earned).toBe(true);
    await set(113, "LEARNING");
    r = await set(114, null);
    expect(r.body.rewards.memorized).toBe(0);
    expect((await api().get(`${K}/children/${id}/surahs`).set(auth(p.token))).body.surahs).toEqual([{ surahNumber: 113, status: "LEARNING" }]);

    const play = (body: object) => api().post(`${K}/children/${id}/games`).set(auth(p.token)).send(body);
    expect((await play({ game: "HACK", score: 5, total: 5 })).status).toBe(400);
    expect((await play({ game: "SURAH_ORDER", score: 6, total: 5 })).status).toBe(400); // score > total
    expect((await play({ game: "SURAH_ORDER", score: 5, total: 5, stars: 99 })).body.stars).toBe(3); // client cannot choose stars
    const first = await play({ game: "AYAH_COUNT", score: 3, total: 5 });
    expect(first.body.stars).toBe(2);
    expect((await play({ game: "NEXT_SURAH", score: 1, total: 5 })).body.stars).toBe(0);
    const last = await play({ game: "MEMORY_MATCH", score: 5, total: 6 });
    expect(last.body.newBadges).toContain("ALL_GAMES");
    expect(last.body.rewards).toMatchObject({ gamesPlayed: 4, totalStars: 3 + 2 + 0 + 2, streak: 1 });
    // Streak: games on the two previous days extend it
    await prisma.gameResult.create({ data: { childId: id, game: "SURAH_ORDER", score: 1, total: 1, stars: 3, createdAt: new Date(Date.now() - 86_400_000) } });
    await prisma.gameResult.create({ data: { childId: id, game: "SURAH_ORDER", score: 1, total: 1, stars: 3, createdAt: new Date(Date.now() - 2 * 86_400_000) } });
    const rw = (await api().get(`${K}/children/${id}`).set(auth(p.token))).body.rewards;
    expect(rw.streak).toBe(3);
    expect(rw.badges.find((b: { id: string }) => b.id === "STREAK_3").earned).toBe(true);
    // Fun & learning games: accepted, and playing all six earns "Bright mind"
    const fun = ["LETTERS", "COUNTING", "PATTERNS", "ODD_ONE_OUT", "SEQUENCE", "MANNERS"];
    let funRes;
    for (const game of fun) funRes = await play({ game, score: 5, total: 5 });
    expect(funRes!.status).toBe(201);
    expect(funRes!.body.newBadges).toEqual(["BRIGHT_MIND"]);
    // Any surah of the mushaf can be tracked; memorizing all 114 earns "Hafiz of the Quran"
    expect((await set(2, "LEARNING")).status).toBe(200);
    expect((await set(115, "LEARNING")).status).toBe(400);
    await prisma.childSurah.createMany({ data: Array.from({ length: 114 }, (_, i) => ({ childId: id, surahNumber: i + 1, status: "MEMORIZED" as const })), skipDuplicates: true });
    await prisma.childSurah.updateMany({ where: { childId: id }, data: { status: "MEMORIZED" } });
    const hafiz = (await api().get(`${K}/children/${id}`).set(auth(p.token))).body.rewards;
    expect(hafiz.memorized).toBe(114);
    expect(hafiz.badges.find((b: { id: string }) => b.id === "HAFIZ").earned).toBe(true);
    // Another parent cannot play for or read this child
    const other = await register();
    expect((await api().post(`${K}/children/${id}/games`).set(auth(other.token)).send({ game: "SURAH_ORDER", score: 1, total: 1 })).status).toBe(404);
  });
});

describe("kids-mode PIN", () => {
  it("sets, verifies, protects changes and locks after repeated wrong attempts", async () => {
    const p = await register();
    expect((await api().get(`${K}/pin`).set(auth(p.token))).body.hasPin).toBe(false);
    expect((await api().put(`${K}/pin`).set(auth(p.token)).send({ pin: "12" })).status).toBe(400);
    expect((await api().put(`${K}/pin`).set(auth(p.token)).send({ pin: "1234" })).status).toBe(200);
    expect((await api().get("/api/v1/auth/me").set(auth(p.token))).body.user.kidsPinHash).toBeUndefined(); // never leaked
    // Changing it requires the account password
    expect((await api().put(`${K}/pin`).set(auth(p.token)).send({ pin: "9999" })).status).toBe(400);
    expect((await api().put(`${K}/pin`).set(auth(p.token)).send({ pin: "9999", password: "wrong" })).status).toBe(400);
    expect((await api().put(`${K}/pin`).set(auth(p.token)).send({ pin: "9999", password: "password123" })).status).toBe(200);
    // …or the current PIN (works for every account, including Google sign-in with no password)
    expect((await api().put(`${K}/pin`).set(auth(p.token)).send({ pin: "4321", currentPin: "1111" })).status).toBe(400);
    expect((await api().put(`${K}/pin`).set(auth(p.token)).send({ pin: "4321", currentPin: "9999" })).status).toBe(200);
    expect((await api().put(`${K}/pin`).set(auth(p.token)).send({ pin: "9999", currentPin: "4321" })).status).toBe(200);
    expect((await api().get(`${K}/pin`).set(auth(p.token))).body).toMatchObject({ hasPin: true, passwordSet: true, google: false });
    expect((await api().post(`${K}/pin/verify`).set(auth(p.token)).send({ pin: "9999" })).body.ok).toBe(true);
    for (let i = 0; i < 5; i++) expect((await api().post(`${K}/pin/verify`).set(auth(p.token)).send({ pin: "0000" })).body.error.code).toBe("WRONG_PIN");
    expect((await api().post(`${K}/pin/verify`).set(auth(p.token)).send({ pin: "9999" })).status).toBe(429); // locked
  });
});

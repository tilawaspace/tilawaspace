import { describe, expect, it } from "vitest";
import { api, auth, register } from "./helpers.js";
import { prisma } from "../src/lib/prisma.js";
import { runCompetitionReminders } from "../src/modules/competitions.js";

const DAY = 86_400_000;
const base = (over: Record<string, unknown> = {}) => ({
  title: "Juz' Amma competition",
  description: "Memorization from An-Naba to An-Nas",
  scope: "JUZ",
  juz: [30],
  mode: "ONLINE",
  startsAt: new Date(Date.now() + 10 * DAY).toISOString(),
  joinDeadline: new Date(Date.now() + 7 * DAY).toISOString(),
  ...over,
});

async function create(token: string, over: Record<string, unknown> = {}) {
  const r = await api().post("/api/v1/competitions").set(auth(token)).send(base(over));
  expect(r.status, JSON.stringify(r.body)).toBe(201);
  return r.body.competition as { id: string; postId: string; phase: string; approvedCount: number };
}
const join = (token: string, id: string) => api().post(`/api/v1/competitions/${id}/join`).set(auth(token)).send({});
const types = async (userId: string) => (await prisma.notification.findMany({ where: { userId }, select: { type: true } })).map((n) => n.type);

describe("Quran competitions", () => {
  it("is published in the feed as a competition post with its details", async () => {
    const org = await register();
    const c = await create(org.token, { prizes: "Books and certificates", reminderDays: 3 });
    expect(c.phase).toBe("OPEN");
    const feed = await api().get("/api/v1/posts?type=COMPETITION").set(auth(org.token));
    const post = feed.body.data.find((p: { id: string }) => p.id === c.postId);
    expect(post.type).toBe("COMPETITION");
    expect(post.competition.title).toBe("Juz' Amma competition");
    expect(post.competition.juz).toEqual([30]);
    expect(post.competition.prizes).toBe("Books and certificates");
    // Posts can't be created as competitions directly.
    const direct = await api().post("/api/v1/posts").set(auth(org.token)).send({ type: "COMPETITION", content: "x" });
    expect(direct.status).toBe(400);
  });

  it("validates the rules", async () => {
    const org = await register();
    const bad = (over: Record<string, unknown>) => api().post("/api/v1/competitions").set(auth(org.token)).send(base(over));
    expect((await bad({ juz: [] })).status).toBe(400); // JUZ needs juz
    expect((await bad({ scope: "SURAHS", surahs: [] })).status).toBe(400);
    expect((await bad({ mode: "IN_PERSON", location: "" })).status).toBe(400);
    expect((await bad({ mode: "IN_PERSON", location: "Al-Nour mosque" })).status).toBe(400); // needs the city
    expect((await bad({ mode: "BOTH", location: "Al-Nour mosque", city: "Cairo", mapUrl: "not a link" })).status).toBe(400);
    expect((await bad({ joinDeadline: new Date(Date.now() + 12 * DAY).toISOString() })).status).toBe(400); // after start
    expect((await bad({ startsAt: new Date(Date.now() - DAY).toISOString(), joinDeadline: new Date(Date.now() - 2 * DAY).toISOString() })).status).toBe(400);
    expect((await bad({ scope: "WHOLE", juz: [] })).status).toBe(201);
  });

  it("approval flow: request → organizer approves / declines; no duplicate or self requests", async () => {
    const org = await register();
    const a = await register();
    const b = await register();
    const c = await create(org.token);
    expect((await join(org.token, c.id)).status).toBe(400); // own competition
    const r = await join(a.token, c.id);
    expect(r.body.competition.myStatus).toBe("PENDING");
    expect((await join(a.token, c.id)).status).toBe(409); // already requested
    expect(await types(org.user.id)).toContain("COMPETITION_REQUEST");
    await join(b.token, c.id);
    // Only the organizer sees and decides on requests.
    expect((await api().get(`/api/v1/competitions/${c.id}/participants`).set(auth(a.token))).status).toBe(403);
    const list = await api().get(`/api/v1/competitions/${c.id}/participants`).set(auth(org.token));
    expect(list.body.participants).toHaveLength(2);
    expect((await api().post(`/api/v1/competitions/${c.id}/participants/${a.user.id}`).set(auth(org.token)).send({ action: "approve" })).body.status).toBe("APPROVED");
    expect((await api().post(`/api/v1/competitions/${c.id}/participants/${b.user.id}`).set(auth(org.token)).send({ action: "reject" })).body.status).toBe("REJECTED");
    expect(await types(a.user.id)).toContain("COMPETITION_APPROVED");
    expect(await types(b.user.id)).toContain("COMPETITION_DECLINED");
    // A declined person can't ask again.
    expect((await join(b.token, c.id)).status).toBe(403);
    const seen = await api().get(`/api/v1/competitions/${c.id}`).set(auth(a.token));
    expect(seen.body.competition.approvedCount).toBe(1);
    expect(seen.body.competition.myStatus).toBe("APPROVED");
  });

  it("open joining, place limit, withdrawing and re-joining", async () => {
    const org = await register();
    const a = await register();
    const b = await register();
    const c = await create(org.token, { joinPolicy: "OPEN", maxParticipants: 1 });
    expect((await join(a.token, c.id)).body.competition.myStatus).toBe("APPROVED");
    expect(await types(org.user.id)).toContain("COMPETITION_JOINED");
    const full = await join(b.token, c.id);
    expect(full.status).toBe(400); // all places taken
    expect((await api().get(`/api/v1/competitions/${c.id}`)).body.competition.phase).toBe("FULL");
    // Withdrawing frees the place; the withdrawn person may join again later.
    expect((await api().delete(`/api/v1/competitions/${c.id}/join`).set(auth(a.token))).body.competition.myStatus).toBe("WITHDRAWN");
    expect((await join(b.token, c.id)).body.competition.myStatus).toBe("APPROVED");
    expect((await join(a.token, c.id)).status).toBe(400); // full again
    // The limit can't go below the approved count.
    expect((await api().patch(`/api/v1/competitions/${c.id}`).set(auth(org.token)).send({ maxParticipants: 0 })).status).toBe(400);
    // Approving a pending request is refused when full.
    const d = await register();
    await api().patch(`/api/v1/competitions/${c.id}`).set(auth(org.token)).send({ joinPolicy: "APPROVAL", maxParticipants: 2 });
    await join(d.token, c.id);
    await api().patch(`/api/v1/competitions/${c.id}`).set(auth(org.token)).send({ maxParticipants: 1 });
    expect((await api().post(`/api/v1/competitions/${c.id}/participants/${d.user.id}`).set(auth(org.token)).send({ action: "approve" })).status).toBe(400);
  });

  it("followers only, blocked users and the join deadline", async () => {
    const org = await register();
    const fan = await register();
    const other = await register();
    const c = await create(org.token, { followersOnly: true, joinPolicy: "OPEN" });
    expect((await join(other.token, c.id)).status).toBe(403);
    await api().post(`/api/v1/users/${org.user.id}/follow`).set(auth(fan.token));
    expect((await join(fan.token, c.id)).body.competition.myStatus).toBe("APPROVED");
    const blocked = await register();
    await api().post(`/api/v1/users/${blocked.user.id}/block`).set(auth(org.token));
    const c2 = await create(org.token, { joinPolicy: "OPEN" });
    expect((await join(blocked.token, c2.id)).status).toBe(403);
    // Deadline passed → no more requests.
    await prisma.competition.update({ where: { id: c2.id }, data: { joinDeadline: new Date(Date.now() - 1000) } });
    expect((await join(other.token, c2.id)).status).toBe(400);
    expect((await api().get(`/api/v1/competitions/${c2.id}`)).body.competition.phase).toBe("CLOSED");
  });

  it("date change and cancellation notify everyone taking part; nothing can be done after", async () => {
    const org = await register();
    const a = await register();
    const p = await register();
    const c = await create(org.token, { joinPolicy: "APPROVAL" });
    await join(a.token, c.id);
    await api().post(`/api/v1/competitions/${c.id}/participants/${a.user.id}`).set(auth(org.token)).send({ action: "approve" });
    await join(p.token, c.id); // pending
    await api().patch(`/api/v1/competitions/${c.id}`).set(auth(org.token)).send({ startsAt: new Date(Date.now() + 12 * DAY).toISOString() });
    expect(await types(a.user.id)).toContain("COMPETITION_UPDATED");
    expect(await types(p.user.id)).toContain("COMPETITION_UPDATED");
    expect((await api().patch(`/api/v1/competitions/${c.id}`).set(auth(a.token)).send({ title: "Mine now" })).status).toBe(403);
    const cancelled = await api().post(`/api/v1/competitions/${c.id}/cancel`).set(auth(org.token));
    expect(cancelled.body.competition.phase).toBe("CANCELLED");
    expect(await types(a.user.id)).toContain("COMPETITION_CANCELLED");
    expect((await join(await register().then((x) => x.token), c.id)).status).toBe(400);
  });

  it("reminder N days before goes once to participants and the organizer", async () => {
    const org = await register();
    const a = await register();
    const c = await create(org.token, { joinPolicy: "OPEN", reminderDays: 3 });
    await join(a.token, c.id);
    await runCompetitionReminders(new Date()); // 10 days away: too early
    expect(await types(a.user.id)).not.toContain("COMPETITION_REMINDER");
    const later = new Date(Date.now() + 7.5 * DAY);
    await runCompetitionReminders(later);
    await runCompetitionReminders(later); // only once
    expect((await types(a.user.id)).filter((t) => t === "COMPETITION_REMINDER")).toHaveLength(1);
    expect(await types(org.user.id)).toContain("COMPETITION_REMINDER");
  });

  it("results: only after the start, winners must be participants, then published to everyone", async () => {
    const org = await register();
    const a = await register();
    const b = await register();
    const outsider = await register();
    const c = await create(org.token, { joinPolicy: "OPEN" });
    await join(a.token, c.id);
    await join(b.token, c.id);
    const early = await api().put(`/api/v1/competitions/${c.id}/results`).set(auth(org.token)).send({ winners: [{ userId: a.user.id, rank: 1 }] });
    expect(early.status).toBe(400);
    await prisma.competition.update({ where: { id: c.id }, data: { startsAt: new Date(Date.now() - 1000), joinDeadline: new Date(Date.now() - 2000) } });
    expect((await api().put(`/api/v1/competitions/${c.id}/results`).set(auth(org.token)).send({ winners: [{ userId: outsider.user.id, rank: 1 }] })).status).toBe(400);
    const ok = await api().put(`/api/v1/competitions/${c.id}/results`).set(auth(org.token)).send({ winners: [{ userId: a.user.id, rank: 1, note: "Excellent" }] });
    expect(ok.body.competition.phase).toBe("FINISHED");
    expect(ok.body.competition.winners[0].user.id).toBe(a.user.id);
    expect(await types(a.user.id)).toContain("COMPETITION_WON");
    expect(await types(b.user.id)).toContain("COMPETITION_RESULTS");
    // Everyone sees the results on the post.
    const post = await api().get(`/api/v1/posts/${c.postId}`);
    expect(post.body.post.competition.winners).toHaveLength(1);
  });

  it("deleting the competition post removes it and tells participants", async () => {
    const org = await register();
    const a = await register();
    const c = await create(org.token, { joinPolicy: "OPEN" });
    await join(a.token, c.id);
    expect((await api().delete(`/api/v1/posts/${c.postId}`).set(auth(org.token))).status).toBe(204);
    expect(await prisma.competition.findUnique({ where: { id: c.id } })).toBeNull();
    expect(await types(a.user.id)).toContain("COMPETITION_CANCELLED");
  });
});

describe("competition scope, age and join details", () => {
  it("any scope, age range and the details asked from people who join", async () => {
    const org = await register();
    const kid = await register();
    const adult = await register();
    const r = await api().post("/api/v1/competitions").set(auth(org.token)).send(base({ scope: "ANY", juz: [], ageMin: 7, ageMax: 14, requiredInfo: ["FULL_NAME", "CITY"], joinPolicy: "OPEN" }));
    expect(r.status).toBe(201);
    const c = r.body.competition;
    expect(c.scope).toBe("ANY");
    expect(c.requiredInfo.sort()).toEqual(["AGE", "CITY", "FULL_NAME"]); // an age range always asks the age
    // Missing details → refused
    expect((await api().post(`/api/v1/competitions/${c.id}/join`).set(auth(kid.token)).send({ info: { FULL_NAME: "Omar Ali" } })).status).toBe(400);
    // Outside the age range → refused
    expect((await api().post(`/api/v1/competitions/${c.id}/join`).set(auth(adult.token)).send({ info: { FULL_NAME: "Ahmed", AGE: 30, CITY: "Cairo" } })).status).toBe(400);
    const ok = await api().post(`/api/v1/competitions/${c.id}/join`).set(auth(kid.token)).send({ info: { FULL_NAME: "Omar Ali", AGE: "10", CITY: "Giza" } });
    expect(ok.body.competition.myStatus).toBe("APPROVED");
    const list = await api().get(`/api/v1/competitions/${c.id}/participants`).set(auth(org.token));
    expect(list.body.participants[0].info).toEqual({ FULL_NAME: "Omar Ali", AGE: 10, CITY: "Giza" });
    // Min above max is refused
    expect((await api().post("/api/v1/competitions").set(auth(org.token)).send(base({ ageMin: 15, ageMax: 10 }))).status).toBe(400);
  });

  it("place: venue, city, country and map; the online link only for the organizer and accepted participants", async () => {
    const org = await register();
    const a = await register();
    const b = await register();
    const c = await create(org.token, {
      mode: "BOTH", location: "Al-Nour mosque, 12 Tahrir St", city: "Cairo", country: "Egypt",
      mapUrl: "https://maps.google.com/?q=Al-Nour", onlineLink: "https://meet.example.com/quran", joinPolicy: "APPROVAL",
    });
    const view = async (token?: string) => (await (token ? api().get(`/api/v1/competitions/${c.id}`).set(auth(token)) : api().get(`/api/v1/competitions/${c.id}`))).body.competition;
    const o = await view(org.token);
    expect([o.location, o.city, o.country, o.mapUrl]).toEqual(["Al-Nour mosque, 12 Tahrir St", "Cairo", "Egypt", "https://maps.google.com/?q=Al-Nour"]);
    expect(o.onlineLink).toBe("https://meet.example.com/quran");
    // Visitors, people waiting for approval and the feed see that there is a link, not the link.
    expect((await view()).onlineLink).toBeNull();
    await join(a.token, c.id);
    expect((await view(a.token)).onlineLink).toBeNull();
    expect((await view(a.token)).hasOnlineLink).toBe(true);
    const feed = await api().get("/api/v1/posts?type=COMPETITION").set(auth(org.token));
    expect(feed.body.data.find((p: { id: string }) => p.id === c.postId).competition.onlineLink).toBeNull();
    await api().post(`/api/v1/competitions/${c.id}/participants/${a.user.id}`).set(auth(org.token)).send({ action: "approve" });
    expect((await view(a.token)).onlineLink).toBe("https://meet.example.com/quran");
    expect((await view(b.token)).onlineLink).toBeNull();
    // Changing the place tells the accepted participants.
    await api().patch(`/api/v1/competitions/${c.id}`).set(auth(org.token)).send({ city: "Giza" });
    expect(await types(a.user.id)).toContain("COMPETITION_UPDATED");
    // Online only: the venue is dropped.
    const online = (await api().patch(`/api/v1/competitions/${c.id}`).set(auth(org.token)).send({ mode: "ONLINE" })).body.competition;
    expect([online.location, online.city, online.country, online.mapUrl]).toEqual([null, null, null, null]);
    expect(online.onlineLink).toBe("https://meet.example.com/quran");
  });
});

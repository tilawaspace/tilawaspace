import { describe, expect, it } from "vitest";
import { api, auth, makeTeacher, register, uploadAs, wavBuffer } from "./helpers.js";

describe("auth", () => {
  it("registers, logs in and rejects bad credentials", async () => {
    const { user } = await register({ username: "LoginUser", email: "Login@Test.com" });
    expect(user.username).toBe("loginuser");
    expect((user as Record<string, unknown>).passwordHash).toBeUndefined();
    const ok = await api().post("/api/v1/auth/login").send({ login: "login@test.com", password: "password123" });
    expect(ok.status).toBe(200);
    const me = await api().get("/api/v1/auth/me").set(auth(ok.body.token));
    expect(me.body.user.username).toBe("loginuser");
    const bad = await api().post("/api/v1/auth/login").send({ login: "loginuser", password: "nope" });
    expect(bad.status).toBe(401);
    const dup = await api().post("/api/v1/auth/register").send({ email: "x@y.com", username: "loginuser", password: "password123", displayName: "x" });
    expect(dup.status).toBe(409);
  });

  it("validates input", async () => {
    const res = await api().post("/api/v1/auth/register").send({ email: "bad", username: "a", password: "1", displayName: "" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("hides contact info unless the user opts in", async () => {
    const a = await register();
    await api().patch("/api/v1/users/me").set(auth(a.token)).send({ contactPhone: "+1 555", showContact: false });
    const hidden = await api().get(`/api/v1/users/${a.user.username}`);
    expect(hidden.body.user.contactPhone).toBeNull();
    expect(hidden.body.user.email).toBeUndefined();
    await api().patch("/api/v1/users/me").set(auth(a.token)).send({ showContact: true });
    const shown = await api().get(`/api/v1/users/${a.user.username}`);
    expect(shown.body.user.contactPhone).toBe("+1 555");
  });
});

describe("posts, recitations and evaluations", () => {
  it("requires surah and media for recitations", async () => {
    const a = await register();
    const res = await api().post("/api/v1/posts").set(auth(a.token)).send({ type: "RECITATION", content: "hi" });
    expect(res.status).toBe(400);
    const bad = await api().post("/api/v1/posts").set(auth(a.token)).send({ type: "TEXT", content: "x", surahNumber: 1, ayahFrom: 9 });
    expect(bad.status).toBe(400);
  });

  it("full recitation flow: publish, like, comment, evaluate, notify", async () => {
    const reciter = await register();
    const listener = await register();
    const teacher = await register();
    await makeTeacher(teacher.token, true);

    const up = await uploadAs(reciter.token, wavBuffer(), "ikhlas.wav", "audio/wav");
    expect(up.status).toBe(201);
    expect(up.body.kind).toBe("AUDIO");
    const created = await api()
      .post("/api/v1/posts")
      .set(auth(reciter.token))
      .send({ type: "RECITATION", content: "Surah Al-Ikhlas", mediaUrl: up.body.url, mediaKind: "AUDIO", surahNumber: 112, ayahFrom: 1, ayahTo: 4 });
    expect(created.status).toBe(201);
    const postId = created.body.post.id;
    expect(created.body.post.evaluationEnabled).toBe(true);

    const like = await api().post(`/api/v1/posts/${postId}/like`).set(auth(listener.token));
    expect(like.body.likeCount).toBe(1);
    await api().post(`/api/v1/posts/${postId}/like`).set(auth(listener.token)); // idempotent
    const again = await api().get(`/api/v1/posts/${postId}`).set(auth(listener.token));
    expect(again.body.post.likeCount).toBe(1);
    expect(again.body.post.likedByMe).toBe(true);

    const c = await api().post(`/api/v1/posts/${postId}/comments`).set(auth(listener.token)).send({ content: "ما شاء الله" });
    expect(c.status).toBe(201);

    const scores = { pronunciation: 4, tajweed: 4, makharij: 4, fluency: 5, memorization: 5, overall: 4 };
    const self = await api().put(`/api/v1/posts/${postId}/evaluations`).set(auth(reciter.token)).send(scores);
    expect(self.status).toBe(400);
    const e1 = await api().put(`/api/v1/posts/${postId}/evaluations`).set(auth(listener.token)).send(scores);
    expect(e1.body.evaluation.isTeacherReview).toBe(false);
    const e2 = await api().put(`/api/v1/posts/${postId}/evaluations`).set(auth(teacher.token)).send({ ...scores, overall: 5 });
    expect(e2.body.evaluation.isTeacherReview).toBe(true);
    const invalid = await api().put(`/api/v1/posts/${postId}/evaluations`).set(auth(listener.token)).send({ ...scores, overall: 9 });
    expect(invalid.status).toBe(400);

    const list = await api().get(`/api/v1/posts/${postId}/evaluations`);
    expect(list.body.summary.community.overall).toBe(4);
    expect(list.body.summary.teachers.overall).toBe(5);

    const notifs = await api().get("/api/v1/notifications").set(auth(reciter.token));
    const types = notifs.body.data.map((n: { type: string }) => n.type).sort();
    expect(types).toEqual(["COMMENT", "EVALUATION", "EVALUATION", "LIKE"]);
    const count = await api().get("/api/v1/notifications/unread-count").set(auth(reciter.token));
    expect(count.body.count).toBe(4);
    await api().post("/api/v1/notifications/read").set(auth(reciter.token)).send({});
    const after = await api().get("/api/v1/notifications/unread-count").set(auth(reciter.token));
    expect(after.body.count).toBe(0);

    const profile = await api().get(`/api/v1/users/${reciter.user.username}`);
    expect(profile.body.user.reputation.recitation.teacherCount).toBe(1);
  });

  it("respects post visibility, follows and blocks", async () => {
    const author = await register();
    const follower = await register();
    const stranger = await register();
    await api().post(`/api/v1/users/${author.user.id}/follow`).set(auth(follower.token));
    const p = await api().post("/api/v1/posts").set(auth(author.token)).send({ content: "followers only", visibility: "FOLLOWERS" });
    const id = p.body.post.id;
    expect((await api().get(`/api/v1/posts/${id}`).set(auth(follower.token))).status).toBe(200);
    expect((await api().get(`/api/v1/posts/${id}`).set(auth(stranger.token))).status).toBe(404);
    expect((await api().get(`/api/v1/posts/${id}`)).status).toBe(404);

    const feed = await api().get("/api/v1/posts?scope=following").set(auth(follower.token));
    expect(feed.body.data.some((x: { id: string }) => x.id === id)).toBe(true);

    await api().post(`/api/v1/users/${author.user.id}/block`).set(auth(follower.token));
    expect((await api().get(`/api/v1/posts/${id}`).set(auth(follower.token))).status).toBe(404);
    const prof = await api().get(`/api/v1/users/${follower.user.username}`).set(auth(author.token));
    expect(prof.status).toBe(404);
  });

  it("only the author can delete a post", async () => {
    const a = await register();
    const b = await register();
    const p = await api().post("/api/v1/posts").set(auth(a.token)).send({ content: "mine" });
    expect((await api().delete(`/api/v1/posts/${p.body.post.id}`).set(auth(b.token))).status).toBe(403);
    expect((await api().delete(`/api/v1/posts/${p.body.post.id}`).set(auth(a.token))).status).toBe(204);
  });
});

describe("directory and reviews", () => {
  it("lists teachers with filters and accepts reviews", async () => {
    const t = await register({ country: "Testland", gender: "FEMALE" });
    await api().put("/api/v1/teachers/me").set(auth(t.token)).send({ specializations: ["CHILDREN"], teachingModes: ["HOME_VISIT"], isFree: true });
    const s = await register();
    const found = await api().get("/api/v1/teachers?country=testland&specialization=CHILDREN&gender=FEMALE");
    expect(found.body.data.map((x: { id: string }) => x.id)).toContain(t.user.id);
    const none = await api().get("/api/v1/teachers?country=testland&specialization=IJAZAH");
    expect(none.body.data).toHaveLength(0);

    const r = await api().put(`/api/v1/users/${t.user.id}/reviews`).set(auth(s.token)).send({ rating: 5, comment: "great" });
    expect(r.status).toBe(200);
    const notTeacher = await api().put(`/api/v1/users/${s.user.id}/reviews`).set(auth(t.token)).send({ rating: 1 });
    expect(notTeacher.status).toBe(400);
    const again = await api().get("/api/v1/teachers?country=testland");
    expect(again.body.data[0].rating).toEqual({ average: 5, count: 1 });
  });

  it("only teachers and institutions can publish opportunities", async () => {
    const u = await register();
    const body = { type: "FREE_CLASS", title: "Free Hifz class", description: "Join us" };
    expect((await api().post("/api/v1/opportunities").set(auth(u.token)).send(body)).status).toBe(403);
    await makeTeacher(u.token);
    expect((await api().post("/api/v1/opportunities").set(auth(u.token)).send(body)).status).toBe(201);
  });
});

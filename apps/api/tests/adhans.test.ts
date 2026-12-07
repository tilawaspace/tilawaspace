import { describe, expect, it } from "vitest";
import { api, auth, register, uploadAs, wavBuffer } from "./helpers.js";

describe("my adhan (own voice)", () => {
  it("is private, can be shared as an audio post, and deleted", async () => {
    const a = await register();
    const b = await register();
    const up = await uploadAs(a.token, wavBuffer(), "adhan.wav", "audio/wav");
    expect(up.status).toBe(201);
    const created = await api().post("/api/v1/me/adhans").set(auth(a.token)).send({ url: up.body.url, title: "أذاني", durationSec: 95 });
    expect(created.status).toBe(201);
    const id = created.body.adhan.id;
    // Only the owner sees it.
    expect((await api().get("/api/v1/me/adhans").set(auth(a.token))).body.adhans).toHaveLength(1);
    expect((await api().get("/api/v1/me/adhans").set(auth(b.token))).body.adhans).toHaveLength(0);
    expect((await api().get("/api/v1/me/adhans")).status).toBe(401);
    expect((await api().delete(`/api/v1/me/adhans/${id}`).set(auth(b.token))).status).toBe(403);
    // Someone else's upload can't be saved as my adhan.
    expect((await api().post("/api/v1/me/adhans").set(auth(b.token)).send({ url: up.body.url })).status).toBe(400);
    // Share as an AUDIO post, then link it.
    const post = await api().post("/api/v1/posts").set(auth(a.token)).send({ type: "AUDIO", content: "🕌 أذان بصوتي", visibility: "PUBLIC", mediaUrl: up.body.url, mediaKind: "AUDIO" });
    expect(post.status).toBe(201);
    const linked = await api().patch(`/api/v1/me/adhans/${id}`).set(auth(a.token)).send({ postId: post.body.post.id });
    expect(linked.body.adhan.postId).toBe(post.body.post.id);
    // Deleting the recording keeps the shared post (and its audio).
    expect((await api().delete(`/api/v1/me/adhans/${id}`).set(auth(a.token))).status).toBe(204);
    expect((await api().get("/api/v1/me/adhans").set(auth(a.token))).body.adhans).toHaveLength(0);
    expect((await api().get(`/api/v1/posts/${post.body.post.id}`).set(auth(b.token))).status).toBe(200);
  });
});

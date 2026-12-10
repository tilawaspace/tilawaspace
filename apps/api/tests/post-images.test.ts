import { describe, expect, it } from "vitest";
import { api, auth, pngBuffer, register, uploadAs } from "./helpers.js";

describe("multi-photo posts", () => {
  it("keeps up to 10 own photos in order; the first is the cover", async () => {
    const a = await register();
    const b = await register();
    const urls: string[] = [];
    for (let i = 0; i < 3; i++) urls.push((await uploadAs(a.token, pngBuffer(), `p${i}.png`, "image/png")).body.url);
    const res = await api().post("/api/v1/posts").set(auth(a.token)).send({ type: "IMAGE", content: "صور", images: urls });
    expect(res.status).toBe(201);
    expect(res.body.post.images).toEqual(urls);
    expect(res.body.post.mediaUrl).toBe(urls[0]);
    expect(res.body.post.mediaKind).toBe("IMAGE");
    const got = await api().get(`/api/v1/posts/${res.body.post.id}`).set(auth(b.token));
    expect(got.body.post.images).toHaveLength(3);
    // Someone else's photo can't be used; more than 10 is refused.
    expect((await api().post("/api/v1/posts").set(auth(b.token)).send({ type: "IMAGE", images: [urls[0]] })).status).toBe(400);
    expect((await api().post("/api/v1/posts").set(auth(a.token)).send({ type: "IMAGE", images: Array(11).fill(urls[0]) })).status).toBe(400);
  });
});

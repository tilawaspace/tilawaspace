import { describe, expect, it } from "vitest";
import { api, auth, pngBuffer, register, uploadAs, wavBuffer } from "./helpers.js";

describe("secure uploads", () => {
  it("requires a verified, active account", async () => {
    expect((await api().post("/api/v1/uploads").attach("file", pngBuffer(), { filename: "a.png", contentType: "image/png" })).status).toBe(401);
    const unverified = await register({}, { verified: false });
    expect((await uploadAs(unverified.token, pngBuffer(), "a.png", "image/png")).status).toBe(403);
  });

  it("detects the real type from file contents", async () => {
    const u = await register();
    const img = await uploadAs(u.token, pngBuffer(), "photo.jpg", "image/jpeg"); // wrong name/type, real PNG
    expect(img.status).toBe(201);
    expect(img.body).toMatchObject({ kind: "IMAGE", mimeType: "image/png" });
    expect(img.body.url).toMatch(/^\/uploads\/[0-9a-f-]{36}\.png$/);
    const audio = await uploadAs(u.token, wavBuffer(), "rec.wav", "audio/wav");
    expect(audio.body.kind).toBe("AUDIO");
    // Disguised files are rejected
    expect((await uploadAs(u.token, Buffer.from("<script>alert(1)</script>"), "x.png", "image/png")).status).toBe(400);
    expect((await uploadAs(u.token, Buffer.from("<html><body>hi</body></html>"), "x.mp3", "audio/mpeg")).status).toBe(400);
    expect((await uploadAs(u.token, Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>'), "x.svg", "image/svg+xml")).status).toBe(400);
    expect((await uploadAs(u.token, Buffer.from("MZ\x90\x00 fake exe"), "x.webm", "video/webm")).status).toBe(400);
    expect((await uploadAs(u.token, Buffer.from("hello"), "notes.txt", "text/plain")).status).toBe(400);
  });

  it("enforces per-type size limits", async () => {
    const u = await register();
    const big = Buffer.concat([pngBuffer(), Buffer.alloc(11 * 1024 * 1024)]);
    const res = await uploadAs(u.token, big, "big.png", "image/png");
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe("FILE_TOO_LARGE");
  });

  it("serves files safely", async () => {
    const u = await register();
    const img = await uploadAs(u.token, pngBuffer(), "a.png", "image/png");
    const file = await api().get(img.body.url);
    expect(file.status).toBe(200);
    expect(file.headers["content-type"]).toBe("image/png");
    expect(file.headers["x-content-type-options"]).toBe("nosniff");
    expect(file.headers["content-security-policy"]).toContain("sandbox");
    expect((await api().get("/uploads/.tmp/anything")).status).toBe(404);
    const traversal = await api().get("/uploads/..%2fpackage.json");
    expect([403, 404]).toContain(traversal.status);
    expect((await api().get("/uploads/does-not-exist.png")).status).toBe(404);
  });

  it("only lets people attach their own uploads of the right kind", async () => {
    const a = await register();
    const b = await register();
    const aAudio = await uploadAs(a.token, wavBuffer(), "a.wav", "audio/wav");
    const aImg = await uploadAs(a.token, pngBuffer(), "a.png", "image/png");
    const post = (token: string, body: object) => api().post("/api/v1/posts").set(auth(token)).send({ content: "x", ...body });
    expect((await post(b.token, { mediaUrl: aAudio.body.url, mediaKind: "AUDIO" })).status).toBe(400); // someone else's file
    expect((await post(a.token, { mediaUrl: "https://evil.example/x.mp3", mediaKind: "AUDIO" })).status).toBe(400); // external URL
    expect((await post(a.token, { mediaUrl: aImg.body.url, mediaKind: "AUDIO" })).status).toBe(400); // wrong kind
    expect((await post(a.token, { mediaUrl: aAudio.body.url, mediaKind: "AUDIO" })).status).toBe(201);
    // Profile images
    expect((await api().patch("/api/v1/users/me").set(auth(b.token)).send({ avatarUrl: aImg.body.url })).status).toBe(400);
    expect((await api().patch("/api/v1/users/me").set(auth(a.token)).send({ avatarUrl: aAudio.body.url })).status).toBe(400);
    expect((await api().patch("/api/v1/users/me").set(auth(a.token)).send({ avatarUrl: "javascript:alert(1)" })).status).toBe(400);
    expect((await api().patch("/api/v1/users/me").set(auth(a.token)).send({ avatarUrl: aImg.body.url })).status).toBe(200);
    expect((await api().patch("/api/v1/users/me").set(auth(a.token)).send({ avatarUrl: aImg.body.url, bio: "same avatar" })).status).toBe(200);
  });
});

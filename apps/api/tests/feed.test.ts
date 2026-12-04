import { describe, expect, it } from "vitest";
import { api, auth, register } from "./helpers.js";
import { prisma } from "../src/lib/prisma.js";
import { rankPosts, scorePost } from "../src/lib/feed-rank.js";

const base = { language: null, evaluations: 0, likeCount: 0, commentCount: 0, author: { country: null, isTeacher: false, isVerified: false, accountType: "PERSONAL" } };
const viewer = { country: "Egypt", locale: "ar", following: new Set<string>() };

describe("feed ranking", () => {
  it("boosts the viewer's country, follows and engagement, and fades old posts", () => {
    const now = Date.now();
    const h = (n: number) => new Date(now - n * 3_600_000);
    const local = { ...base, id: "a", authorId: "1", createdAt: h(3), author: { ...base.author, country: "Egypt" } };
    const far = { ...base, id: "b", authorId: "2", createdAt: h(2), author: { ...base.author, country: "Canada" } };
    expect(scorePost(local, viewer, now)).toBeGreaterThan(scorePost(far, viewer, now));
    expect(scorePost({ ...far, likeCount: 30 }, viewer, now)).toBeGreaterThan(scorePost(far, viewer, now));
    expect(scorePost(far, { ...viewer, following: new Set(["2"]) }, now)).toBeGreaterThan(scorePost(far, viewer, now));
    expect(scorePost({ ...local, createdAt: h(96) }, viewer, now)).toBeLessThan(scorePost(far, viewer, now));
  });

  it("does not put the same author twice in a row when others are available", () => {
    const now = new Date();
    const p = (id: string, authorId: string, likes: number) => ({ ...base, id, authorId, createdAt: now, likeCount: likes });
    const order = rankPosts([p("1", "x", 50), p("2", "x", 40), p("3", "y", 1)], viewer).map((x) => x.authorId);
    expect(order).toEqual(["x", "y", "x"]);
  });

  it("serves posts from the viewer's country first on the home feed, then pages without repeats", async () => {
    const eg = await register({ country: "Egypt" });
    const ca = await register({ country: "Canada" });
    const viewerAcc = await register({ country: "Egypt" });
    const mk = async (token: string, content: string) => (await api().post("/api/v1/posts").set(auth(token)).send({ content })).body.post.id as string;
    const egPost = await mk(eg.token, "من مصر");
    const caPost = await mk(ca.token, "from Canada");
    await prisma.post.update({ where: { id: egPost }, data: { createdAt: new Date(Date.now() - 60 * 60_000) } });
    const first = await api().get("/api/v1/posts?scope=all&sort=smart&limit=50").set(auth(viewerAcc.token));
    expect(first.status).toBe(200);
    const ids = first.body.data.map((x: { id: string }) => x.id);
    expect(ids.indexOf(egPost)).toBeLessThan(ids.indexOf(caPost));
    // Pagination: small pages cover the same posts once each.
    const seen: string[] = [];
    let cursor: string | null = null;
    do {
      const r = await api().get(`/api/v1/posts?scope=all&sort=smart&limit=2${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`).set(auth(viewerAcc.token));
      seen.push(...r.body.data.map((x: { id: string }) => x.id));
      cursor = r.body.nextCursor;
    } while (cursor && seen.length < 400);
    expect(new Set(seen).size).toBe(seen.length);
    expect(seen).toEqual(expect.arrayContaining([egPost, caPost]));
  });
});

describe("reserved usernames", () => {
  it("does not let members register the official name or look-alikes", async () => {
    for (const u of ["tilawaspace", "tilawa_space", "TilawaSpace.Official", "admin"]) {
      const r = await api().post("/api/v1/auth/register").send({ email: `${u.replace(/\W/g, "")}x@test.com`, username: u, password: "password123", displayName: "X" });
      expect(r.status).toBe(400);
    }
  });
});

describe("sitemap, live updates and downloads", () => {
  it("serves a sitemap index and its parts: main pages, surahs, profiles and public posts", async () => {
    const a = await register();
    const id = (await api().post("/api/v1/posts").set(auth(a.token)).send({ content: "sitemap test" })).body.post.id;
    const r = await api().get("/sitemap.xml");
    expect(r.status).toBe(200);
    expect(r.headers["content-type"]).toMatch(/xml/);
    expect(r.text).toContain("<sitemapindex");
    for (const part of ["pages", "quran", "profiles", "posts"]) expect(r.text).toContain(`/sitemaps/${part}.xml</loc>`);
    const quran = await api().get("/sitemaps/quran.xml");
    expect(quran.status).toBe(200);
    expect(quran.text).toContain("/quran/114</loc>");
    const pages = await api().get("/sitemaps/pages.xml");
    expect(pages.text).toContain("/teachers</loc>");
    expect((await api().get("/sitemaps/posts.xml")).status).toBe(200);
    expect((await api().get("/sitemaps/nope.xml")).status).toBe(404);
    // Built once an hour: a post made in this test may or may not be in the cached copy.
    expect(typeof id).toBe("string");
  });

  it("streams like and comment counts to connected pages", async () => {
    const a = await register();
    const b = await register();
    const id = (await api().post("/api/v1/posts").set(auth(a.token)).send({ content: "live" })).body.post.id;
    const { app } = await import("./helpers.js");
    const server = app.listen(0);
    const port = (server.address() as { port: number }).port;
    const ctrl = new AbortController();
    const res = await fetch(`http://127.0.0.1:${port}/api/v1/realtime`, { signal: ctrl.signal });
    const reader = res.body!.getReader();
    const got: string[] = [];
    const reading = (async () => {
      const dec = new TextDecoder();
      for (;;) { const { value, done } = await reader.read(); if (done) break; got.push(dec.decode(value)); if (got.join("").includes('"likeCount":1')) break; }
    })();
    await new Promise((r) => setTimeout(r, 100));
    await api().post(`/api/v1/posts/${id}/like`).set(auth(b.token));
    await Promise.race([reading, new Promise((r) => setTimeout(r, 3000))]);
    ctrl.abort();
    server.close();
    expect(got.join("")).toContain(`"id":"${id}"`);
    expect(got.join("")).toContain('"likeCount":1');
  });
});

describe("counters fallback", () => {
  it("returns current counters for visible posts only", async () => {
    const a = await register();
    const b = await register();
    const pub = (await api().post("/api/v1/posts").set(auth(a.token)).send({ content: "c1" })).body.post.id;
    const priv = (await api().post("/api/v1/posts").set(auth(a.token)).send({ content: "c2", visibility: "PRIVATE" })).body.post.id;
    await api().post(`/api/v1/posts/${pub}/comments`).set(auth(b.token)).send({ content: "hi" });
    const r = await api().get(`/api/v1/posts/counts?ids=${pub},${priv}`).set(auth(b.token));
    expect(r.status).toBe(200);
    expect(r.body.counts).toEqual([{ id: pub, likeCount: 0, commentCount: 1, evaluations: 0 }]);
  });
});

describe("notifications and account deletion", () => {
  it("pages notifications and deletes one or all", async () => {
    const a = await register();
    const b = await register();
    const id = (await api().post("/api/v1/posts").set(auth(a.token)).send({ content: "n" })).body.post.id;
    for (let i = 0; i < 3; i++) await api().post(`/api/v1/posts/${id}/comments`).set(auth(b.token)).send({ content: `c${i}` });
    const p1 = await api().get("/api/v1/notifications?limit=2").set(auth(a.token));
    expect(p1.body.data).toHaveLength(2);
    expect(p1.body.nextCursor).toBeTruthy();
    const p2 = await api().get(`/api/v1/notifications?limit=2&cursor=${p1.body.nextCursor}`).set(auth(a.token));
    expect(p2.body.data).toHaveLength(1);
    expect((await api().delete(`/api/v1/notifications/${p1.body.data[0].id}`).set(auth(a.token))).status).toBe(204);
    expect((await api().delete(`/api/v1/notifications/${p1.body.data[1].id}`).set(auth(b.token))).status).toBe(204); // not b's: nothing happens
    expect((await api().get("/api/v1/notifications").set(auth(a.token))).body.data).toHaveLength(2);
    expect((await api().delete("/api/v1/notifications").set(auth(a.token))).status).toBe(204);
    expect((await api().get("/api/v1/notifications").set(auth(a.token))).body.data).toHaveLength(0);
  });

  it("deletes the account only with the right password, with everything it owns", async () => {
    const a = await register();
    const id = (await api().post("/api/v1/posts").set(auth(a.token)).send({ content: "bye" })).body.post.id;
    expect((await api().delete("/api/v1/users/me").set(auth(a.token)).send({ password: "wrong" })).status).toBe(400);
    expect((await api().delete("/api/v1/users/me").set(auth(a.token)).send({ password: "password123" })).status).toBe(204);
    expect(await prisma.user.findUnique({ where: { id: a.user.id } })).toBeNull();
    expect(await prisma.post.findUnique({ where: { id } })).toBeNull();
    expect((await api().get("/api/v1/auth/me").set(auth(a.token))).status).toBe(401);
  });
});

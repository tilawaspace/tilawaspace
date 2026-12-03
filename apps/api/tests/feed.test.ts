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

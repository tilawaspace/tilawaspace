import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { api, app, auth, register } from "./helpers.js";

/** Live stream (/api/v1/realtime): public post events for everyone, personal events for the signed-in member. */
let server: Server;
let base = "";
beforeAll(async () => {
  server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1`;
});
afterAll(() => new Promise<void>((r) => server.close(() => r())));

/** Opens the stream and collects events until [until] matches (or times out). */
async function listen(token: string | null, until: (e: Record<string, unknown>) => boolean, trigger: () => Promise<unknown>) {
  const ctrl = new AbortController();
  const res = await fetch(`${base}/realtime${token ? `?token=${token}` : ""}`, { signal: ctrl.signal });
  const reader = res.body!.getReader();
  const dec = new TextDecoder();
  let buf = "";
  const events: Record<string, unknown>[] = [];
  let triggered = false;
  const deadline = Date.now() + 5000;
  try {
    while (Date.now() < deadline) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i: number;
      while ((i = buf.indexOf("\n\n")) >= 0) {
        const chunk = buf.slice(0, i);
        buf = buf.slice(i + 2);
        const line = chunk.split("\n").find((l) => l.startsWith("data:"));
        if (!line) continue;
        const e = JSON.parse(line.slice(5));
        events.push(e);
        if (e.type === "hello" && !triggered) { triggered = true; await trigger(); }
        if (until(e)) return events;
      }
    }
    return events;
  } finally {
    ctrl.abort();
  }
}

describe("realtime", () => {
  it("announces new public posts and counter changes to everyone", async () => {
    const a = await register();
    const events = await listen(null, (e) => e.type === "newPost", () =>
      api().post("/api/v1/posts").set(auth(a.token)).send({ type: "TEXT", content: "live!" }));
    expect(events.some((e) => e.type === "newPost" && e.authorId === a.user.id)).toBe(true);
  });

  it("sends a member their own notification and message events only", async () => {
    const a = await register();
    const b = await register();
    const post = await api().post("/api/v1/posts").set(auth(a.token)).send({ type: "TEXT", content: "hello" });
    // b likes a's post → a gets a live "notification".
    const forA = await listen(a.token, (e) => e.type === "notification", () => api().post(`/api/v1/posts/${post.body.post.id}/like`).set(auth(b.token)));
    expect(forA.some((e) => e.type === "notification")).toBe(true);

    // b messages a → a gets "message" with the conversation id.
    const conv = await api().post("/api/v1/conversations").set(auth(b.token)).send({ userId: a.user.id });
    const msgs = await listen(a.token, (e) => e.type === "message", () =>
      api().post(`/api/v1/conversations/${conv.body.id}/messages`).set(auth(b.token)).send({ body: "salam" }));
    expect(msgs.find((e) => e.type === "message")?.conversationId).toBe(conv.body.id);

    // A stream without a token never receives personal events.
    const anon = await listen(null, (e) => e.type === "notification" || e.type === "post", () => api().post(`/api/v1/posts/${post.body.post.id}/like`).set(auth(a.token)).then(() =>
      api().post(`/api/v1/conversations/${conv.body.id}/messages`).set(auth(b.token)).send({ body: "again" })));
    expect(anon.some((e) => e.type === "message" || e.type === "notification")).toBe(false);
  });
});

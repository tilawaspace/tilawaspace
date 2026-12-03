/**
 * Live updates: likes, comments and reviews update on every open page.
 *  1. A Server-Sent Events stream (/api/v1/realtime) pushes changes instantly.
 *  2. As a safety net, the counters of the posts on screen are re-checked every few seconds
 *     (fast when the stream is not getting through, e.g. behind a buffering proxy, slower when
 *     it is, to catch anything another server process handled).
 */
import { useEffect, useSyncExternalStore } from "react";
import type { QueryClient } from "@tanstack/react-query";
import { api, getToken } from "./api";

export interface LiveCounts { likeCount: number; commentCount: number; evaluations: number }
type LiveEvent =
  | ({ type: "post"; id: string } & LiveCounts)
  | { type: "comments"; postId: string }
  | { type: "newPost"; id: string; authorId: string }
  // Personal events (the stream carries the member's token): notifications, messages, read receipts.
  | { type: "notification" }
  | { type: "message" | "read"; conversationId: string }
  | { type: "hello" | "ping" };

const counts = new Map<string, LiveCounts>();
const watched = new Map<string, number>(); // post id → number of cards showing it
const subs = new Set<() => void>();
let es: EventSource | null = null;
let client: QueryClient | null = null;
let lastStreamData = 0;
let streamToken: string | null = null;

/** Apply new counters; refresh an open comment list or reviews when they changed. */
function apply(id: string, next: LiveCounts) {
  const prev = counts.get(id);
  if (prev && prev.likeCount === next.likeCount && prev.commentCount === next.commentCount && prev.evaluations === next.evaluations) return;
  counts.set(id, next);
  subs.forEach((f) => f());
  if (prev && prev.commentCount !== next.commentCount) client?.invalidateQueries({ queryKey: ["comments", id] });
  if (prev && prev.evaluations !== next.evaluations) client?.invalidateQueries({ queryKey: ["evaluations", id] });
}

function connect() {
  if (es || typeof EventSource === "undefined" || document.visibilityState === "hidden") return;
  const origin = (import.meta.env.VITE_API_ORIGIN as string | undefined) ?? "";
  streamToken = getToken();
  // EventSource can't send headers, so the token goes in the URL (signed-in members also get their own events).
  es = new EventSource(`${origin}/api/v1/realtime${streamToken ? `?token=${encodeURIComponent(streamToken)}` : ""}`);
  es.onmessage = (m) => {
    lastStreamData = Date.now();
    let e: LiveEvent;
    try { e = JSON.parse(m.data); } catch { return; }
    if (e.type === "post") apply(e.id, { likeCount: e.likeCount, commentCount: e.commentCount, evaluations: e.evaluations });
    else if (e.type === "comments") client?.invalidateQueries({ queryKey: ["comments", e.postId] });
    else if (e.type === "notification") {
      client?.invalidateQueries({ queryKey: ["unread"] });
      client?.invalidateQueries({ queryKey: ["notifications"] });
    } else if (e.type === "message" || e.type === "read") client?.invalidateQueries({ queryKey: ["messages"] });
  };
}

async function poll() {
  const ids = [...watched.keys()];
  for (let i = 0; i < ids.length; i += 100) {
    try {
      const { counts: rows } = await api<{ counts: Array<{ id: string } & LiveCounts> }>(`/posts/counts?ids=${ids.slice(i, i + 100).join(",")}`);
      for (const r of rows) apply(r.id, { likeCount: r.likeCount, commentCount: r.commentCount, evaluations: r.evaluations });
    } catch { /* try again next time */ }
  }
}

/** Start live updates (called once from the app root). */
export function startLive(qc: QueryClient) {
  client = qc;
  connect();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") { es?.close(); es = null; }
    else { connect(); void poll(); }
  });
  let lastPoll = 0;
  setInterval(() => {
    // Signed in or out since the stream opened: reconnect with the current token.
    if (es && getToken() !== streamToken) { es.close(); es = null; connect(); }
    if (document.visibilityState === "hidden" || !watched.size) return;
    const streamOk = Date.now() - lastStreamData < 45_000;
    if (Date.now() - lastPoll >= (streamOk ? 30_000 : 8_000)) { lastPoll = Date.now(); void poll(); }
  }, 2_000);
}

/** Latest live counters for a post (undefined until known); also marks the post as on screen. */
export function useLivePost(id: string): LiveCounts | undefined {
  useEffect(() => {
    watched.set(id, (watched.get(id) ?? 0) + 1);
    return () => { const n = (watched.get(id) ?? 1) - 1; if (n > 0) watched.set(id, n); else watched.delete(id); };
  }, [id]);
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => counts.get(id), () => undefined);
}

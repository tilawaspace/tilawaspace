/**
 * Live updates from /api/v1/realtime (Server-Sent Events): likes, comments and reviews on public
 * posts update on every open page. One shared connection, opened on first use, closed while the
 * tab is hidden (the browser reconnects automatically after network drops).
 */
import { useSyncExternalStore } from "react";
import type { QueryClient } from "@tanstack/react-query";

export interface LiveCounts { likeCount: number; commentCount: number; evaluations: number }
type LiveEvent = ({ type: "post"; id: string } & LiveCounts) | { type: "comments"; postId: string };

const counts = new Map<string, LiveCounts>();
const subs = new Set<() => void>();
let es: EventSource | null = null;
let client: QueryClient | null = null;

function connect() {
  if (es || typeof EventSource === "undefined" || document.visibilityState === "hidden") return;
  const origin = (import.meta.env.VITE_API_ORIGIN as string | undefined) ?? "";
  es = new EventSource(`${origin}/api/v1/realtime`);
  es.onmessage = (m) => {
    let e: LiveEvent;
    try { e = JSON.parse(m.data); } catch { return; }
    if (e.type === "post") {
      counts.set(e.id, { likeCount: e.likeCount, commentCount: e.commentCount, evaluations: e.evaluations });
      subs.forEach((f) => f());
      client?.invalidateQueries({ queryKey: ["evaluations", e.id] });
    } else if (e.type === "comments") {
      client?.invalidateQueries({ queryKey: ["comments", e.postId] });
    }
  };
}

/** Start live updates (called once from the app root). */
export function startLive(qc: QueryClient) {
  client = qc;
  connect();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") { es?.close(); es = null; } else connect();
  });
}

/** Latest live counters for a post, or undefined until something changes. */
export function useLivePost(id: string): LiveCounts | undefined {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => counts.get(id), () => undefined);
}

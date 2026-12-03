/**
 * Live updates (Server-Sent Events). Clients keep one connection to /api/v1/realtime and get
 * small events when a public post's likes, comments or reviews change, so open pages update
 * without reloading. In-process bus: with several server processes, each one only relays what
 * happened in it (pages still refresh on their own schedule).
 */
import { EventEmitter } from "node:events";
import type { Request, Response } from "express";
import { prisma } from "./prisma.js";

export type LiveEvent =
  | { type: "post"; id: string; likeCount: number; commentCount: number; evaluations: number }
  | { type: "comments"; postId: string };

const bus = new EventEmitter();
bus.setMaxListeners(0);

/** Send the post's current counters (public posts only). Never throws. */
export async function publishPost(postId: string, opts: { comments?: boolean } = {}) {
  try {
    const p = await prisma.post.findUnique({
      where: { id: postId },
      select: { id: true, visibility: true, isHidden: true, likeCount: true, commentCount: true, _count: { select: { evaluations: true } } },
    });
    if (!p || p.visibility !== "PUBLIC" || p.isHidden) return;
    bus.emit("event", { type: "post", id: p.id, likeCount: p.likeCount, commentCount: p.commentCount, evaluations: p._count.evaluations } satisfies LiveEvent);
    if (opts.comments) bus.emit("event", { type: "comments", postId: p.id } satisfies LiveEvent);
  } catch { /* live updates are best effort */ }
}

export function realtimeHandler(req: Request, res: Response) {
  res.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no", // proxies (nginx, Passenger) must not hold events back
  });
  const flush = () => (res as Response & { flush?: () => void }).flush?.(); // compression middleware
  res.write("retry: 5000\n\n");
  flush();
  const send = (e: LiveEvent) => { res.write(`data: ${JSON.stringify(e)}\n\n`); flush(); };
  bus.on("event", send);
  const ping = setInterval(() => { res.write(": ping\n\n"); flush(); }, 25_000);
  req.on("close", () => { clearInterval(ping); bus.off("event", send); });
}

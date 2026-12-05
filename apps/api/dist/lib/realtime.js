/**
 * Live updates (Server-Sent Events). Clients keep one connection to /api/v1/realtime and get
 * small events when a public post's likes, comments or reviews change, so open pages update
 * without reloading. In-process bus: with several server processes, each one only relays what
 * happened in it (pages still refresh on their own schedule).
 */
import { EventEmitter } from "node:events";
import { prisma } from "./prisma.js";
const bus = new EventEmitter();
bus.setMaxListeners(0);
/** Send the post's current counters (public posts only). Never throws. */
export async function publishPost(postId, opts = {}) {
    try {
        const p = await prisma.post.findUnique({
            where: { id: postId },
            select: { id: true, visibility: true, isHidden: true, likeCount: true, commentCount: true, _count: { select: { evaluations: true } } },
        });
        if (!p || p.visibility !== "PUBLIC" || p.isHidden)
            return;
        bus.emit("event", { type: "post", id: p.id, likeCount: p.likeCount, commentCount: p.commentCount, evaluations: p._count.evaluations });
        if (opts.comments)
            bus.emit("event", { type: "comments", postId: p.id });
    }
    catch { /* live updates are best effort */ }
}
/** A new public post (feeds show "new posts"). Never throws. */
export function publishNewPost(id, authorId) {
    bus.emit("event", { type: "newPost", id, authorId });
}
/** Tell one member's open apps/pages that something changed for them. */
export function publishUser(userId, e) {
    bus.emit(`user:${userId}`, e);
}
/** Members connected right now (tests and diagnostics). */
export const connectedListeners = (userId) => bus.listenerCount(`user:${userId}`);
export function realtimeHandler(req, res) {
    res.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no", // proxies (nginx, Passenger) must not hold events back
    });
    const flush = () => res.flush?.(); // compression middleware
    // A 2 KB comment first: some proxies only start passing a stream on after a first chunk.
    res.write(`:${" ".repeat(2048)}\nretry: 5000\n\n`);
    const send = (e) => { res.write(`data: ${JSON.stringify(e)}\n\n`); flush(); };
    send({ type: "hello" });
    bus.on("event", send);
    // Signed-in streams (optionalAuth ran before) also get the member's own events.
    const userKey = req.user ? `user:${req.user.id}` : null;
    if (userKey)
        bus.on(userKey, send);
    // Pings are real events so the page can tell the stream is alive (and fall back if not).
    const ping = setInterval(() => send({ type: "ping" }), 20_000);
    req.on("close", () => { clearInterval(ping); bus.off("event", send); if (userKey)
        bus.off(userKey, send); });
}
//# sourceMappingURL=realtime.js.map
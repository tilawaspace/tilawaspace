import { Router } from "express";
import { z } from "zod";
import rateLimit from "express-rate-limit";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { forbidden, HttpError, notFound } from "../lib/errors.js";
import { userSummarySelect } from "../lib/serialize.js";
import { me, requireAuth } from "../middleware/auth.js";
import { isBlockedBetween } from "../lib/blocks.js";
import { follows, hasTrustedRelation } from "../lib/relations.js";
import { assertOwnUpload } from "./uploads.js";
import { config } from "../config.js";
import { pushInBackground } from "../lib/push.js";
import { publishUser } from "../lib/realtime.js";
/**
 * Private one-to-one messaging.
 *
 * Rules
 *  - Never with yourself, suspended accounts, or across a block (either direction).
 *  - The recipient's privacy setting decides who may START a conversation:
 *      EVERYONE · FOLLOWING (people the recipient follows) · NOBODY.
 *    Members who already work together (teacher–student, recitation review) are always allowed.
 *  - A conversation from someone the recipient does not follow lands in "message requests".
 *    Until it is accepted the sender may send at most PENDING_CAP messages.
 *    Replying, or pressing Accept, moves it to the inbox.
 *  - "Delete conversation" hides history for you only; new messages bring it back.
 */
export const messagesRouter = Router();
messagesRouter.use(requireAuth);
export const PENDING_CAP = 3;
const pairKey = (a, b) => [a, b].sort().join(":");
const sendLimiter = rateLimit({
    windowMs: 60_000,
    limit: config.isTest ? 10_000 : 40,
    keyGenerator: (req) => req.user?.id ?? "anon",
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: { code: "RATE_LIMITED", message: "You are sending messages too quickly. Please slow down." } },
});
/** Why `sender` may not start a conversation with `recipient` (null = allowed). */
async function startBlocker(sender, recipient) {
    if (recipient.id === sender.id)
        return "SELF";
    if (recipient.isBanned)
        return "UNAVAILABLE";
    if (await isBlockedBetween(sender.id, recipient.id))
        return "BLOCKED";
    if (recipient.messagePrivacy === "EVERYONE")
        return null;
    if (await hasTrustedRelation(sender.id, recipient.id))
        return null;
    if (recipient.messagePrivacy === "FOLLOWING" && (await follows(recipient.id, sender.id)))
        return null;
    return recipient.messagePrivacy === "NOBODY" ? "PRIVACY_NOBODY" : "PRIVACY_FOLLOWING";
}
const BLOCKER_MESSAGE = {
    SELF: "You cannot message yourself",
    UNAVAILABLE: "This account is not available",
    BLOCKED: "You cannot message this member",
    PRIVACY_NOBODY: "This member does not accept new messages",
    PRIVACY_FOLLOWING: "This member only accepts messages from people they follow",
};
async function loadParticipation(conversationId, userId) {
    const conv = await prisma.conversation.findUnique({
        where: { id: conversationId },
        include: { participants: { include: { user: true } } },
    });
    const mine = conv?.participants.find((p) => p.userId === userId);
    if (!conv || !mine)
        throw notFound("Conversation");
    const other = conv.participants.find((p) => p.userId !== userId);
    return { conv, mine, other };
}
const visibleAfter = (p) => (p.clearedAt ? { createdAt: { gt: p.clearedAt } } : {});
function serializeMessage(m) {
    return m.deletedAt
        ? { id: m.id, senderId: m.senderId, body: null, mediaUrl: null, mediaKind: null, deleted: true, createdAt: m.createdAt }
        : { ...m, deletedAt: undefined, deleted: false };
}
/** Can `me` send in this conversation right now? Returns a reason code when not. */
async function sendState(meUser, mine, other, conversationId) {
    if (other.user.isBanned)
        return { canSend: false, reason: "UNAVAILABLE" };
    if (await isBlockedBetween(meUser.id, other.userId))
        return { canSend: false, reason: "BLOCKED" };
    if (!other.accepted) {
        // Pending request from me: privacy still applies, and a small cap prevents spam.
        const blocker = await startBlocker(meUser, other.user);
        if (blocker)
            return { canSend: false, reason: blocker };
        const sent = await prisma.message.count({ where: { conversationId, senderId: meUser.id, deletedAt: null } });
        if (sent >= PENDING_CAP)
            return { canSend: false, reason: "AWAITING_ACCEPTANCE" };
    }
    void mine; // reserved for future per-participant rules (e.g. muting)
    return { canSend: true, reason: null };
}
// ── Start / open a conversation ──
messagesRouter.post("/", async (req, res) => {
    const { userId } = z.object({ userId: z.string().min(1) }).parse(req.body);
    const sender = me(req);
    const recipient = await prisma.user.findUnique({ where: { id: userId } });
    if (!recipient)
        throw notFound("User");
    const key = pairKey(sender.id, recipient.id);
    const existing = await prisma.conversation.findUnique({ where: { pairKey: key }, include: { participants: true } });
    if (existing) {
        // Re-opening an existing conversation still respects blocks and suspensions.
        if (recipient.isBanned)
            throw forbidden(BLOCKER_MESSAGE.UNAVAILABLE);
        if (await isBlockedBetween(sender.id, recipient.id))
            throw forbidden(BLOCKER_MESSAGE.BLOCKED);
        res.json({ id: existing.id });
        return;
    }
    const blocker = await startBlocker(sender, recipient);
    if (blocker)
        throw new HttpError(blocker === "SELF" ? 400 : 403, BLOCKER_MESSAGE[blocker], blocker);
    const autoAccept = (await follows(recipient.id, sender.id)) || (await hasTrustedRelation(sender.id, recipient.id));
    try {
        const conv = await prisma.conversation.create({
            data: {
                pairKey: key,
                participants: { create: [{ userId: sender.id, accepted: true }, { userId: recipient.id, accepted: autoAccept }] },
            },
        });
        res.status(201).json({ id: conv.id });
    }
    catch (e) {
        // Two simultaneous "start" requests: return the conversation created by the other one.
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
            const c = await prisma.conversation.findUniqueOrThrow({ where: { pairKey: key } });
            res.json({ id: c.id });
            return;
        }
        throw e;
    }
});
// ── Lists & counters ──
async function unreadByConversation(userId, ids) {
    if (!ids.length)
        return new Map();
    const rows = await prisma.$queryRaw `
    SELECT m."conversationId", count(*) AS n
    FROM "Message" m
    JOIN "ConversationParticipant" p ON p."conversationId" = m."conversationId" AND p."userId" = ${userId}
    WHERE m."conversationId" IN (${Prisma.join(ids)})
      AND m."senderId" <> ${userId}
      AND m."deletedAt" IS NULL
      AND m."createdAt" > GREATEST(COALESCE(p."lastReadAt", 'epoch'::timestamp), COALESCE(p."clearedAt", 'epoch'::timestamp))
    GROUP BY m."conversationId"`;
    return new Map(rows.map((r) => [r.conversationId, Number(r.n)]));
}
messagesRouter.get("/", async (req, res) => {
    const userId = me(req).id;
    const { folder, limit, cursor } = z
        .object({
        folder: z.enum(["inbox", "requests"]).default("inbox"),
        limit: z.coerce.number().int().min(1).max(50).default(30),
        cursor: z.coerce.number().int().min(0).default(0),
    })
        .parse(req.query);
    const blocked = await prisma.block.findMany({ where: { OR: [{ blockerId: userId }, { blockedId: userId }] } });
    const hiddenUsers = blocked.map((b) => (b.blockerId === userId ? b.blockedId : b.blockerId));
    const rows = await prisma.conversationParticipant.findMany({
        where: {
            userId,
            accepted: folder === "inbox",
            conversation: {
                lastMessageAt: { not: null },
                participants: { some: { userId: { not: userId, notIn: hiddenUsers }, user: { isBanned: false } } },
            },
        },
        include: {
            conversation: {
                include: {
                    participants: { where: { userId: { not: userId } }, include: { user: { select: { ...userSummarySelect, lastSeenAt: true } } } },
                },
            },
        },
        orderBy: { conversation: { lastMessageAt: "desc" } },
        skip: cursor,
        take: limit + 1,
    });
    // Drop conversations that are fully cleared (no message after "delete conversation").
    const visible = rows.filter((r) => !r.clearedAt || (r.conversation.lastMessageAt && r.conversation.lastMessageAt > r.clearedAt));
    const page = visible.slice(0, limit);
    const unread = await unreadByConversation(userId, page.map((r) => r.conversationId));
    const lastMessages = await Promise.all(page.map((r) => prisma.message.findFirst({ where: { conversationId: r.conversationId, ...visibleAfter(r) }, orderBy: { createdAt: "desc" } })));
    res.json({
        data: page.map((r, i) => ({
            id: r.conversationId,
            other: r.conversation.participants[0]?.user,
            lastMessage: lastMessages[i] ? serializeMessage(lastMessages[i]) : null,
            lastMessageAt: r.conversation.lastMessageAt,
            unread: unread.get(r.conversationId) ?? 0,
        })),
        nextCursor: rows.length > limit ? String(cursor + limit) : null,
    });
});
messagesRouter.get("/unread-count", async (req, res) => {
    const userId = me(req).id;
    const rows = await prisma.$queryRaw `
    SELECT p.accepted, count(DISTINCT m."conversationId") AS n
    FROM "ConversationParticipant" p
    JOIN "Message" m ON m."conversationId" = p."conversationId"
    JOIN "User" s ON s.id = m."senderId"
    WHERE p."userId" = ${userId}
      AND m."senderId" <> ${userId}
      AND m."deletedAt" IS NULL
      AND s."isBanned" = false
      AND m."createdAt" > GREATEST(COALESCE(p."lastReadAt", 'epoch'::timestamp), COALESCE(p."clearedAt", 'epoch'::timestamp))
      AND NOT EXISTS (
        SELECT 1 FROM "Block" b
        WHERE (b."blockerId" = ${userId} AND b."blockedId" = m."senderId") OR (b."blockerId" = m."senderId" AND b."blockedId" = ${userId})
      )
    GROUP BY p.accepted`;
    const get = (a) => Number(rows.find((r) => r.accepted === a)?.n ?? 0);
    res.json({ inbox: get(true), requests: get(false) });
});
// ── One conversation ──
messagesRouter.get("/:id", async (req, res) => {
    const meUser = me(req);
    const { conv, mine, other } = await loadParticipation(String(req.params.id), meUser.id);
    const state = await sendState(meUser, mine, other, conv.id);
    const { passwordHash: _p, ...ou } = other.user;
    res.json({
        conversation: {
            id: conv.id,
            other: {
                id: ou.id, username: ou.username, displayName: ou.displayName, avatarUrl: ou.avatarUrl, accountType: ou.accountType,
                isTeacher: ou.isTeacher, isVerified: ou.isVerified, country: ou.country, lastSeenAt: ou.isBanned ? null : ou.lastSeenAt,
            },
            accepted: mine.accepted,
            otherAccepted: other.accepted,
            // Read receipts: the other member's last read time.
            otherLastReadAt: other.lastReadAt,
            ...state,
        },
    });
});
messagesRouter.get("/:id/messages", async (req, res) => {
    const userId = me(req).id;
    const { mine } = await loadParticipation(String(req.params.id), userId);
    const q = z
        .object({ before: z.string().optional(), after: z.coerce.date().optional(), limit: z.coerce.number().int().min(1).max(100).default(40) })
        .parse(req.query);
    // Never show messages from before "delete conversation"; `after` is used for polling new ones.
    const floor = [mine.clearedAt, q.after].filter(Boolean).sort((a, b) => b.getTime() - a.getTime())[0];
    const where = { conversationId: mine.conversationId, ...(floor ? { createdAt: { gt: floor } } : {}) };
    const rows = await prisma.message.findMany({
        where,
        orderBy: [{ createdAt: q.after ? "asc" : "desc" }, { id: q.after ? "asc" : "desc" }],
        take: q.limit + 1,
        ...(q.before && !q.after ? { cursor: { id: q.before }, skip: 1 } : {}),
    });
    const hasMore = rows.length > q.limit;
    const data = rows.slice(0, q.limit).map(serializeMessage);
    res.json({ data, nextCursor: hasMore && !q.after ? data[data.length - 1].id : null });
});
const messageSchema = z
    .object({
    body: z.string().trim().max(4000).optional(),
    mediaUrl: z.string().max(500).optional(),
    mediaKind: z.enum(["AUDIO", "IMAGE", "VIDEO"]).optional(),
})
    .refine((m) => (m.body && m.body.length) || m.mediaUrl, { message: "A message needs text or an attachment" })
    .refine((m) => !m.mediaUrl || m.mediaKind, { message: "mediaKind is required with mediaUrl" });
messagesRouter.post("/:id/messages", sendLimiter, async (req, res) => {
    const meUser = me(req);
    const { conv, mine, other } = await loadParticipation(String(req.params.id), meUser.id);
    const input = messageSchema.parse(req.body);
    const state = await sendState(meUser, mine, other, conv.id);
    if (!state.canSend) {
        const msg = state.reason === "AWAITING_ACCEPTANCE"
            ? `You can send up to ${PENDING_CAP} messages until ${other.user.displayName} accepts your request`
            : BLOCKER_MESSAGE[state.reason] ?? "You cannot send messages in this conversation";
        throw new HttpError(403, msg, state.reason ?? "FORBIDDEN");
    }
    if (input.mediaUrl)
        await assertOwnUpload(meUser.id, input.mediaUrl, [input.mediaKind]);
    const now = new Date();
    const [message] = await prisma.$transaction([
        prisma.message.create({
            data: { conversationId: conv.id, senderId: meUser.id, body: input.body || null, mediaUrl: input.mediaUrl, mediaKind: input.mediaKind },
        }),
        prisma.conversation.update({ where: { id: conv.id }, data: { lastMessageAt: now } }),
        // Replying to a request accepts it; sending marks the conversation read for me.
        prisma.conversationParticipant.update({
            where: { conversationId_userId: { conversationId: conv.id, userId: meUser.id } },
            data: { lastReadAt: now, accepted: true },
        }),
    ]);
    publishUser(other.userId, { type: "message", conversationId: conv.id });
    publishUser(meUser.id, { type: "message", conversationId: conv.id });
    const prefs = await prisma.notificationPreference.findUnique({ where: { userId: other.userId } });
    if (prefs?.push !== false && prefs?.messages !== false) {
        const MEDIA = { ar: { IMAGE: "📷 صورة", VIDEO: "🎬 فيديو", AUDIO: "🎙️ تسجيل صوتي" }, en: { IMAGE: "📷 Photo", VIDEO: "🎬 Video", AUDIO: "🎙️ Voice recording" } };
        const request = { ar: "طلب مراسلة جديد", en: "New message request" };
        pushInBackground([other.userId], (lang) => {
            const preview = input.body ? input.body.slice(0, 140) : MEDIA[lang][input.mediaKind] ?? "📎";
            return {
                title: meUser.displayName,
                body: other.accepted ? preview : `${request[lang]}: ${preview}`,
                link: `/messages/${conv.id}`,
                tag: `conv-${conv.id}`,
                data: { type: "MESSAGE", conversationId: conv.id },
            };
        });
    }
    res.status(201).json({ message: serializeMessage(message) });
});
messagesRouter.post("/:id/read", async (req, res) => {
    const userId = me(req).id;
    const { mine } = await loadParticipation(String(req.params.id), userId);
    await prisma.conversationParticipant.update({
        where: { conversationId_userId: { conversationId: mine.conversationId, userId } },
        data: { lastReadAt: new Date() },
    });
    // Read receipts update live on the other side.
    const otherP = await prisma.conversationParticipant.findFirst({ where: { conversationId: mine.conversationId, userId: { not: userId } } });
    if (otherP)
        publishUser(otherP.userId, { type: "read", conversationId: mine.conversationId });
    res.json({ ok: true });
});
messagesRouter.post("/:id/accept", async (req, res) => {
    const userId = me(req).id;
    const { mine } = await loadParticipation(String(req.params.id), userId);
    await prisma.conversationParticipant.update({
        where: { conversationId_userId: { conversationId: mine.conversationId, userId } },
        data: { accepted: true, lastReadAt: new Date() },
    });
    res.json({ accepted: true });
});
/** Delete the conversation for me only (history hidden; a new message brings it back). */
messagesRouter.delete("/:id", async (req, res) => {
    const userId = me(req).id;
    const { mine } = await loadParticipation(String(req.params.id), userId);
    await prisma.conversationParticipant.update({
        where: { conversationId_userId: { conversationId: mine.conversationId, userId } },
        data: { clearedAt: new Date(), lastReadAt: new Date() },
    });
    res.status(204).end();
});
/** Unsend one of my messages (shown as "message deleted" to both sides). */
messagesRouter.delete("/messages/:messageId", async (req, res) => {
    const msg = await prisma.message.findUnique({ where: { id: String(req.params.messageId) } });
    if (!msg)
        throw notFound("Message");
    if (msg.senderId !== me(req).id)
        throw forbidden("You can only delete your own messages");
    if (!msg.deletedAt)
        await prisma.message.update({ where: { id: msg.id }, data: { deletedAt: new Date(), body: null } });
    const parts = await prisma.conversationParticipant.findMany({ where: { conversationId: msg.conversationId } });
    for (const p of parts)
        publishUser(p.userId, { type: "message", conversationId: msg.conversationId });
    res.status(204).end();
});
/** Whether the viewer may start a conversation with a member (used on profiles). */
export async function canMessage(viewer, target) {
    if (!viewer)
        return { canMessage: false, reason: "LOGIN" };
    const existing = await prisma.conversation.findUnique({ where: { pairKey: pairKey(viewer.id, target.id) } });
    if (existing) {
        if (target.isBanned || (await isBlockedBetween(viewer.id, target.id)))
            return { canMessage: false, reason: "BLOCKED" };
        return { canMessage: true, reason: null };
    }
    const blocker = await startBlocker(viewer, target);
    return { canMessage: !blocker, reason: blocker };
}
//# sourceMappingURL=messages.js.map
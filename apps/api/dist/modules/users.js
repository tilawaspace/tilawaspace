import { revokeAppleToken } from "../lib/apple.js";
import { Router } from "express";
import { verifyGoogleIdToken } from "../lib/google.js";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { badRequest, forbidden, notFound } from "../lib/errors.js";
import { publicUser, userSummarySelect } from "../lib/serialize.js";
import { me, optionalAuth, requireAuth } from "../middleware/auth.js";
import { notify } from "../lib/notify.js";
import { blockedIds, isBlockedBetween } from "../lib/blocks.js";
import { page, pageParams } from "../lib/http.js";
import { computeReputation } from "./reputation.js";
import { normalizeCountry } from "./geo.js";
import { assertOwnUpload } from "./uploads.js";
import { canMessage } from "./messages.js";
import { visiblePostsWhere } from "./posts.js";
import fs from "node:fs/promises";
import path from "node:path";
import { verifyPassword } from "../lib/auth.js";
import { audit } from "../lib/audit.js";
import { config } from "../config.js";
export const usersRouter = Router();
const profileSchema = z.object({
    displayName: z.string().min(1).max(80),
    bio: z.string().max(1000).nullable(),
    avatarUrl: z.string().max(500).nullable(),
    coverUrl: z.string().max(500).nullable(),
    country: z.string().max(80).nullable(),
    city: z.string().max(80).nullable(),
    gender: z.enum(["MALE", "FEMALE"]).nullable(),
    languages: z.array(z.string().max(40)).max(20),
    interests: z.array(z.string().max(40)).max(30),
    locale: z.enum(["ar", "en"]),
    isPrivate: z.boolean(),
    contactEmail: z.string().max(200).nullable(),
    contactPhone: z.string().max(50).nullable(),
    showContact: z.boolean(),
    messagePrivacy: z.enum(["EVERYONE", "FOLLOWING", "NOBODY"]),
}).partial();
usersRouter.patch("/me", requireAuth, async (req, res) => {
    const data = profileSchema.parse(req.body);
    if (data.country !== undefined)
        data.country = normalizeCountry(data.country) ?? null;
    // Profile images must be the user's own uploaded images (unchanged values are allowed).
    for (const k of ["avatarUrl", "coverUrl"]) {
        const v = data[k];
        if (v && v !== me(req)[k])
            await assertOwnUpload(me(req).id, v, ["IMAGE"]);
    }
    const user = await prisma.user.update({ where: { id: me(req).id }, data });
    res.json({ user: publicUser(user, user.id) });
});
/**
 * Delete my account for good: profile, posts, comments, messages, uploads and everything linked
 * to it. Confirmed with the password, or (for Google-only accounts) by typing the username.
 */
usersRouter.delete("/me", requireAuth, async (req, res) => {
    const { password, confirm, googleIdToken } = z
        .object({ password: z.string().optional(), confirm: z.string().optional(), googleIdToken: z.string().max(4096).optional() })
        .parse(req.body ?? {});
    const user = await prisma.user.findUniqueOrThrow({ where: { id: me(req).id } });
    // A Google-linked account can also confirm by signing in with that Google account (no old password needed).
    const byGoogle = !!googleIdToken && !!user.googleUid && (await verifyGoogleIdToken(googleIdToken)).uid === user.googleUid;
    if (byGoogle) { /* confirmed */ }
    else if (user.passwordSet) {
        if (!password || !(await verifyPassword(password, user.passwordHash)))
            throw badRequest("Wrong password");
    }
    else if ((confirm ?? "").trim().toLowerCase() !== user.username) {
        throw badRequest("Type your username to confirm");
    }
    if (user.role === "ADMIN" && (await prisma.user.count({ where: { role: "ADMIN", isBanned: false } })) <= 1) {
        throw badRequest("You are the only admin. Make another member an admin before deleting this account.");
    }
    const uploads = await prisma.upload.findMany({ where: { userId: user.id }, select: { url: true } });
    await prisma.user.delete({ where: { id: user.id } });
    // Apple requires revoking the member's Sign in with Apple tokens when the account is deleted (best effort).
    if (user.appleRefreshToken)
        await revokeAppleToken(user.appleRefreshToken).catch(() => false);
    await audit(null, "ACCOUNT_DELETED", "USER", user.id, `@${user.username}`);
    // Remove the member's files from disk (best effort).
    await Promise.all(uploads.map((u) => fs.rm(path.join(config.uploadDir, path.basename(u.url)), { force: true }).catch(() => { })));
    res.status(204).end();
});
usersRouter.put("/me/notification-preferences", requireAuth, async (req, res) => {
    const data = z
        .object({ social: z.boolean(), reviews: z.boolean(), teaching: z.boolean(), email: z.boolean(), push: z.boolean(), messages: z.boolean(), announcements: z.boolean() })
        .partial()
        .parse(req.body);
    const prefs = await prisma.notificationPreference.upsert({
        where: { userId: me(req).id },
        create: { userId: me(req).id, ...data },
        update: data,
    });
    res.json({ preferences: prefs });
});
usersRouter.get("/:username", optionalAuth, async (req, res) => {
    const user = await prisma.user.findUnique({
        where: { username: String(req.params.username).toLowerCase() },
        include: {
            teacherProfile: true,
            institutionProfile: true,
            _count: {
                select: {
                    followers: { where: { follower: { isBanned: false } } },
                    following: { where: { following: { isBanned: false } } },
                    posts: { where: { isHidden: false } },
                },
            },
        },
    });
    if (!user || user.isBanned)
        throw notFound("User");
    const viewerId = req.user?.id;
    if (viewerId && (await isBlockedBetween(viewerId, user.id)))
        throw notFound("User");
    const [isFollowing, reputation, messaging, visiblePosts] = await Promise.all([
        viewerId
            ? prisma.follow.findUnique({ where: { followerId_followingId: { followerId: viewerId, followingId: user.id } } })
            : null,
        computeReputation(user.id),
        canMessage(req.user, user),
        // The count matches the list this viewer actually sees (private accounts, followers-only posts).
        visiblePostsWhere(viewerId).then((where) => prisma.post.count({ where: { AND: [where, { authorId: user.id }] } })),
    ]);
    // A private account's posts are only for its followers: say so instead of an empty list.
    const postsLocked = user.isPrivate && viewerId !== user.id && !isFollowing;
    const { teacherProfile, institutionProfile, _count, ...u } = user;
    res.json({
        user: {
            ...publicUser(u, viewerId),
            teacherProfile,
            institutionProfile,
            stats: { followers: _count.followers, following: _count.following, posts: visiblePosts },
            postsLocked,
            isFollowing: !!isFollowing,
            reputation,
            canMessage: messaging.canMessage,
            messageBlockedReason: messaging.reason,
        },
    });
});
usersRouter.post("/:id/follow", requireAuth, async (req, res) => {
    const target = String(req.params.id);
    const viewer = me(req);
    if (target === viewer.id)
        throw badRequest("You cannot follow yourself");
    const exists = await prisma.user.findUnique({ where: { id: target } });
    if (!exists || exists.isBanned)
        throw notFound("User");
    if (await isBlockedBetween(viewer.id, target))
        throw badRequest("Cannot follow this user");
    const already = await prisma.follow.findUnique({ where: { followerId_followingId: { followerId: viewer.id, followingId: target } } });
    if (!already) {
        await prisma.follow.create({ data: { followerId: viewer.id, followingId: target } });
        await notify({ userId: target, actorId: viewer.id, type: "FOLLOW", entityId: viewer.id });
    }
    res.json({ following: true });
});
usersRouter.delete("/:id/follow", requireAuth, async (req, res) => {
    await prisma.follow.deleteMany({ where: { followerId: me(req).id, followingId: String(req.params.id) } });
    res.json({ following: false });
});
usersRouter.post("/:id/block", requireAuth, async (req, res) => {
    const target = String(req.params.id);
    const viewer = me(req);
    if (target === viewer.id)
        throw badRequest("You cannot block yourself");
    await prisma.$transaction([
        prisma.block.upsert({
            where: { blockerId_blockedId: { blockerId: viewer.id, blockedId: target } },
            create: { blockerId: viewer.id, blockedId: target },
            update: {},
        }),
        prisma.follow.deleteMany({
            where: { OR: [{ followerId: viewer.id, followingId: target }, { followerId: target, followingId: viewer.id }] },
        }),
    ]);
    res.json({ blocked: true });
});
usersRouter.delete("/:id/block", requireAuth, async (req, res) => {
    await prisma.block.deleteMany({ where: { blockerId: me(req).id, blockedId: String(req.params.id) } });
    res.json({ blocked: false });
});
async function followList(req, kind) {
    const { limit, cursor } = pageParams(req);
    const user = await prisma.user.findUnique({ where: { username: String(req.params.username).toLowerCase() } });
    if (!user || user.isBanned)
        throw notFound("User");
    const rows = await prisma.follow.findMany({
        where: kind === "followers" ? { followingId: user.id, follower: { isBanned: false } } : { followerId: user.id, following: { isBanned: false } },
        include: { follower: { select: userSummarySelect }, following: { select: userSummarySelect } },
        orderBy: { createdAt: "desc" },
        take: limit + 1,
        skip: cursor ? Number(cursor) : 0,
    });
    const offset = cursor ? Number(cursor) : 0;
    const hasMore = rows.length > limit;
    const data = rows.slice(0, limit).map((r) => (kind === "followers" ? r.follower : r.following));
    return { data, nextCursor: hasMore ? String(offset + limit) : null };
}
// Who follows whom is private: each member sees only their own lists (others see just the counts).
usersRouter.get("/:username/followers", requireAuth, async (req, res) => { await ownLists(req); res.json(await followList(req, "followers")); });
usersRouter.get("/:username/following", requireAuth, async (req, res) => { await ownLists(req); res.json(await followList(req, "following")); });
async function ownLists(req) {
    if (String(req.params.username).toLowerCase() !== me(req).username.toLowerCase())
        throw forbidden("You can only see your own followers and following");
}
/** Remove someone who follows me (they are not told). */
usersRouter.delete("/me/followers/:id", requireAuth, async (req, res) => {
    await prisma.follow.deleteMany({ where: { followerId: String(req.params.id), followingId: me(req).id } });
    res.json({ removed: true });
});
/** Suggested people to follow: active teachers and reciters the viewer doesn't follow yet. */
usersRouter.get("/", optionalAuth, async (req, res) => {
    const { limit } = pageParams(req, 30);
    const viewerId = req.user?.id;
    const exclude = [...(await blockedIds(viewerId)), ...(viewerId ? [viewerId] : [])];
    if (viewerId) {
        const f = await prisma.follow.findMany({ where: { followerId: viewerId }, select: { followingId: true } });
        exclude.push(...f.map((x) => x.followingId));
    }
    const users = await prisma.user.findMany({
        where: { id: { notIn: exclude }, isBanned: false },
        select: { ...userSummarySelect, _count: { select: { followers: true } } },
        orderBy: [{ isVerified: "desc" }, { followers: { _count: "desc" } }],
        take: limit + 1,
    });
    res.json(page(users, limit));
});
//# sourceMappingURL=users.js.map
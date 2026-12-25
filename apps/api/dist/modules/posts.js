import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { badRequest, forbidden, notFound } from "../lib/errors.js";
import { userSummarySelect } from "../lib/serialize.js";
import { me, optionalAuth, requireAuth } from "../middleware/auth.js";
import { notify } from "../lib/notify.js";
import { blockedIds, isBlockedBetween } from "../lib/blocks.js";
import { page, pageParams } from "../lib/http.js";
import { validateReference } from "../data/surahs.js";
import { assertOwnUpload } from "./uploads.js";
import { audit } from "../lib/audit.js";
import { RANK_WINDOW, countryCodeForTimeZone, rankPosts } from "../lib/feed-rank.js";
import { normalizeCountry } from "./geo.js";
import { publishNewPost, publishPost } from "../lib/realtime.js";
import { competitionInclude, serializeCompetition } from "./competitions.js";
export const postsRouter = Router();
const POST_TYPES = ["TEXT", "RECITATION", "AUDIO", "VIDEO", "IMAGE", "ACHIEVEMENT", "ANNOUNCEMENT", "TEACHING_AD"];
/** Types the feed can be filtered by (competitions are created through /competitions). */
const FEED_TYPES = [...POST_TYPES, "COMPETITION"];
const postSchema = z
    .object({
    type: z.enum(POST_TYPES).default("TEXT"),
    content: z.string().max(5000).default(""),
    mediaUrl: z.string().max(500).nullish(),
    mediaKind: z.enum(["AUDIO", "VIDEO", "IMAGE"]).nullish(),
    /** Several photos (2–10). The first also becomes mediaUrl. */
    images: z.array(z.string().max(500)).max(10).optional(),
    surahNumber: z.number().int().nullish(),
    ayahFrom: z.number().int().nullish(),
    ayahTo: z.number().int().nullish(),
    language: z.string().max(10).nullish(),
    visibility: z.enum(["PUBLIC", "FOLLOWERS", "PRIVATE"]).default("PUBLIC"),
    evaluationEnabled: z.boolean().optional(),
})
    .superRefine((p, ctx) => {
    const refErr = validateReference(p.surahNumber, p.ayahFrom, p.ayahTo);
    if (refErr)
        ctx.addIssue({ code: "custom", message: refErr, path: ["surahNumber"] });
    if (p.mediaUrl && !p.mediaKind)
        ctx.addIssue({ code: "custom", message: "mediaKind is required with mediaUrl", path: ["mediaKind"] });
    if (!p.content.trim() && !p.mediaUrl && !p.images?.length)
        ctx.addIssue({ code: "custom", message: "A post needs text or media", path: ["content"] });
    if (p.type === "RECITATION") {
        if (!p.mediaUrl || (p.mediaKind !== "AUDIO" && p.mediaKind !== "VIDEO"))
            ctx.addIssue({ code: "custom", message: "A recitation needs an audio or video file", path: ["mediaUrl"] });
        if (p.surahNumber == null)
            ctx.addIssue({ code: "custom", message: "Select the surah you recited", path: ["surahNumber"] });
    }
});
/** Where-clause restricting posts to those the viewer may see. */
export async function visiblePostsWhere(viewerId) {
    const blocked = await blockedIds(viewerId);
    const base = { isHidden: false, author: { isBanned: false }, authorId: { notIn: blocked } };
    if (!viewerId)
        return { ...base, visibility: "PUBLIC", author: { isBanned: false, isPrivate: false } };
    return {
        ...base,
        OR: [
            { authorId: viewerId },
            { visibility: "PUBLIC", author: { isPrivate: false } },
            {
                visibility: { in: ["PUBLIC", "FOLLOWERS"] },
                author: { followers: { some: { followerId: viewerId } } },
            },
        ],
    };
}
export const postInclude = (viewerId) => ({
    author: { select: userSummarySelect },
    likes: viewerId ? { where: { userId: viewerId }, select: { userId: true } } : false,
    bookmarks: viewerId ? { where: { userId: viewerId }, select: { userId: true } } : false,
    _count: { select: { evaluations: true } },
    competition: { include: competitionInclude(viewerId) },
});
export function serializePost(p) {
    const { likes, bookmarks, _count, competition, ...rest } = p;
    return {
        ...rest,
        competition: competition ? serializeCompetition(competition) : null,
        evaluationCount: _count.evaluations,
        likedByMe: Array.isArray(likes) && likes.length > 0,
        bookmarkedByMe: Array.isArray(bookmarks) && bookmarks.length > 0,
    };
}
async function loadVisiblePost(id, viewerId) {
    const post = await prisma.post.findFirst({ where: { AND: [{ id }, await visiblePostsWhere(viewerId)] } });
    if (!post)
        throw notFound("Post");
    return post;
}
const feedQuery = z.object({
    scope: z.enum(["all", "following"]).default("all"),
    sort: z.enum(["recent", "popular", "smart"]).default("recent"),
    tz: z.string().max(64).optional(), // guests: browser time zone, to guess their country
    type: z.enum(FEED_TYPES).optional(),
    surah: z.coerce.number().int().min(1).max(114).optional(),
    country: z.string().optional(),
    language: z.string().optional(),
    author: z.string().optional(), // username
    teachersOnly: z.enum(["true", "false"]).optional(),
    q: z.string().max(100).optional(),
});
postsRouter.get("/", optionalAuth, async (req, res) => {
    const { limit, cursor } = pageParams(req);
    const f = feedQuery.parse(req.query);
    const viewerId = req.user?.id;
    const and = [await visiblePostsWhere(viewerId)];
    if (f.scope === "following" && viewerId) {
        and.push({ OR: [{ authorId: viewerId }, { author: { followers: { some: { followerId: viewerId } } } }] });
    }
    if (f.type)
        and.push({ type: f.type });
    if (f.surah)
        and.push({ surahNumber: f.surah });
    if (f.language)
        and.push({ language: f.language });
    if (f.country)
        and.push({ author: { country: { equals: f.country, mode: "insensitive" } } });
    if (f.author)
        and.push({ author: { username: f.author.toLowerCase() } });
    if (f.teachersOnly === "true")
        and.push({ author: { OR: [{ isTeacher: true }, { accountType: "INSTITUTION" }] } });
    if (f.q)
        and.push({ content: { contains: f.q, mode: "insensitive" } });
    // Home "all" feed: ranked "for you" order (posts from the viewer's country first, see feed-rank.ts).
    const filtered = f.type || f.surah || f.language || f.country || f.author || f.teachersOnly || f.q;
    if (f.sort === "smart" && f.scope === "all" && !filtered && !(cursor && !cursor.startsWith("r:"))) {
        const offset = cursor ? Math.max(0, Number(cursor.slice(2)) || 0) : 0;
        const candidates = await prisma.post.findMany({
            where: { AND: and },
            select: {
                id: true, authorId: true, createdAt: true, likeCount: true, commentCount: true, language: true,
                _count: { select: { evaluations: true } },
                author: { select: { country: true, isTeacher: true, isVerified: true, accountType: true } },
            },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: RANK_WINDOW,
        });
        const viewer = viewerId
            ? await prisma.user.findUnique({ where: { id: viewerId }, select: { country: true, locale: true, following: { select: { followingId: true } } } })
            : null;
        const ranked = rankPosts(candidates.map((c) => ({ ...c, evaluations: c._count.evaluations })), {
            id: viewerId,
            country: viewer?.country ?? normalizeCountry(countryCodeForTimeZone(f.tz)) ?? null,
            locale: viewer?.locale ?? null,
            following: new Set(viewer?.following.map((x) => x.followingId) ?? []),
        });
        const ids = ranked.slice(offset, offset + limit).map((p) => p.id);
        const rows = await prisma.post.findMany({ where: { id: { in: ids } }, include: postInclude(viewerId) });
        const byId = new Map(rows.map((r) => [r.id, r]));
        const data = ids.map((id) => byId.get(id)).filter((x) => !!x).map(serializePost);
        // After the ranked window, continue in time order from the oldest ranked post.
        const nextCursor = offset + limit < ranked.length ? `r:${offset + limit}`
            : candidates.length === RANK_WINDOW ? candidates[candidates.length - 1].id : null;
        res.json({ data, nextCursor });
        return;
    }
    const posts = await prisma.post.findMany({
        where: { AND: and },
        include: postInclude(viewerId),
        orderBy: f.sort === "popular" ? [{ likeCount: "desc" }, { createdAt: "desc" }] : [{ createdAt: "desc" }, { id: "desc" }],
        take: limit + 1,
        ...(cursor && !cursor.startsWith("r:") ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    res.json(page(posts.map(serializePost), limit));
});
/** Current counters for posts on screen (fallback for live updates when streaming is blocked). */
postsRouter.get("/counts", optionalAuth, async (req, res) => {
    const ids = String(req.query.ids ?? "").split(",").map((x) => x.trim()).filter(Boolean).slice(0, 100);
    if (!ids.length)
        return void res.json({ counts: [] });
    const rows = await prisma.post.findMany({
        where: { AND: [{ id: { in: ids } }, await visiblePostsWhere(req.user?.id)] },
        select: { id: true, likeCount: true, commentCount: true, _count: { select: { evaluations: true } } },
    });
    res.set("Cache-Control", "no-store");
    res.json({ counts: rows.map((r) => ({ id: r.id, likeCount: r.likeCount, commentCount: r.commentCount, evaluations: r._count.evaluations })) });
});
postsRouter.get("/saved", requireAuth, async (req, res) => {
    const { limit, cursor } = pageParams(req);
    const viewerId = me(req).id;
    const posts = await prisma.post.findMany({
        where: { AND: [await visiblePostsWhere(viewerId), { bookmarks: { some: { userId: viewerId } } }] },
        include: postInclude(viewerId),
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: limit + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    res.json(page(posts.map(serializePost), limit));
});
postsRouter.post("/", requireAuth, async (req, res) => {
    const input = postSchema.parse(req.body);
    if (input.images?.length) {
        const unique = [...new Set(input.images)];
        for (const url of unique)
            await assertOwnUpload(me(req).id, url, ["IMAGE"]);
        input.images = unique;
        input.mediaUrl = unique[0];
        input.mediaKind = "IMAGE";
    }
    if (input.mediaUrl) {
        const rec = await assertOwnUpload(me(req).id, input.mediaUrl, [input.mediaKind]);
        input.mediaKind = rec.kind;
    }
    const post = await prisma.post.create({
        data: {
            ...input,
            evaluationEnabled: input.evaluationEnabled ?? input.type === "RECITATION",
            authorId: me(req).id,
        },
        include: postInclude(me(req).id),
    });
    res.status(201).json({ post: serializePost(post) });
    if (post.visibility === "PUBLIC")
        publishNewPost(post.id, post.authorId);
});
postsRouter.get("/:id", optionalAuth, async (req, res) => {
    const viewerId = req.user?.id;
    await loadVisiblePost(String(req.params.id), viewerId);
    const post = await prisma.post.findUniqueOrThrow({ where: { id: String(req.params.id) }, include: postInclude(viewerId) });
    res.json({ post: serializePost(post) });
});
postsRouter.patch("/:id", requireAuth, async (req, res) => {
    const post = await prisma.post.findUnique({ where: { id: String(req.params.id) } });
    if (!post)
        throw notFound("Post");
    if (post.authorId !== me(req).id)
        throw forbidden();
    if (post.type === "COMPETITION" && req.body && "content" in req.body)
        throw badRequest("Edit the competition itself");
    const data = z
        .object({
        content: z.string().max(5000),
        visibility: z.enum(["PUBLIC", "FOLLOWERS", "PRIVATE"]),
        evaluationEnabled: z.boolean(),
    })
        .partial()
        .parse(req.body);
    const updated = await prisma.post.update({ where: { id: post.id }, data, include: postInclude(me(req).id) });
    res.json({ post: serializePost(updated) });
});
postsRouter.delete("/:id", requireAuth, async (req, res) => {
    const post = await prisma.post.findUnique({ where: { id: String(req.params.id) } });
    if (!post)
        throw notFound("Post");
    const user = me(req);
    if (post.authorId !== user.id && user.role === "USER")
        throw forbidden();
    if (post.type === "COMPETITION") {
        // Deleting the post removes the competition: tell everyone who asked to join or takes part.
        const c = await prisma.competition.findUnique({ where: { postId: post.id }, select: { id: true, title: true, status: true, participants: { where: { status: { in: ["APPROVED", "PENDING"] } }, select: { userId: true } } } });
        if (c && c.status === "OPEN") {
            for (const p of c.participants)
                await notify({ userId: p.userId, actorId: post.authorId, type: "COMPETITION_CANCELLED", entityId: null, data: { competitionId: c.id, title: c.title } }).catch(() => { });
        }
    }
    await prisma.post.delete({ where: { id: post.id } });
    if (post.authorId !== user.id)
        await audit(user.id, "POST_DELETED", "POST", post.id, post.content.slice(0, 200));
    res.status(204).end();
});
// ── Likes & bookmarks ──
postsRouter.post("/:id/like", requireAuth, async (req, res) => {
    const user = me(req);
    const post = await loadVisiblePost(String(req.params.id), user.id);
    const existing = await prisma.like.findUnique({ where: { userId_postId: { userId: user.id, postId: post.id } } });
    if (!existing) {
        await prisma.$transaction([
            prisma.like.create({ data: { userId: user.id, postId: post.id } }),
            prisma.post.update({ where: { id: post.id }, data: { likeCount: { increment: 1 } } }),
        ]);
        await notify({ userId: post.authorId, actorId: user.id, type: "LIKE", entityId: post.id });
    }
    const { likeCount } = await prisma.post.findUniqueOrThrow({ where: { id: post.id }, select: { likeCount: true } });
    res.json({ liked: true, likeCount });
    void publishPost(post.id);
});
postsRouter.delete("/:id/like", requireAuth, async (req, res) => {
    const user = me(req);
    const postId = String(req.params.id);
    const { count } = await prisma.like.deleteMany({ where: { userId: user.id, postId } });
    if (count)
        await prisma.post.update({ where: { id: postId }, data: { likeCount: { decrement: 1 } } });
    const post = await prisma.post.findUnique({ where: { id: postId }, select: { likeCount: true } });
    res.json({ liked: false, likeCount: post?.likeCount ?? 0 });
    if (count)
        void publishPost(postId);
});
postsRouter.post("/:id/bookmark", requireAuth, async (req, res) => {
    const user = me(req);
    const post = await loadVisiblePost(String(req.params.id), user.id);
    await prisma.bookmark.upsert({
        where: { userId_postId: { userId: user.id, postId: post.id } },
        create: { userId: user.id, postId: post.id },
        update: {},
    });
    res.json({ bookmarked: true });
});
postsRouter.delete("/:id/bookmark", requireAuth, async (req, res) => {
    await prisma.bookmark.deleteMany({ where: { userId: me(req).id, postId: String(req.params.id) } });
    res.json({ bookmarked: false });
});
// ── Comments ──
postsRouter.get("/:id/comments", optionalAuth, async (req, res) => {
    const { limit, cursor } = pageParams(req, 100);
    const post = await loadVisiblePost(String(req.params.id), req.user?.id);
    const blocked = await blockedIds(req.user?.id);
    const comments = await prisma.comment.findMany({
        where: { postId: post.id, isHidden: false, authorId: { notIn: blocked }, author: { isBanned: false } },
        include: { author: { select: userSummarySelect } },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        take: limit + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    res.json(page(comments, limit));
});
postsRouter.post("/:id/comments", requireAuth, async (req, res) => {
    const user = me(req);
    const post = await loadVisiblePost(String(req.params.id), user.id);
    const { content, parentId } = z
        .object({ content: z.string().trim().min(1).max(2000), parentId: z.string().optional() })
        .parse(req.body);
    let parent = null;
    if (parentId) {
        parent = await prisma.comment.findFirst({ where: { id: parentId, postId: post.id } });
        if (!parent)
            throw badRequest("Parent comment not found on this post");
    }
    const [comment] = await prisma.$transaction([
        prisma.comment.create({
            data: { postId: post.id, authorId: user.id, content, parentId: parent?.id },
            include: { author: { select: userSummarySelect } },
        }),
        prisma.post.update({ where: { id: post.id }, data: { commentCount: { increment: 1 } } }),
    ]);
    await notify({ userId: post.authorId, actorId: user.id, type: "COMMENT", entityId: post.id });
    if (parent && parent.authorId !== post.authorId) {
        await notify({ userId: parent.authorId, actorId: user.id, type: "REPLY", entityId: post.id });
    }
    res.status(201).json({ comment });
    void publishPost(post.id, { comments: true });
});
postsRouter.delete("/:postId/comments/:commentId", requireAuth, async (req, res) => {
    const user = me(req);
    const comment = await prisma.comment.findFirst({
        where: { id: String(req.params.commentId), postId: String(req.params.postId) },
        include: { post: true, _count: { select: { replies: true } } },
    });
    if (!comment)
        throw notFound("Comment");
    const canDelete = comment.authorId === user.id || comment.post.authorId === user.id || user.role !== "USER";
    if (!canDelete)
        throw forbidden();
    await prisma.$transaction([
        prisma.comment.delete({ where: { id: comment.id } }),
        prisma.post.update({
            where: { id: comment.postId },
            data: { commentCount: { decrement: 1 + comment._count.replies } },
        }),
    ]);
    res.status(204).end();
    void publishPost(comment.postId, { comments: true });
});
// ── Recitation evaluations ──
const score = z.number().int().min(1).max(5);
const evaluationSchema = z.object({
    pronunciation: score,
    tajweed: score,
    makharij: score,
    fluency: score,
    memorization: score,
    overall: score,
    comment: z.string().trim().max(2000).optional(),
});
const CRITERIA = ["pronunciation", "tajweed", "makharij", "fluency", "memorization", "overall"];
postsRouter.get("/:id/evaluations", optionalAuth, async (req, res) => {
    const post = await loadVisiblePost(String(req.params.id), req.user?.id);
    const evaluations = await prisma.recitationEvaluation.findMany({
        where: { postId: post.id, evaluator: { isBanned: false } },
        include: { evaluator: { select: userSummarySelect } },
        orderBy: [{ isTeacherReview: "desc" }, { createdAt: "desc" }],
    });
    const summarize = (rows) => {
        if (!rows.length)
            return null;
        const out = { count: rows.length };
        for (const c of CRITERIA)
            out[c] = Math.round((rows.reduce((s, r) => s + r[c], 0) / rows.length) * 10) / 10;
        return out;
    };
    res.json({
        evaluations,
        summary: {
            community: summarize(evaluations.filter((e) => !e.isTeacherReview)),
            teachers: summarize(evaluations.filter((e) => e.isTeacherReview)),
        },
    });
});
postsRouter.put("/:id/evaluations", requireAuth, async (req, res) => {
    const user = me(req);
    const post = await loadVisiblePost(String(req.params.id), user.id);
    if (!post.evaluationEnabled)
        throw badRequest("Evaluations are not enabled for this post");
    if (post.authorId === user.id)
        throw badRequest("You cannot evaluate your own recitation");
    if (await isBlockedBetween(user.id, post.authorId))
        throw forbidden();
    const input = evaluationSchema.parse(req.body);
    const teacher = user.isTeacher
        ? await prisma.teacherProfile.findUnique({ where: { userId: user.id }, select: { isVerified: true } })
        : null;
    const isTeacherReview = !!teacher?.isVerified || (user.isTeacher && user.isVerified);
    const evaluation = await prisma.recitationEvaluation.upsert({
        where: { postId_evaluatorId: { postId: post.id, evaluatorId: user.id } },
        create: { ...input, postId: post.id, evaluatorId: user.id, isTeacherReview },
        update: { ...input, isTeacherReview },
        include: { evaluator: { select: userSummarySelect } },
    });
    await notify({ userId: post.authorId, actorId: user.id, type: "EVALUATION", entityId: post.id, data: { overall: input.overall } });
    res.json({ evaluation });
    void publishPost(String(req.params.id));
});
postsRouter.delete("/:id/evaluations", requireAuth, async (req, res) => {
    await prisma.recitationEvaluation.deleteMany({ where: { postId: String(req.params.id), evaluatorId: me(req).id } });
    res.status(204).end();
    void publishPost(String(req.params.id));
});
//# sourceMappingURL=posts.js.map
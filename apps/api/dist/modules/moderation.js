import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { badRequest, forbidden, notFound } from "../lib/errors.js";
import { userSummarySelect } from "../lib/serialize.js";
import { me, requireAuth, requireRole } from "../middleware/auth.js";
import { page, pageParams } from "../lib/http.js";
import { audit } from "../lib/audit.js";
import { assertCanModerate, banUser, unbanUser } from "../lib/moderation.js";
import { notify } from "../lib/notify.js";
import { assertOwnUpload } from "./uploads.js";
import { normalizeCountry } from "./geo.js";
/** Reporting (any user), verification requests, and the admin/moderation dashboard. */
export const moderationRouter = Router();
const TARGETS = ["POST", "COMMENT", "USER", "REVIEW", "OPPORTUNITY", "MESSAGE"];
const REASONS = ["SPAM", "INAPPROPRIATE", "HARASSMENT", "MISINFORMATION", "FAKE_ACCOUNT", "CHILD_SAFETY", "FRAUD", "OTHER"];
moderationRouter.post("/reports", requireAuth, async (req, res) => {
    const input = z
        .object({ targetType: z.enum(TARGETS), targetId: z.string().min(1), reason: z.enum(REASONS), details: z.string().max(2000).optional() })
        .parse(req.body);
    if (input.targetType === "USER" && input.targetId === me(req).id)
        throw badRequest("You cannot report yourself");
    if (!(await targetExists(input.targetType, input.targetId)))
        throw notFound("Reported item");
    // Private messages can only be reported by someone who is part of that conversation.
    if (input.targetType === "MESSAGE") {
        const msg = await prisma.message.findUniqueOrThrow({ where: { id: input.targetId }, include: { conversation: { include: { participants: true } } } });
        if (!msg.conversation.participants.some((p) => p.userId === me(req).id) || msg.senderId === me(req).id)
            throw notFound("Reported item");
    }
    // One open report per person per item.
    const dup = await prisma.report.findFirst({ where: { reporterId: me(req).id, targetType: input.targetType, targetId: input.targetId, status: "OPEN" } });
    if (dup) {
        res.status(200).json({ report: { id: dup.id, status: dup.status } });
        return;
    }
    const report = await prisma.report.create({ data: { ...input, reporterId: me(req).id } });
    res.status(201).json({ report: { id: report.id, status: report.status } });
});
async function targetExists(type, id) {
    switch (type) {
        case "POST": return !!(await prisma.post.findUnique({ where: { id } }));
        case "COMMENT": return !!(await prisma.comment.findUnique({ where: { id } }));
        case "USER": return !!(await prisma.user.findUnique({ where: { id } }));
        case "REVIEW": return !!(await prisma.review.findUnique({ where: { id } }));
        case "OPPORTUNITY": return !!(await prisma.opportunity.findUnique({ where: { id } }));
        case "MESSAGE": return !!(await prisma.message.findUnique({ where: { id } }));
    }
}
async function setHidden(type, id, hidden) {
    switch (type) {
        case "POST": return (await prisma.post.updateMany({ where: { id }, data: { isHidden: hidden } })).count;
        case "COMMENT": return (await prisma.comment.updateMany({ where: { id }, data: { isHidden: hidden } })).count;
        case "REVIEW": return (await prisma.review.updateMany({ where: { id }, data: { isHidden: hidden } })).count;
        case "OPPORTUNITY": return (await prisma.opportunity.updateMany({ where: { id }, data: { isHidden: hidden } })).count;
        // Hidden messages are removed for both participants (cannot be restored).
        case "MESSAGE": return (await prisma.message.updateMany({ where: { id }, data: hidden ? { deletedAt: new Date(), body: null } : {} })).count;
    }
}
// ── Verification requests (user side) ──
const KINDS = ["INDIVIDUAL", "TEACHER", "INSTITUTION"];
moderationRouter.get("/verification-requests/me", requireAuth, async (req, res) => {
    const requests = await prisma.verificationRequest.findMany({ where: { userId: me(req).id }, orderBy: { createdAt: "desc" }, take: 10 });
    res.json({ requests });
});
moderationRouter.post("/verification-requests", requireAuth, async (req, res) => {
    const user = me(req);
    const input = z
        .object({
        kind: z.enum(KINDS),
        details: z.string().trim().min(20, "Please describe yourself in at least 20 characters").max(3000),
        links: z.string().trim().max(1000).optional(),
        documentUrl: z.string().max(500).optional(),
    })
        .parse(req.body);
    if (input.documentUrl)
        await assertOwnUpload(user.id, input.documentUrl, ["IMAGE"]);
    if (input.kind === "TEACHER" && !user.isTeacher)
        throw badRequest("Create your teacher profile first");
    if (input.kind === "INSTITUTION" && user.accountType !== "INSTITUTION")
        throw badRequest("Only institution accounts can request institution verification");
    if (input.kind !== "INSTITUTION" && user.accountType === "INSTITUTION")
        throw badRequest("Institution accounts must request institution verification");
    const [teacher, inst] = await Promise.all([
        prisma.teacherProfile.findUnique({ where: { userId: user.id } }),
        prisma.institutionProfile.findUnique({ where: { userId: user.id } }),
    ]);
    const already = input.kind === "TEACHER" ? user.isVerified && !!teacher?.isVerified : input.kind === "INSTITUTION" ? user.isVerified && !!inst?.isVerified : user.isVerified;
    if (already)
        throw badRequest("Your account is already verified");
    const pending = await prisma.verificationRequest.findFirst({ where: { userId: user.id, status: "PENDING" } });
    if (pending)
        throw badRequest("You already have a request under review");
    const request = await prisma.verificationRequest.create({ data: { ...input, userId: user.id } });
    res.status(201).json({ request });
});
// ── Admin & moderators ──
export const adminRouter = Router();
adminRouter.use(requireAuth, requireRole("ADMIN", "MODERATOR"));
const dayStart = (d) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
const daysAgo = (n) => new Date(dayStart(new Date()).getTime() - n * 86_400_000);
adminRouter.get("/stats", async (_req, res) => {
    const today = daysAgo(0);
    const d7 = daysAgo(6);
    const d30 = daysAgo(29);
    const now = new Date();
    const [users, personal, institutions, teachers, verifiedTeachers, verified, banned, unverifiedEmail, admins, moderators, newToday, new7, new30, active7, active30, posts, postsByType, hiddenPosts, comments, evaluations, reviews, opportunities, students, lessons, certificates, openReports, pendingVerifications, unreadMessages, byCountry, byGender, visitorsToday, visitors7, visitors30, viewsToday, views30Rows, visitorsSeries, signupSeries, postSeries,] = await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { accountType: "PERSONAL" } }),
        prisma.user.count({ where: { accountType: "INSTITUTION" } }),
        prisma.user.count({ where: { isTeacher: true } }),
        prisma.teacherProfile.count({ where: { isVerified: true, user: { isTeacher: true } } }),
        prisma.user.count({ where: { isVerified: true } }),
        prisma.user.count({ where: { isBanned: true } }),
        prisma.user.count({ where: { emailVerifiedAt: null } }),
        prisma.user.count({ where: { role: "ADMIN" } }),
        prisma.user.count({ where: { role: "MODERATOR" } }),
        prisma.user.count({ where: { createdAt: { gte: today } } }),
        prisma.user.count({ where: { createdAt: { gte: d7 } } }),
        prisma.user.count({ where: { createdAt: { gte: d30 } } }),
        prisma.user.count({ where: { lastSeenAt: { gte: d7 } } }),
        prisma.user.count({ where: { lastSeenAt: { gte: d30 } } }),
        prisma.post.count(),
        prisma.post.groupBy({ by: ["type"], _count: true }),
        prisma.post.count({ where: { isHidden: true } }),
        prisma.comment.count(),
        prisma.recitationEvaluation.count(),
        prisma.review.count(),
        prisma.opportunity.count({ where: { isActive: true, isHidden: false } }),
        prisma.enrollment.count({ where: { status: "ACTIVE" } }),
        prisma.lesson.count(),
        prisma.certificate.count({ where: { revoked: false } }),
        prisma.report.count({ where: { status: "OPEN" } }),
        prisma.verificationRequest.count({ where: { status: "PENDING" } }),
        prisma.contactMessage.count({ where: { handled: false } }),
        prisma.user.groupBy({ by: ["country"], where: { country: { not: null } }, _count: true, orderBy: { _count: { country: "desc" } }, take: 40 }),
        prisma.user.groupBy({ by: ["gender"], where: { accountType: "PERSONAL" }, _count: true }),
        prisma.dailyVisitor.count({ where: { day: today } }),
        prisma.dailyVisitor.count({ where: { day: { gte: d7 } } }),
        prisma.dailyVisitor.count({ where: { day: { gte: d30 } } }),
        prisma.dailyStat.findUnique({ where: { day: today } }),
        prisma.dailyStat.findMany({ where: { day: { gte: d30 } } }),
        prisma.dailyVisitor.groupBy({ by: ["day"], where: { day: { gte: d30 } }, _count: true }),
        prisma.$queryRaw `SELECT date_trunc('day', "createdAt" AT TIME ZONE 'UTC') AS day, count(*) AS n FROM "User" WHERE "createdAt" >= ${d30} GROUP BY 1`,
        prisma.$queryRaw `SELECT date_trunc('day', "createdAt" AT TIME ZONE 'UTC') AS day, count(*) AS n FROM "Post" WHERE "createdAt" >= ${d30} GROUP BY 1`,
    ]);
    const key = (d) => d.toISOString().slice(0, 10);
    const vMap = new Map(visitorsSeries.map((r) => [key(r.day), r._count]));
    const pvMap = new Map(views30Rows.map((r) => [key(r.day), r.pageViews]));
    const sMap = new Map(signupSeries.map((r) => [key(new Date(r.day)), Number(r.n)]));
    const pMap = new Map(postSeries.map((r) => [key(new Date(r.day)), Number(r.n)]));
    const series = Array.from({ length: 30 }, (_, i) => {
        const k = key(daysAgo(29 - i));
        return { day: k, visitors: vMap.get(k) ?? 0, pageViews: pvMap.get(k) ?? 0, signups: sMap.get(k) ?? 0, posts: pMap.get(k) ?? 0 };
    });
    res.json({
        generatedAt: now.toISOString(),
        // Unique visitors are counted per day, so 7/30-day figures are sums of daily uniques.
        visitors: { today: visitorsToday, last7: visitors7, last30: visitors30, pageViewsToday: viewsToday?.pageViews ?? 0, pageViews30: views30Rows.reduce((s, r) => s + r.pageViews, 0) },
        users: {
            total: users, personal, institutions, teachers, verifiedTeachers, verified, banned, unverifiedEmail, admins, moderators,
            newToday, new7, new30, active7, active30,
            // Merge legacy spellings/codes of the same country, then keep the top 10.
            byCountry: [...byCountry.reduce((m, c) => {
                    const name = normalizeCountry(c.country) ?? c.country ?? "";
                    return m.set(name, (m.get(name) ?? 0) + c._count);
                }, new Map())]
                .map(([country, count]) => ({ country, count }))
                .sort((a, b) => b.count - a.count)
                .slice(0, 10),
            byGender: byGender.map((g) => ({ gender: g.gender ?? "UNSPECIFIED", count: g._count })),
        },
        content: {
            posts, hiddenPosts, comments, evaluations, reviews, opportunities,
            postsByType: Object.fromEntries(postsByType.map((p) => [p.type, p._count])),
        },
        teaching: { students, lessons, certificates },
        queues: { openReports, pendingVerifications, unreadMessages },
        series,
    });
});
// ── Reports ──
adminRouter.get("/reports", async (req, res) => {
    const { limit, cursor } = pageParams(req);
    const { status } = z.object({ status: z.enum(["OPEN", "RESOLVED", "DISMISSED"]).default("OPEN") }).parse(req.query);
    const reports = await prisma.report.findMany({
        where: { status },
        include: { reporter: { select: userSummarySelect } },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: limit + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    const withTarget = await Promise.all(reports.map(async (r) => {
        let target = null;
        if (r.targetType === "POST")
            target = await prisma.post.findUnique({ where: { id: r.targetId }, include: { author: { select: userSummarySelect } } });
        if (r.targetType === "COMMENT")
            target = await prisma.comment.findUnique({ where: { id: r.targetId }, include: { author: { select: userSummarySelect } } });
        if (r.targetType === "USER")
            target = await prisma.user.findUnique({ where: { id: r.targetId }, select: { ...userSummarySelect, role: true, isBanned: true } });
        if (r.targetType === "REVIEW")
            target = await prisma.review.findUnique({ where: { id: r.targetId }, include: { author: { select: userSummarySelect } } });
        if (r.targetType === "OPPORTUNITY")
            target = await prisma.opportunity.findUnique({ where: { id: r.targetId }, include: { author: { select: userSummarySelect } } });
        // Only the single reported message is shown to moderators — never the rest of the conversation.
        if (r.targetType === "MESSAGE") {
            const m = await prisma.message.findUnique({ where: { id: r.targetId }, include: { sender: { select: userSummarySelect } } });
            target = m ? { id: m.id, content: m.deletedAt ? null : m.body, mediaUrl: m.deletedAt ? null : m.mediaUrl, mediaKind: m.mediaKind, author: m.sender } : null;
        }
        return { ...r, target };
    }));
    res.json(page(withTarget, limit));
});
adminRouter.post("/reports/:id/resolve", async (req, res) => {
    const { action, resolution } = z
        .object({ action: z.enum(["HIDE", "DISMISS"]), resolution: z.string().max(1000).optional() })
        .parse(req.body);
    const actor = me(req);
    const report = await prisma.report.findUnique({ where: { id: String(req.params.id) } });
    if (!report)
        throw notFound("Report");
    if (report.status !== "OPEN")
        throw badRequest("This report has already been handled");
    if (action === "HIDE") {
        if (report.targetType === "USER")
            await banUser(actor, report.targetId, resolution || `Reported: ${report.reason}`);
        else {
            await setHidden(report.targetType, report.targetId, true);
            await audit(actor.id, "CONTENT_HIDDEN", report.targetType, report.targetId, `Report ${report.reason}`);
        }
    }
    const updated = await prisma.report.update({
        where: { id: report.id },
        data: { status: action === "HIDE" ? "RESOLVED" : "DISMISSED", resolution, resolvedBy: actor.id, resolvedAt: new Date() },
    });
    if (action === "HIDE")
        await prisma.report.updateMany({
            where: { targetType: report.targetType, targetId: report.targetId, status: "OPEN" },
            data: { status: "RESOLVED", resolvedBy: actor.id, resolvedAt: new Date(), resolution: "Duplicate" },
        });
    else
        await audit(actor.id, "REPORT_DISMISSED", report.targetType, report.targetId);
    res.json({ report: updated });
});
// ── Content ──
adminRouter.post("/content/:type/:id/visibility", async (req, res) => {
    const type = z.enum(["POST", "COMMENT", "REVIEW", "OPPORTUNITY"]).parse(String(req.params.type).toUpperCase());
    const { hidden } = z.object({ hidden: z.boolean() }).parse(req.body);
    const n = await setHidden(type, String(req.params.id), hidden);
    if (!n)
        throw notFound("Content");
    await audit(me(req).id, hidden ? "CONTENT_HIDDEN" : "CONTENT_RESTORED", type, String(req.params.id));
    res.json({ ok: true });
});
adminRouter.get("/posts", async (req, res) => {
    const { limit, cursor } = pageParams(req);
    const f = z
        .object({ q: z.string().max(100).optional(), type: z.string().optional(), hidden: z.enum(["true", "false"]).optional(), author: z.string().optional() })
        .parse(req.query);
    const where = {};
    if (f.q)
        where.content = { contains: f.q, mode: "insensitive" };
    if (f.type)
        where.type = f.type;
    if (f.hidden)
        where.isHidden = f.hidden === "true";
    if (f.author)
        where.author = { username: f.author.toLowerCase() };
    const posts = await prisma.post.findMany({
        where,
        include: { author: { select: { ...userSummarySelect, isBanned: true } }, _count: { select: { evaluations: true } } },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: limit + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    res.json(page(posts, limit));
});
adminRouter.delete("/posts/:id", async (req, res) => {
    const post = await prisma.post.findUnique({ where: { id: String(req.params.id) } });
    if (!post)
        throw notFound("Post");
    await prisma.post.delete({ where: { id: post.id } });
    await prisma.report.updateMany({
        where: { targetType: "POST", targetId: post.id, status: "OPEN" },
        data: { status: "RESOLVED", resolvedBy: me(req).id, resolvedAt: new Date(), resolution: "Post deleted" },
    });
    await audit(me(req).id, "POST_DELETED", "POST", post.id, post.content.slice(0, 200));
    res.status(204).end();
});
// ── Users ──
adminRouter.get("/users", async (req, res) => {
    const { limit, cursor } = pageParams(req, 100);
    const f = z
        .object({
        q: z.string().max(100).optional(),
        category: z.enum(["ALL", "PERSONAL", "TEACHER", "INSTITUTION", "VERIFIED", "BANNED", "UNVERIFIED_EMAIL", "STAFF"]).default("ALL"),
    })
        .parse(req.query);
    const where = {};
    if (f.q)
        where.OR = [
            { username: { contains: f.q, mode: "insensitive" } },
            { email: { contains: f.q, mode: "insensitive" } },
            { displayName: { contains: f.q, mode: "insensitive" } },
        ];
    switch (f.category) {
        case "PERSONAL":
            where.accountType = "PERSONAL";
            where.isTeacher = false;
            break;
        case "TEACHER":
            where.isTeacher = true;
            break;
        case "INSTITUTION":
            where.accountType = "INSTITUTION";
            break;
        case "VERIFIED":
            where.isVerified = true;
            break;
        case "BANNED":
            where.isBanned = true;
            break;
        case "UNVERIFIED_EMAIL":
            where.emailVerifiedAt = null;
            break;
        case "STAFF":
            where.role = { in: ["ADMIN", "MODERATOR"] };
            break;
    }
    const users = await prisma.user.findMany({
        where,
        select: {
            ...userSummarySelect, email: true, role: true, isBanned: true, banReason: true, bannedAt: true, createdAt: true,
            lastSeenAt: true, emailVerifiedAt: true, city: true,
            teacherProfile: { select: { isVerified: true } }, institutionProfile: { select: { isVerified: true } },
            _count: { select: { posts: true, followers: true } },
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: limit + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    res.json(page(users, limit));
});
adminRouter.post("/users/:id/ban", async (req, res) => {
    const { reason } = z.object({ reason: z.string().trim().min(3, "Please give a reason").max(500) }).parse(req.body);
    const user = await banUser(me(req), String(req.params.id), reason);
    res.json({ user: { id: user.id, isBanned: user.isBanned, banReason: user.banReason, bannedAt: user.bannedAt } });
});
adminRouter.post("/users/:id/unban", async (req, res) => {
    const user = await unbanUser(me(req), String(req.params.id));
    res.json({ user: { id: user.id, isBanned: user.isBanned } });
});
adminRouter.patch("/users/:id", async (req, res) => {
    const actor = me(req);
    const data = z
        .object({ isVerified: z.boolean(), teacherVerified: z.boolean(), role: z.enum(["USER", "MODERATOR", "ADMIN"]) })
        .partial()
        .parse(req.body);
    const target = await prisma.user.findUnique({ where: { id: String(req.params.id) } });
    if (!target)
        throw notFound("User");
    if (data.role !== undefined) {
        if (actor.role !== "ADMIN")
            throw forbidden("Only admins can change roles");
        if (actor.id === target.id)
            throw badRequest("You cannot change your own role");
        if (target.role === "ADMIN" && data.role !== "ADMIN") {
            const admins = await prisma.user.count({ where: { role: "ADMIN", isBanned: false } });
            if (admins <= 1)
                throw badRequest("The platform must keep at least one admin");
        }
        if (target.isBanned && data.role !== "USER")
            throw badRequest("Unban the account before giving it a staff role");
    }
    else if (actor.id !== target.id) {
        // Verification changes on staff accounts require a higher role.
        if (target.role !== "USER")
            assertCanModerate(actor, target);
    }
    const { teacherVerified, ...userData } = data;
    const user = await prisma.user.update({ where: { id: target.id }, data: userData, select: { ...userSummarySelect, role: true, isBanned: true } });
    if (teacherVerified !== undefined) {
        await prisma.teacherProfile.updateMany({ where: { userId: target.id }, data: { isVerified: teacherVerified } });
        await prisma.institutionProfile.updateMany({ where: { userId: target.id }, data: { isVerified: teacherVerified } });
    }
    for (const [k, v] of Object.entries(data))
        await audit(actor.id, `USER_${k.toUpperCase()}`, "USER", target.id, String(v));
    res.json({ user });
});
// ── Verification requests ──
adminRouter.get("/verifications", async (req, res) => {
    const { limit, cursor } = pageParams(req);
    const { status } = z.object({ status: z.enum(["PENDING", "APPROVED", "REJECTED"]).default("PENDING") }).parse(req.query);
    const items = await prisma.verificationRequest.findMany({
        where: { status },
        include: {
            user: {
                select: {
                    ...userSummarySelect, city: true, bio: true, createdAt: true, isBanned: true,
                    teacherProfile: { select: { headline: true, qualifications: true, experienceYears: true, isVerified: true } },
                    institutionProfile: { select: { address: true, website: true, isVerified: true } },
                    _count: { select: { posts: true, followers: true } },
                },
            },
        },
        orderBy: [{ createdAt: status === "PENDING" ? "asc" : "desc" }, { id: "asc" }],
        take: limit + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    res.json(page(items, limit));
});
adminRouter.post("/verifications/:id/review", async (req, res) => {
    const actor = me(req);
    const { approve, note } = z.object({ approve: z.boolean(), note: z.string().trim().max(1000).optional() }).parse(req.body);
    const request = await prisma.verificationRequest.findUnique({ where: { id: String(req.params.id) }, include: { user: true } });
    if (!request)
        throw notFound("Verification request");
    if (request.status !== "PENDING")
        throw badRequest("This request has already been reviewed");
    if (request.userId === actor.id)
        throw badRequest("You cannot review your own request");
    if (!approve && !note)
        throw badRequest("Please explain the reason for rejection");
    if (approve && request.user.isBanned)
        throw badRequest("Cannot verify a suspended account");
    await prisma.$transaction(async (tx) => {
        await tx.verificationRequest.update({
            where: { id: request.id },
            data: { status: approve ? "APPROVED" : "REJECTED", reviewerId: actor.id, reviewNote: note, reviewedAt: new Date() },
        });
        if (approve) {
            await tx.user.update({ where: { id: request.userId }, data: { isVerified: true } });
            if (request.kind === "TEACHER")
                await tx.teacherProfile.updateMany({ where: { userId: request.userId }, data: { isVerified: true } });
            if (request.kind === "INSTITUTION")
                await tx.institutionProfile.updateMany({ where: { userId: request.userId }, data: { isVerified: true } });
        }
    });
    await audit(actor.id, approve ? "VERIFICATION_APPROVED" : "VERIFICATION_REJECTED", "USER", request.userId, note);
    await notify({ userId: request.userId, actorId: null, type: approve ? "VERIFICATION_APPROVED" : "VERIFICATION_REJECTED", entityId: request.id, data: note ? { note } : undefined });
    res.json({ ok: true });
});
// ── Audit log ──
adminRouter.get("/audit", async (req, res) => {
    const { limit, cursor } = pageParams(req, 100);
    const items = await prisma.auditLog.findMany({
        include: { actor: { select: userSummarySelect } },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: limit + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    // Resolve user targets to names for readability.
    const userIds = [...new Set(items.filter((i) => i.targetType === "USER").map((i) => i.targetId))];
    const users = await prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, username: true, displayName: true } });
    const byId = new Map(users.map((u) => [u.id, u]));
    res.json(page(items.map((i) => ({ ...i, targetUser: i.targetType === "USER" ? byId.get(i.targetId) ?? null : null })), limit));
});
//# sourceMappingURL=moderation.js.map
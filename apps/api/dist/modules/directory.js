import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { badRequest, forbidden, notFound } from "../lib/errors.js";
import { userSummarySelect } from "../lib/serialize.js";
import { me, optionalAuth, requireAuth } from "../middleware/auth.js";
import { notify } from "../lib/notify.js";
import { blockedIds } from "../lib/blocks.js";
import { page, pageParams } from "../lib/http.js";
/** Teachers, institutions, reviews and learning opportunities (README §3, §6). */
export const directoryRouter = Router();
const SPECIALIZATIONS = ["HIFZ", "TAJWEED", "RECITATION", "BEGINNERS", "CHILDREN", "IJAZAH"];
const MODES = ["ONLINE", "IN_PERSON", "HOME_VISIT", "CENTER"];
const AGE_GROUPS = ["CHILDREN", "TEENS", "ADULTS"];
const teacherSchema = z
    .object({
    headline: z.string().max(160).nullable(),
    specializations: z.array(z.enum(SPECIALIZATIONS)).max(10),
    teachingModes: z.array(z.enum(MODES)).max(4),
    teachingLanguages: z.array(z.string().max(40)).max(10),
    ageGroups: z.array(z.enum(AGE_GROUPS)).max(3),
    isFree: z.boolean(),
    priceMin: z.number().int().min(0).nullable(),
    priceMax: z.number().int().min(0).nullable(),
    currency: z.string().max(10).nullable(),
    experienceYears: z.number().int().min(0).max(80).nullable(),
    qualifications: z.string().max(3000).nullable(),
    availability: z.string().max(2000).nullable(),
})
    .partial()
    .refine((t) => t.priceMin == null || t.priceMax == null || t.priceMax >= t.priceMin, {
    message: "priceMax must be ≥ priceMin",
    path: ["priceMax"],
});
/** Upgrade to / update a teacher profile. Verification is only granted by admins. */
directoryRouter.put("/teachers/me", requireAuth, async (req, res) => {
    const data = teacherSchema.parse(req.body);
    const user = me(req);
    const [profile] = await prisma.$transaction([
        prisma.teacherProfile.upsert({ where: { userId: user.id }, create: { ...data, userId: user.id }, update: data }),
        prisma.user.update({ where: { id: user.id }, data: { isTeacher: true } }),
    ]);
    res.json({ teacherProfile: profile });
});
directoryRouter.delete("/teachers/me", requireAuth, async (req, res) => {
    await prisma.user.update({ where: { id: me(req).id }, data: { isTeacher: false } });
    res.json({ isTeacher: false });
});
const teacherSearch = z.object({
    q: z.string().max(100).optional(),
    country: z.string().optional(),
    city: z.string().optional(),
    specialization: z.enum(SPECIALIZATIONS).optional(),
    mode: z.enum(MODES).optional(),
    language: z.string().optional(),
    ageGroup: z.enum(AGE_GROUPS).optional(),
    gender: z.enum(["MALE", "FEMALE"]).optional(),
    free: z.enum(["true", "false"]).optional(),
    maxPrice: z.coerce.number().int().optional(),
    verified: z.enum(["true"]).optional(),
    sort: z.enum(["rating", "recent"]).default("rating"),
});
async function withRatings(users) {
    if (!users.length)
        return [];
    const agg = await prisma.review.groupBy({
        by: ["targetId"],
        where: { targetId: { in: users.map((u) => u.id) }, isHidden: false, author: { isBanned: false } },
        _avg: { rating: true },
        _count: true,
    });
    const map = new Map(agg.map((a) => [a.targetId, a]));
    return users.map((u) => ({
        ...u,
        rating: {
            average: map.get(u.id)?._avg.rating ? Math.round(map.get(u.id)._avg.rating * 10) / 10 : null,
            count: map.get(u.id)?._count ?? 0,
        },
    }));
}
directoryRouter.get("/teachers", optionalAuth, async (req, res) => {
    const { limit, cursor } = pageParams(req);
    const f = teacherSearch.parse(req.query);
    const tp = {};
    if (f.specialization)
        tp.specializations = { has: f.specialization };
    if (f.mode)
        tp.teachingModes = { has: f.mode };
    if (f.language)
        tp.teachingLanguages = { has: f.language };
    if (f.ageGroup)
        tp.ageGroups = { has: f.ageGroup };
    if (f.free)
        tp.isFree = f.free === "true";
    if (f.maxPrice != null)
        tp.OR = [{ isFree: true }, { priceMin: { lte: f.maxPrice } }];
    if (f.verified)
        tp.isVerified = true;
    const where = {
        isTeacher: true,
        isBanned: false,
        id: { notIn: await blockedIds(req.user?.id) },
        teacherProfile: { is: tp },
    };
    if (f.country)
        where.country = { equals: f.country, mode: "insensitive" };
    if (f.city)
        where.city = { equals: f.city, mode: "insensitive" };
    if (f.gender)
        where.gender = f.gender;
    if (f.q)
        where.OR = [
            { displayName: { contains: f.q, mode: "insensitive" } },
            { username: { contains: f.q, mode: "insensitive" } },
            { teacherProfile: { is: { headline: { contains: f.q, mode: "insensitive" } } } },
        ];
    const offset = cursor ? Number(cursor) : 0;
    const users = await prisma.user.findMany({
        where,
        select: { ...userSummarySelect, city: true, gender: true, bio: true, teacherProfile: true },
        orderBy: f.sort === "rating"
            ? [{ teacherProfile: { isVerified: "desc" } }, { reviewsRecv: { _count: "desc" } }, { createdAt: "desc" }]
            : [{ createdAt: "desc" }],
        skip: offset,
        take: limit + 1,
    });
    const hasMore = users.length > limit;
    res.json({ data: await withRatings(users.slice(0, limit)), nextCursor: hasMore ? String(offset + limit) : null });
});
// ── Institutions ──
directoryRouter.put("/institutions/me", requireAuth, async (req, res) => {
    const user = me(req);
    if (user.accountType !== "INSTITUTION")
        throw forbidden("Only institutional accounts have an institution profile");
    const data = z
        .object({
        address: z.string().max(300).nullable(),
        website: z.string().max(300).nullable(),
        socialLinks: z.record(z.string(), z.string().max(300)).nullable(),
        programs: z.string().max(5000).nullable(),
        registrationInfo: z.string().max(3000).nullable(),
    })
        .partial()
        .parse(req.body);
    const payload = { ...data, socialLinks: data.socialLinks ?? undefined };
    const profile = await prisma.institutionProfile.upsert({
        where: { userId: user.id },
        create: { ...payload, userId: user.id },
        update: payload,
    });
    res.json({ institutionProfile: profile });
});
directoryRouter.get("/institutions", optionalAuth, async (req, res) => {
    const { limit, cursor } = pageParams(req);
    const f = z
        .object({ q: z.string().optional(), country: z.string().optional(), city: z.string().optional() })
        .parse(req.query);
    const where = {
        accountType: "INSTITUTION",
        isBanned: false,
        id: { notIn: await blockedIds(req.user?.id) },
    };
    if (f.country)
        where.country = { equals: f.country, mode: "insensitive" };
    if (f.city)
        where.city = { equals: f.city, mode: "insensitive" };
    if (f.q)
        where.displayName = { contains: f.q, mode: "insensitive" };
    const offset = cursor ? Number(cursor) : 0;
    const users = await prisma.user.findMany({
        where,
        select: { ...userSummarySelect, city: true, bio: true, institutionProfile: true },
        orderBy: [{ isVerified: "desc" }, { createdAt: "desc" }],
        skip: offset,
        take: limit + 1,
    });
    const hasMore = users.length > limit;
    res.json({ data: await withRatings(users.slice(0, limit)), nextCursor: hasMore ? String(offset + limit) : null });
});
// ── Reviews of teachers & institutions ──
directoryRouter.get("/users/:id/reviews", async (req, res) => {
    const { limit, cursor } = pageParams(req);
    const reviews = await prisma.review.findMany({
        where: { targetId: String(req.params.id), isHidden: false, author: { isBanned: false } },
        include: { author: { select: userSummarySelect } },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: limit + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    res.json(page(reviews, limit));
});
directoryRouter.put("/users/:id/reviews", requireAuth, async (req, res) => {
    const user = me(req);
    const targetId = String(req.params.id);
    if (targetId === user.id)
        throw badRequest("You cannot review yourself");
    const target = await prisma.user.findUnique({ where: { id: targetId } });
    if (!target)
        throw notFound("User");
    if (!target.isTeacher && target.accountType !== "INSTITUTION")
        throw badRequest("Only teachers and institutions can be reviewed");
    // Anti-manipulation: brand-new accounts cannot review.
    const ageMs = Date.now() - user.createdAt.getTime();
    if (ageMs < 24 * 3600 * 1000 && process.env.NODE_ENV !== "test" && user.role === "USER")
        throw forbidden("New accounts can leave reviews after 24 hours");
    const { rating, comment } = z
        .object({ rating: z.number().int().min(1).max(5), comment: z.string().trim().max(2000).optional() })
        .parse(req.body);
    const review = await prisma.review.upsert({
        where: { targetId_authorId: { targetId, authorId: user.id } },
        create: { targetId, authorId: user.id, rating, comment },
        update: { rating, comment },
        include: { author: { select: userSummarySelect } },
    });
    await notify({ userId: targetId, actorId: user.id, type: "REVIEW", entityId: review.id, data: { rating } });
    res.json({ review });
});
directoryRouter.delete("/users/:id/reviews", requireAuth, async (req, res) => {
    await prisma.review.deleteMany({ where: { targetId: String(req.params.id), authorId: me(req).id } });
    res.status(204).end();
});
// ── Learning opportunities ──
const OPP_TYPES = ["FREE_CLASS", "PAID_LESSONS", "VOLUNTEER", "ONLINE_COURSE", "HOME_TEACHING", "REGISTRATION", "MEMORIZATION_GROUP"];
const oppSchema = z.object({
    type: z.enum(OPP_TYPES),
    title: z.string().trim().min(3).max(160),
    description: z.string().trim().min(1).max(5000),
    isFree: z.boolean().default(true),
    isOnline: z.boolean().default(false),
    country: z.string().max(80).nullish(),
    city: z.string().max(80).nullish(),
    language: z.string().max(40).nullish(),
    ageGroup: z.string().max(40).nullish(),
    contactInfo: z.string().max(500).nullish(),
    startsAt: z.coerce.date().nullish(),
    isActive: z.boolean().default(true),
});
directoryRouter.get("/opportunities", optionalAuth, async (req, res) => {
    const { limit, cursor } = pageParams(req);
    const f = z
        .object({
        q: z.string().optional(),
        type: z.enum(OPP_TYPES).optional(),
        country: z.string().optional(),
        city: z.string().optional(),
        free: z.enum(["true", "false"]).optional(),
        online: z.enum(["true", "false"]).optional(),
        author: z.string().optional(),
    })
        .parse(req.query);
    const where = {
        isHidden: false,
        isActive: true,
        author: { isBanned: false },
        authorId: { notIn: await blockedIds(req.user?.id) },
    };
    if (f.type)
        where.type = f.type;
    if (f.country)
        where.country = { equals: f.country, mode: "insensitive" };
    if (f.city)
        where.city = { equals: f.city, mode: "insensitive" };
    if (f.free)
        where.isFree = f.free === "true";
    if (f.online)
        where.isOnline = f.online === "true";
    if (f.author)
        where.authorId = f.author;
    if (f.q)
        where.OR = [
            { title: { contains: f.q, mode: "insensitive" } },
            { description: { contains: f.q, mode: "insensitive" } },
        ];
    const items = await prisma.opportunity.findMany({
        where,
        include: { author: { select: userSummarySelect } },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: limit + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    res.json(page(items, limit));
});
directoryRouter.get("/opportunities/:id", async (req, res) => {
    const opp = await prisma.opportunity.findFirst({
        where: { id: String(req.params.id), isHidden: false },
        include: { author: { select: userSummarySelect } },
    });
    if (!opp)
        throw notFound("Opportunity");
    res.json({ opportunity: opp });
});
directoryRouter.post("/opportunities", requireAuth, async (req, res) => {
    const user = me(req);
    if (!user.isTeacher && user.accountType !== "INSTITUTION")
        throw forbidden("Only teachers and institutions can publish opportunities");
    const data = oppSchema.parse(req.body);
    const opp = await prisma.opportunity.create({
        data: { ...data, authorId: user.id },
        include: { author: { select: userSummarySelect } },
    });
    res.status(201).json({ opportunity: opp });
});
directoryRouter.patch("/opportunities/:id", requireAuth, async (req, res) => {
    const opp = await prisma.opportunity.findUnique({ where: { id: String(req.params.id) } });
    if (!opp)
        throw notFound("Opportunity");
    if (opp.authorId !== me(req).id)
        throw forbidden();
    const data = oppSchema.partial().parse(req.body);
    const updated = await prisma.opportunity.update({ where: { id: opp.id }, data });
    res.json({ opportunity: updated });
});
directoryRouter.delete("/opportunities/:id", requireAuth, async (req, res) => {
    const opp = await prisma.opportunity.findUnique({ where: { id: String(req.params.id) } });
    if (!opp)
        throw notFound("Opportunity");
    if (opp.authorId !== me(req).id && me(req).role === "USER")
        throw forbidden();
    await prisma.opportunity.delete({ where: { id: opp.id } });
    res.status(204).end();
});
//# sourceMappingURL=directory.js.map
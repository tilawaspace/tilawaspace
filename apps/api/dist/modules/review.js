import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { badRequest, forbidden, notFound } from "../lib/errors.js";
import { userSummarySelect } from "../lib/serialize.js";
import { me, requireAuth } from "../middleware/auth.js";
import { notify } from "../lib/notify.js";
import { isBlockedBetween, blockedIds } from "../lib/blocks.js";
import { getSurah, validateReference } from "../data/surahs.js";
import { assertOwnUpload } from "./uploads.js";
/**
 * Recitation review (تسميع ومراجعة): teachers and verified volunteers switch on availability,
 * members request a review, send a recording, and receive written/audio feedback.
 *
 * Lifecycle:  PENDING ─accept→ ACCEPTED ─submit→ SUBMITTED ─feedback→ COMPLETED
 *                │decline        │cancel/decline     │resubmit (max 3 attempts) → ACCEPTED
 *                └→ DECLINED      └→ CANCELLED / DECLINED
 *  PENDING expires after 7 days without an answer; ACCEPTED expires 14 days after acceptance
 *  if no recording was sent.
 */
export const reviewRouter = Router();
reviewRouter.use(requireAuth);
const SERVICES = ["HIFZ_TEST", "REVISION", "CORRECTION"];
const OPEN = ["PENDING", "ACCEPTED", "SUBMITTED"];
const ACTIVE = ["ACCEPTED", "SUBMITTED"];
export const MEMBER_OPEN_LIMIT = 3;
export const MAX_ATTEMPTS = 3;
const PENDING_TTL_DAYS = 7;
const ACCEPTED_TTL_DAYS = 14;
const MISTAKE_TYPES = ["MEMORIZATION", "TAJWEED", "PRONUNCIATION", "MAKHRAJ", "WAQF", "OTHER"];
const isEligible = (u) => !u.isBanned && (u.isTeacher || u.isVerified);
/** Expire stale requests (run before reads/writes so state is always current). */
export async function expireStale() {
    const now = Date.now();
    await prisma.recitationRequest.updateMany({
        where: { status: "PENDING", createdAt: { lt: new Date(now - PENDING_TTL_DAYS * 86_400_000) } },
        data: { status: "EXPIRED" },
    });
    await prisma.recitationRequest.updateMany({
        where: { status: "ACCEPTED", acceptedAt: { lt: new Date(now - ACCEPTED_TTL_DAYS * 86_400_000) } },
        data: { status: "EXPIRED" },
    });
}
const audienceAllows = (p, member) => p.audience === "ALL" || (member.gender != null && member.gender === p.audience);
async function activeLoad(reviewerId) {
    return prisma.recitationRequest.count({ where: { reviewerId, status: { in: [...ACTIVE] } } });
}
// ── Reviewer profile ──
reviewRouter.get("/reviewers/me", async (req, res) => {
    const user = me(req);
    const profile = await prisma.reviewerProfile.findUnique({ where: { userId: user.id } });
    res.json({ eligible: isEligible(user), profile, activeLoad: await activeLoad(user.id) });
});
reviewRouter.put("/reviewers/me", async (req, res) => {
    const user = me(req);
    if (!isEligible(user))
        throw forbidden("Only teachers or verified members can review recitations");
    const data = z
        .object({
        isAvailable: z.boolean(),
        services: z.array(z.enum(SERVICES)).max(3),
        audience: z.enum(["ALL", "MALE", "FEMALE"]),
        languages: z.array(z.string().trim().min(1).max(40)).max(10),
        maxOpen: z.number().int().min(1).max(30),
        note: z.string().trim().max(1000).nullable(),
    })
        .partial()
        .parse(req.body);
    const current = await prisma.reviewerProfile.findUnique({ where: { userId: user.id } });
    const services = data.services ?? current?.services ?? [];
    if ((data.isAvailable ?? current?.isAvailable) && !services.length)
        throw badRequest("Choose at least one service before becoming available");
    const profile = await prisma.reviewerProfile.upsert({
        where: { userId: user.id },
        create: { userId: user.id, ...data, services: [...new Set(services)] },
        update: { ...data, ...(data.services ? { services: [...new Set(data.services)] } : {}) },
    });
    res.json({ profile });
});
// ── Directory of available reviewers ──
reviewRouter.get("/reviewers", async (req, res) => {
    const viewer = me(req);
    const f = z
        .object({ service: z.enum(SERVICES).optional(), language: z.string().max(40).optional(), q: z.string().max(80).optional() })
        .parse(req.query);
    await expireStale();
    const where = {
        isAvailable: true,
        userId: { not: viewer.id, notIn: await blockedIds(viewer.id) },
        user: { isBanned: false, OR: [{ isTeacher: true }, { isVerified: true }] },
        audience: { in: viewer.gender ? ["ALL", viewer.gender] : ["ALL"] },
    };
    if (f.service)
        where.services = { has: f.service };
    if (f.language)
        where.languages = { has: f.language };
    if (f.q)
        where.user.AND = [
            { OR: [{ displayName: { contains: f.q, mode: "insensitive" } }, { username: { contains: f.q, mode: "insensitive" } }] },
        ];
    const profiles = await prisma.reviewerProfile.findMany({
        where,
        include: { user: { select: { ...userSummarySelect, gender: true, city: true, teacherProfile: { select: { headline: true, isVerified: true } } } } },
        take: 60,
    });
    const ids = profiles.map((p) => p.userId);
    const [load, done] = await Promise.all([
        prisma.recitationRequest.groupBy({ by: ["reviewerId"], where: { reviewerId: { in: ids }, status: { in: [...ACTIVE] } }, _count: true }),
        prisma.recitationRequest.groupBy({ by: ["reviewerId"], where: { reviewerId: { in: ids }, status: "COMPLETED" }, _count: true, _avg: { memberRating: true } }),
    ]);
    const loadMap = new Map(load.map((l) => [l.reviewerId, l._count]));
    const doneMap = new Map(done.map((d) => [d.reviewerId, d]));
    const ratingCounts = await prisma.recitationRequest.groupBy({ by: ["reviewerId"], where: { reviewerId: { in: ids }, memberRating: { not: null } }, _count: true });
    const rcMap = new Map(ratingCounts.map((r) => [r.reviewerId, r._count]));
    const data = profiles
        .map((p) => {
        const active = loadMap.get(p.userId) ?? 0;
        const d = doneMap.get(p.userId);
        return {
            user: p.user,
            services: p.services,
            audience: p.audience,
            languages: p.languages,
            note: p.note,
            completed: d?._count ?? 0,
            rating: d?._avg.memberRating ? Math.round(d._avg.memberRating * 10) / 10 : null,
            ratingCount: rcMap.get(p.userId) ?? 0,
            isFull: active >= p.maxOpen,
        };
    })
        .sort((a, b) => Number(a.isFull) - Number(b.isFull) || b.completed - a.completed);
    res.json({ data });
});
// ── Requests ──
const requestInclude = {
    member: { select: { ...userSummarySelect, gender: true } },
    reviewer: { select: userSummarySelect },
};
function view(r) {
    const s = getSurah(r.surahNumber);
    return { ...r, surahNameAr: s?.nameAr, surahNameEn: s?.nameTranslit };
}
async function loadForParty(id, userId) {
    await expireStale();
    const r = await prisma.recitationRequest.findUnique({ where: { id }, include: requestInclude });
    // Only the two people involved can see a request (recordings and feedback are private),
    // and it disappears if the other party is suspended.
    if (!r || (r.memberId !== userId && r.reviewerId !== userId))
        throw notFound("Request");
    const otherId = r.memberId === userId ? r.reviewerId : r.memberId;
    const other = await prisma.user.findUnique({ where: { id: otherId }, select: { isBanned: true } });
    if (!other || other.isBanned)
        throw notFound("Request");
    return r;
}
reviewRouter.post("/requests", async (req, res) => {
    const member = me(req);
    const input = z
        .object({
        reviewerId: z.string().min(1),
        service: z.enum(SERVICES),
        surahNumber: z.number().int(),
        ayahFrom: z.number().int().nullish(),
        ayahTo: z.number().int().nullish(),
        message: z.string().trim().max(1000).optional(),
    })
        .superRefine((v, ctx) => {
        const err = validateReference(v.surahNumber, v.ayahFrom, v.ayahTo);
        if (err)
            ctx.addIssue({ code: "custom", message: err, path: ["surahNumber"] });
    })
        .parse(req.body);
    if (input.reviewerId === member.id)
        throw badRequest("You cannot request a review from yourself");
    await expireStale();
    const reviewer = await prisma.user.findUnique({ where: { id: input.reviewerId }, include: { reviewerProfile: true } });
    const profile = reviewer?.reviewerProfile;
    if (!reviewer || !profile || !isEligible(reviewer) || !profile.isAvailable)
        throw badRequest("This reviewer is not available right now");
    if (await isBlockedBetween(member.id, reviewer.id))
        throw notFound("Reviewer");
    if (!profile.services.includes(input.service))
        throw badRequest("This reviewer does not offer that service");
    if (!audienceAllows(profile, member))
        throw badRequest(profile.audience === "FEMALE" ? "This reviewer only reviews sisters' recitations" : "This reviewer only reviews brothers' recitations");
    if ((await activeLoad(reviewer.id)) >= profile.maxOpen)
        throw badRequest("This reviewer is fully booked at the moment. Please try later or choose another reviewer.");
    const mineOpen = await prisma.recitationRequest.findMany({ where: { memberId: member.id, status: { in: [...OPEN] } } });
    if (mineOpen.some((r) => r.reviewerId === reviewer.id))
        throw badRequest("You already have an open request with this reviewer");
    if (mineOpen.length >= MEMBER_OPEN_LIMIT)
        throw badRequest(`You can have up to ${MEMBER_OPEN_LIMIT} open requests at a time`);
    const request = await prisma.recitationRequest.create({
        data: { memberId: member.id, reviewerId: reviewer.id, service: input.service, surahNumber: input.surahNumber, ayahFrom: input.ayahFrom, ayahTo: input.ayahTo, message: input.message },
        include: requestInclude,
    });
    await notify({ userId: reviewer.id, actorId: member.id, type: "REVIEW_REQUESTED", entityId: request.id });
    res.status(201).json({ request: view(request) });
});
reviewRouter.get("/requests", async (req, res) => {
    const userId = me(req).id;
    const f = z
        .object({ as: z.enum(["member", "reviewer"]).default("member"), status: z.enum(["open", "closed", "all"]).default("open") })
        .parse(req.query);
    await expireStale();
    const where = f.as === "member" ? { memberId: userId, reviewer: { isBanned: false } } : { reviewerId: userId, member: { isBanned: false } };
    // For members, a fresh review stays in "open" until they have rated it, so feedback is never missed.
    const unratedDone = { status: "COMPLETED", memberRating: null };
    if (f.status === "open") {
        if (f.as === "member")
            where.OR = [{ status: { in: [...OPEN] } }, unratedDone];
        else
            where.status = { in: [...OPEN] };
    }
    if (f.status === "closed") {
        if (f.as === "member")
            where.AND = [{ status: { notIn: [...OPEN] } }, { NOT: unratedDone }];
        else
            where.status = { notIn: [...OPEN] };
    }
    const items = await prisma.recitationRequest.findMany({
        where,
        include: requestInclude,
        // Reviewers see submitted recordings first, then the oldest waiting requests.
        orderBy: f.as === "reviewer" && f.status === "open" ? [{ status: "desc" }, { createdAt: "asc" }] : [{ updatedAt: "desc" }],
        take: 100,
    });
    res.json({ data: items.map(view) });
});
reviewRouter.get("/requests/:id", async (req, res) => {
    res.json({ request: view(await loadForParty(String(req.params.id), me(req).id)) });
});
async function transition(id, userId, role, from) {
    const r = await loadForParty(id, userId);
    if ((role === "member" ? r.memberId : r.reviewerId) !== userId)
        throw forbidden();
    if (!from.includes(r.status))
        throw badRequest(`This request is ${r.status.toLowerCase()} — the action is no longer possible`);
    if (await isBlockedBetween(r.memberId, r.reviewerId))
        throw forbidden("You cannot continue this review");
    return r;
}
reviewRouter.post("/requests/:id/accept", async (req, res) => {
    const reviewer = me(req);
    const r = await transition(String(req.params.id), reviewer.id, "reviewer", ["PENDING"]);
    if (!isEligible(reviewer))
        throw forbidden("Only teachers or verified members can review recitations");
    if (await isBlockedBetween(r.memberId, reviewer.id))
        throw forbidden();
    const profile = await prisma.reviewerProfile.findUnique({ where: { userId: reviewer.id } });
    if ((await activeLoad(reviewer.id)) >= (profile?.maxOpen ?? 5))
        throw badRequest("You have reached your limit of open reviews. Complete some first or raise your limit.");
    const updated = await prisma.recitationRequest.update({ where: { id: r.id }, data: { status: "ACCEPTED", acceptedAt: new Date() }, include: requestInclude });
    await notify({ userId: r.memberId, actorId: reviewer.id, type: "REVIEW_ACCEPTED", entityId: r.id });
    res.json({ request: view(updated) });
});
reviewRouter.post("/requests/:id/decline", async (req, res) => {
    const { reason } = z.object({ reason: z.string().trim().max(500).optional() }).parse(req.body ?? {});
    const r = await transition(String(req.params.id), me(req).id, "reviewer", ["PENDING", "ACCEPTED"]);
    const updated = await prisma.recitationRequest.update({ where: { id: r.id }, data: { status: "DECLINED", declineReason: reason }, include: requestInclude });
    await notify({ userId: r.memberId, actorId: me(req).id, type: "REVIEW_DECLINED", entityId: r.id, data: reason ? { reason } : undefined });
    res.json({ request: view(updated) });
});
reviewRouter.post("/requests/:id/cancel", async (req, res) => {
    const r = await transition(String(req.params.id), me(req).id, "member", ["PENDING", "ACCEPTED"]);
    const updated = await prisma.recitationRequest.update({ where: { id: r.id }, data: { status: "CANCELLED" }, include: requestInclude });
    if (r.status === "ACCEPTED")
        await notify({ userId: r.reviewerId, actorId: me(req).id, type: "REVIEW_CANCELLED", entityId: r.id });
    res.json({ request: view(updated) });
});
reviewRouter.post("/requests/:id/submit", async (req, res) => {
    const member = me(req);
    const input = z
        .object({ recordingUrl: z.string().min(1).max(500), recordingKind: z.enum(["AUDIO", "VIDEO"]), note: z.string().trim().max(1000).optional() })
        .parse(req.body);
    const r = await transition(String(req.params.id), member.id, "member", ["ACCEPTED"]);
    await assertOwnUpload(member.id, input.recordingUrl, [input.recordingKind]);
    const updated = await prisma.recitationRequest.update({
        where: { id: r.id },
        data: { status: "SUBMITTED", recordingUrl: input.recordingUrl, recordingKind: input.recordingKind, memberNote: input.note, submittedAt: new Date() },
        include: requestInclude,
    });
    await notify({ userId: r.reviewerId, actorId: member.id, type: "REVIEW_SUBMITTED", entityId: r.id });
    res.json({ request: view(updated) });
});
const score = z.number().int().min(0).max(10);
reviewRouter.post("/requests/:id/feedback", async (req, res) => {
    const reviewer = me(req);
    const r = await transition(String(req.params.id), reviewer.id, "reviewer", ["SUBMITTED"]);
    const s = getSurah(r.surahNumber);
    // Mistakes must point at an ayah inside the requested range (whole surah if none was given).
    const lo = r.ayahFrom ?? 1;
    const hi = r.ayahFrom ? (r.ayahTo ?? r.ayahFrom) : s.ayahs;
    const input = z
        .object({
        feedbackText: z.string().trim().max(5000).optional(),
        feedbackAudioUrl: z.string().max(500).optional(),
        overall: score,
        memorization: score.optional(),
        tajweed: score.optional(),
        fluency: score.optional(),
        mistakes: z
            .array(z.object({
            ayah: z.number().int().refine((a) => a >= lo && a <= hi, { message: "Ayah is outside the recited range" }),
            type: z.enum(MISTAKE_TYPES),
            note: z.string().trim().max(300).optional(),
        }))
            .max(60)
            .default([]),
    })
        .refine((v) => (v.feedbackText && v.feedbackText.length > 0) || v.feedbackAudioUrl, { message: "Write feedback or record an audio comment" })
        .parse(req.body);
    if (input.feedbackAudioUrl)
        await assertOwnUpload(reviewer.id, input.feedbackAudioUrl, ["AUDIO"]);
    const updated = await prisma.recitationRequest.update({
        where: { id: r.id },
        data: {
            status: "COMPLETED",
            completedAt: new Date(),
            feedbackText: input.feedbackText || null,
            feedbackAudioUrl: input.feedbackAudioUrl ?? null,
            overall: input.overall,
            memorization: input.memorization ?? null,
            tajweed: input.tajweed ?? null,
            fluency: input.fluency ?? null,
            mistakes: [...input.mistakes].sort((a, b) => a.ayah - b.ayah),
        },
        include: requestInclude,
    });
    await notify({ userId: r.memberId, actorId: reviewer.id, type: "REVIEW_COMPLETED", entityId: r.id, data: { overall: input.overall } });
    res.json({ request: view(updated) });
});
reviewRouter.post("/requests/:id/resubmit", async (req, res) => {
    const { note } = z.object({ note: z.string().trim().min(3, "Explain what to improve in the new recording").max(1000) }).parse(req.body);
    const r = await transition(String(req.params.id), me(req).id, "reviewer", ["SUBMITTED"]);
    if (r.attempt >= MAX_ATTEMPTS)
        throw badRequest(`A recording can be redone at most ${MAX_ATTEMPTS - 1} times — please send your feedback`);
    const updated = await prisma.recitationRequest.update({
        where: { id: r.id },
        data: { status: "ACCEPTED", attempt: { increment: 1 }, resubmitNote: note, recordingUrl: null, recordingKind: null, submittedAt: null, acceptedAt: new Date() },
        include: requestInclude,
    });
    await notify({ userId: r.memberId, actorId: me(req).id, type: "REVIEW_RESUBMIT", entityId: r.id, data: { note } });
    res.json({ request: view(updated) });
});
reviewRouter.post("/requests/:id/rate", async (req, res) => {
    const { rating, thanks } = z.object({ rating: z.number().int().min(1).max(5), thanks: z.string().trim().max(500).optional() }).parse(req.body);
    const r = await transition(String(req.params.id), me(req).id, "member", ["COMPLETED"]);
    if (r.memberRating != null)
        throw badRequest("You have already rated this review");
    const updated = await prisma.recitationRequest.update({ where: { id: r.id }, data: { memberRating: rating, memberThanks: thanks }, include: requestInclude });
    await notify({ userId: r.reviewerId, actorId: me(req).id, type: "REVIEW_RATED", entityId: r.id, data: { rating } });
    res.json({ request: view(updated) });
});
/** Counts for badges: requests waiting for the reviewer, and member's requests needing action. */
reviewRouter.get("/summary", async (req, res) => {
    const userId = me(req).id;
    await expireStale();
    const [toAnswer, toReview, toRecord, feedbackReady] = await Promise.all([
        prisma.recitationRequest.count({ where: { reviewerId: userId, status: "PENDING" } }),
        prisma.recitationRequest.count({ where: { reviewerId: userId, status: "SUBMITTED" } }),
        prisma.recitationRequest.count({ where: { memberId: userId, status: "ACCEPTED" } }),
        prisma.recitationRequest.count({ where: { memberId: userId, status: "COMPLETED", memberRating: null } }),
    ]);
    res.json({ reviewer: { toAnswer, toReview }, member: { toRecord, feedbackReady } });
});
//# sourceMappingURL=review.js.map
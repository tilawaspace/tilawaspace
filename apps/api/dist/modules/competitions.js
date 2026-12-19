/**
 * Quran competitions. Anyone can organize one; it is published as a post (type COMPETITION) so it shows in
 * the feeds. People ask to join (or join at once when the organizer allows it), the organizer approves,
 * rejects or removes participants, can limit the number of places and restrict joining to their followers,
 * sets a join deadline, the scope (the whole Quran, some juz' or some surahs), online and/or in person,
 * optional prizes, an automatic reminder N days before, and publishes the results (any number of winners).
 */
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { badRequest, conflict, forbidden, notFound } from "../lib/errors.js";
import { userSummarySelect } from "../lib/serialize.js";
import { me, optionalAuth, requireAuth } from "../middleware/auth.js";
import { notify } from "../lib/notify.js";
import { isBlockedBetween } from "../lib/blocks.js";
import { page, pageParams } from "../lib/http.js";
import { publishNewPost, publishPost } from "../lib/realtime.js";
export const competitionsRouter = Router();
const DAY = 86_400_000;
/** What the feed / post needs about a competition (added to the post include). */
export const competitionInclude = (viewerId) => ({
    _count: { select: { participants: { where: { status: "APPROVED" } } } },
    participants: viewerId ? { where: { userId: viewerId }, select: { status: true } } : false,
    creator: { select: { id: true, followers: viewerId ? { where: { followerId: viewerId }, select: { followerId: true } } : false } },
    winners: { include: { user: { select: userSummarySelect } }, orderBy: { rank: "asc" } },
});
/** Where the competition stands now (same for every viewer). */
export function competitionPhase(c, approved, now = new Date()) {
    if (c.status === "CANCELLED")
        return "CANCELLED";
    if (c.status === "FINISHED")
        return "FINISHED";
    if (now >= c.startsAt)
        return "STARTED";
    if (now > c.joinDeadline)
        return "CLOSED";
    if (c.maxParticipants != null && approved >= c.maxParticipants)
        return "FULL";
    return "OPEN";
}
export function serializeCompetition(c, viewerId) {
    const { _count, participants, creator, winners, reminderSentAt: _r, onlineLink, ...rest } = c;
    const approved = _count.participants;
    const myStatus = Array.isArray(participants) && participants[0] ? participants[0].status : null;
    // The meeting link is private: the organizer and accepted participants only, on the competition page.
    const insider = !!viewerId && (viewerId === c.creatorId || myStatus === "APPROVED");
    return {
        ...rest,
        onlineLink: insider ? onlineLink : null,
        hasOnlineLink: !!onlineLink,
        approvedCount: approved,
        phase: competitionPhase(c, approved),
        myStatus,
        followsCreator: Array.isArray(creator.followers) ? creator.followers.length > 0 : false,
        winners: c.status === "FINISHED" ? winners.map((w) => ({ rank: w.rank, note: w.note, user: w.user })) : [],
    };
}
/** Details an organizer can ask from people who join. */
export const INFO_FIELDS = ["FULL_NAME", "AGE", "COUNTRY", "CITY", "PHONE"];
/** An http(s) link; empty means none. */
const httpUrl = z.string().trim().max(500).transform((v) => v || null)
    .refine((v) => v == null || /^https?:\/\/[^\s]+$/i.test(v), "Enter a full link starting with https://");
const intList = (min, max) => z.array(z.number().int().min(min).max(max)).max(max).transform((a) => [...new Set(a)].sort((x, y) => x - y));
const baseSchema = z.object({
    title: z.string().trim().min(3).max(120),
    description: z.string().trim().max(3000).default(""),
    scope: z.enum(["WHOLE", "JUZ", "SURAHS", "ANY"]).default("WHOLE"),
    juz: intList(1, 30).default([]),
    surahs: intList(1, 114).default([]),
    mode: z.enum(["ONLINE", "IN_PERSON", "BOTH"]).default("ONLINE"),
    location: z.string().trim().max(200).nullish(),
    country: z.string().trim().max(80).nullish(),
    city: z.string().trim().max(80).nullish(),
    mapUrl: httpUrl.nullish(),
    onlineLink: httpUrl.nullish(),
    startsAt: z.coerce.date(),
    joinDeadline: z.coerce.date(),
    maxParticipants: z.number().int().min(1).max(10000).nullish(),
    joinPolicy: z.enum(["OPEN", "APPROVAL"]).default("APPROVAL"),
    followersOnly: z.boolean().default(false),
    ageMin: z.number().int().min(3).max(100).nullish(),
    ageMax: z.number().int().min(3).max(100).nullish(),
    requiredInfo: z.array(z.enum(INFO_FIELDS)).max(INFO_FIELDS.length).transform((a) => [...new Set(a)]).default([]),
    prizes: z.string().trim().max(1000).nullish(),
    reminderDays: z.number().int().min(1).max(30).nullish(),
});
function checkRules(c) {
    if (c.ageMin != null && c.ageMax != null && c.ageMin > c.ageMax)
        throw badRequest("The minimum age is above the maximum age");
    if (c.scope === "JUZ" && !c.juz.length)
        throw badRequest("Choose at least one juz'");
    if (c.scope === "SURAHS" && !c.surahs.length)
        throw badRequest("Choose at least one surah");
    if (c.mode !== "ONLINE" && !c.location?.trim())
        throw badRequest("Add the place of the competition");
    if (c.mode !== "ONLINE" && !c.city?.trim())
        throw badRequest("Add the city of the competition");
    if (c.joinDeadline > c.startsAt)
        throw badRequest("The join deadline must be before the competition starts");
}
/** The place fields that apply to the chosen mode (an online-only competition has no venue, and so on). */
function placeFields(i) {
    const venue = i.mode !== "ONLINE";
    return {
        location: venue ? i.location || null : null,
        country: venue ? i.country || null : null,
        city: venue ? i.city || null : null,
        mapUrl: venue ? i.mapUrl ?? null : null,
        onlineLink: i.mode !== "IN_PERSON" ? i.onlineLink ?? null : null,
    };
}
/** Description line for the feed post: the organizer's text, or a short summary. */
function postText(c) {
    return `${c.title}${c.description ? `\n\n${c.description}` : ""}`.slice(0, 5000);
}
async function loadCompetition(id, viewerId) {
    const c = await prisma.competition.findUnique({ where: { id }, include: competitionInclude(viewerId) });
    if (!c)
        throw notFound("Competition");
    return c;
}
async function ownCompetition(id, userId) {
    const c = await prisma.competition.findUnique({ where: { id } });
    if (!c)
        throw notFound("Competition");
    if (c.creatorId !== userId)
        throw forbidden("Only the organizer can do this");
    return c;
}
async function approvedCount(competitionId) {
    return prisma.competitionParticipant.count({ where: { competitionId, status: "APPROVED" } });
}
/** Everyone taking part (approved) — plus pending requests when [withPending]. */
async function participantIds(competitionId, withPending = false) {
    const rows = await prisma.competitionParticipant.findMany({
        where: { competitionId, status: { in: withPending ? ["APPROVED", "PENDING"] : ["APPROVED"] } },
        select: { userId: true },
    });
    return rows.map((r) => r.userId);
}
async function notifyMany(userIds, actorId, type, c, extra = {}) {
    for (const userId of userIds) {
        await notify({ userId, actorId, type, entityId: c.postId, data: { competitionId: c.id, title: c.title, ...extra } }).catch(() => { });
    }
}
// ── Create / read / edit / cancel ──
competitionsRouter.post("/", requireAuth, async (req, res) => {
    const user = me(req);
    const input = baseSchema.parse(req.body);
    checkRules(input);
    if ((input.ageMin != null || input.ageMax != null) && !input.requiredInfo.includes("AGE"))
        input.requiredInfo.push("AGE");
    if (input.startsAt.getTime() < Date.now() + 60 * 60_000)
        throw badRequest("The competition must start at least an hour from now");
    if (input.joinDeadline.getTime() < Date.now())
        throw badRequest("The join deadline has already passed");
    const c = await prisma.$transaction(async (tx) => {
        const post = await tx.post.create({
            data: { authorId: user.id, type: "COMPETITION", content: postText(input), visibility: "PUBLIC" },
        });
        return tx.competition.create({
            data: {
                ...input,
                ...placeFields(input),
                juz: input.scope === "JUZ" ? input.juz : [],
                surahs: input.scope === "SURAHS" ? input.surahs : [],
                prizes: input.prizes || null,
                postId: post.id,
                creatorId: user.id,
            },
        });
    });
    publishNewPost(c.postId, user.id);
    res.status(201).json({ competition: serializeCompetition(await loadCompetition(c.id, user.id), user.id) });
});
/** Competitions I organize ("created") or take part in ("joined"). */
competitionsRouter.get("/", requireAuth, async (req, res) => {
    const { limit, cursor } = pageParams(req);
    const userId = me(req).id;
    const which = z.enum(["created", "joined"]).default("joined").parse(req.query.mine);
    const rows = await prisma.competition.findMany({
        where: which === "created" ? { creatorId: userId } : { participants: { some: { userId, status: { in: ["APPROVED", "PENDING"] } } } },
        include: competitionInclude(userId),
        orderBy: [{ startsAt: "desc" }, { id: "desc" }],
        take: limit + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    res.json(page(rows.map((r) => serializeCompetition(r, userId)), limit));
});
competitionsRouter.get("/:id", optionalAuth, async (req, res) => {
    const c = await loadCompetition(String(req.params.id), req.user?.id);
    // Hidden or removed post → the competition is not shown either.
    const post = await prisma.post.findUnique({ where: { id: c.postId }, select: { isHidden: true, authorId: true } });
    if (!post || (post.isHidden && post.authorId !== req.user?.id))
        throw notFound("Competition");
    res.json({ competition: serializeCompetition(c, req.user?.id) });
});
competitionsRouter.patch("/:id", requireAuth, async (req, res) => {
    const userId = me(req).id;
    const c = await ownCompetition(String(req.params.id), userId);
    if (c.status !== "OPEN")
        throw badRequest("This competition can no longer be edited");
    const input = baseSchema.partial().parse(req.body);
    const next = { ...c, ...input, juz: input.juz ?? c.juz, surahs: input.surahs ?? c.surahs };
    checkRules(next);
    if ((next.ageMin != null || next.ageMax != null)) {
        const info = input.requiredInfo ?? c.requiredInfo;
        if (!info.includes("AGE"))
            input.requiredInfo = [...info, "AGE"];
    }
    if (input.maxParticipants != null && input.maxParticipants < (await approvedCount(c.id))) {
        throw badRequest("The limit is below the number of approved participants");
    }
    if (input.startsAt && input.startsAt.getTime() !== c.startsAt.getTime() && input.startsAt.getTime() < Date.now()) {
        throw badRequest("The new date has already passed");
    }
    const updated = await prisma.competition.update({
        where: { id: c.id },
        data: {
            ...input,
            ...(input.mode === "ONLINE" ? { location: null, country: null, city: null, mapUrl: null } : {}),
            ...(input.mode === "IN_PERSON" ? { onlineLink: null } : {}),
            ...(input.scope && input.scope !== "JUZ" ? { juz: [] } : {}),
            ...(input.scope && input.scope !== "SURAHS" ? { surahs: [] } : {}),
            ...(input.prizes !== undefined ? { prizes: input.prizes || null } : {}),
            // A new date or reminder setting: the reminder goes out again for the new date.
            ...(input.startsAt || input.reminderDays !== undefined ? { reminderSentAt: null } : {}),
        },
    });
    if (input.title !== undefined || input.description !== undefined) {
        await prisma.post.update({ where: { id: c.postId }, data: { content: postText(updated) } });
    }
    // The date or place changed: tell everyone taking part.
    const changed = (k) => input[k] !== undefined && (input[k] || null) !== (c[k] || null);
    const moved = (input.startsAt && input.startsAt.getTime() !== c.startsAt.getTime()) || (input.mode && input.mode !== c.mode)
        || changed("location") || changed("country") || changed("city") || changed("mapUrl") || changed("onlineLink");
    if (moved)
        await notifyMany(await participantIds(c.id, true), userId, "COMPETITION_UPDATED", updated, { startsAt: updated.startsAt });
    publishPost(c.postId).catch(() => { });
    res.json({ competition: serializeCompetition(await loadCompetition(c.id, userId), userId) });
});
competitionsRouter.post("/:id/cancel", requireAuth, async (req, res) => {
    const userId = me(req).id;
    const c = await ownCompetition(String(req.params.id), userId);
    if (c.status !== "OPEN")
        throw badRequest("This competition is already closed");
    const updated = await prisma.competition.update({ where: { id: c.id }, data: { status: "CANCELLED" } });
    await notifyMany(await participantIds(c.id, true), userId, "COMPETITION_CANCELLED", updated);
    publishPost(c.postId).catch(() => { });
    res.json({ competition: serializeCompetition(await loadCompetition(c.id, userId), userId) });
});
// ── Joining ──
competitionsRouter.post("/:id/join", requireAuth, async (req, res) => {
    const user = me(req);
    const { message, info } = z.object({
        message: z.string().trim().max(300).optional(),
        info: z.record(z.string(), z.union([z.string(), z.number()])).optional(),
    }).parse(req.body ?? {});
    const c = await prisma.competition.findUnique({ where: { id: String(req.params.id) } });
    if (!c)
        throw notFound("Competition");
    if (c.creatorId === user.id)
        throw badRequest("You organize this competition");
    if (c.status === "CANCELLED")
        throw badRequest("This competition was cancelled");
    if (c.status === "FINISHED" || Date.now() >= c.startsAt.getTime())
        throw badRequest("This competition has already started");
    if (Date.now() > c.joinDeadline.getTime())
        throw badRequest("The join deadline has passed");
    if (await isBlockedBetween(user.id, c.creatorId))
        throw forbidden("You can't join this competition");
    if (c.followersOnly) {
        const follows = await prisma.follow.findUnique({ where: { followerId_followingId: { followerId: user.id, followingId: c.creatorId } } });
        if (!follows)
            throw forbidden("Only followers of the organizer can join");
    }
    const existing = await prisma.competitionParticipant.findUnique({ where: { competitionId_userId: { competitionId: c.id, userId: user.id } } });
    if (existing?.status === "APPROVED")
        throw conflict("You are already taking part");
    if (existing?.status === "PENDING")
        throw conflict("Your request is waiting for the organizer");
    if (existing?.status === "REJECTED" || existing?.status === "REMOVED")
        throw forbidden("The organizer did not accept your participation");
    if (c.maxParticipants != null && (await approvedCount(c.id)) >= c.maxParticipants)
        throw badRequest("All places are taken");
    // The details the organizer asked for, and the age range.
    const details = {};
    for (const f of c.requiredInfo) {
        const v = info?.[f];
        const text = typeof v === "number" ? String(v) : (v ?? "").trim();
        if (!text)
            throw badRequest(`Missing: ${f}`);
        if (f === "AGE") {
            const age = Number(text);
            if (!Number.isInteger(age) || age < 3 || age > 120)
                throw badRequest("Enter a valid age");
            if (c.ageMin != null && age < c.ageMin)
                throw badRequest(`This competition is for ages ${c.ageMin}${c.ageMax != null ? `–${c.ageMax}` : "+"}`);
            if (c.ageMax != null && age > c.ageMax)
                throw badRequest(`This competition is for ages ${c.ageMin != null ? `${c.ageMin}–` : "up to "}${c.ageMax}`);
            details[f] = age;
        }
        else
            details[f] = text.slice(0, f === "PHONE" ? 30 : 120);
    }
    const status = c.joinPolicy === "OPEN" ? "APPROVED" : "PENDING";
    await prisma.competitionParticipant.upsert({
        where: { competitionId_userId: { competitionId: c.id, userId: user.id } },
        create: { competitionId: c.id, userId: user.id, status, message: message || null, info: Object.keys(details).length ? details : undefined, decidedAt: status === "APPROVED" ? new Date() : null },
        update: { status, message: message || null, info: Object.keys(details).length ? details : undefined, createdAt: new Date(), decidedAt: status === "APPROVED" ? new Date() : null },
    });
    await notify({ userId: c.creatorId, actorId: user.id, type: status === "APPROVED" ? "COMPETITION_JOINED" : "COMPETITION_REQUEST", entityId: c.postId, data: { competitionId: c.id, title: c.title } }).catch(() => { });
    publishPost(c.postId).catch(() => { });
    res.json({ competition: serializeCompetition(await loadCompetition(c.id, user.id), user.id) });
});
/** Cancel my request, or withdraw before the competition starts. */
competitionsRouter.delete("/:id/join", requireAuth, async (req, res) => {
    const user = me(req);
    const c = await prisma.competition.findUnique({ where: { id: String(req.params.id) } });
    if (!c)
        throw notFound("Competition");
    const p = await prisma.competitionParticipant.findUnique({ where: { competitionId_userId: { competitionId: c.id, userId: user.id } } });
    if (!p || (p.status !== "PENDING" && p.status !== "APPROVED"))
        throw badRequest("You are not taking part");
    if (p.status === "APPROVED" && (c.status !== "OPEN" || Date.now() >= c.startsAt.getTime()))
        throw badRequest("The competition has already started");
    await prisma.competitionParticipant.update({ where: { competitionId_userId: { competitionId: c.id, userId: user.id } }, data: { status: "WITHDRAWN", decidedAt: new Date() } });
    publishPost(c.postId).catch(() => { });
    res.json({ competition: serializeCompetition(await loadCompetition(c.id, user.id), user.id) });
});
// ── Organizer: participants ──
competitionsRouter.get("/:id/participants", requireAuth, async (req, res) => {
    const c = await ownCompetition(String(req.params.id), me(req).id);
    const rows = await prisma.competitionParticipant.findMany({
        where: { competitionId: c.id, status: { in: ["PENDING", "APPROVED", "REJECTED", "REMOVED"] } },
        include: { user: { select: userSummarySelect } },
        orderBy: [{ createdAt: "asc" }],
    });
    res.json({ participants: rows.map((r) => ({ user: r.user, status: r.status, message: r.message, info: r.info ?? null, createdAt: r.createdAt, decidedAt: r.decidedAt })) });
});
competitionsRouter.post("/:id/participants/:userId", requireAuth, async (req, res) => {
    const organizerId = me(req).id;
    const c = await ownCompetition(String(req.params.id), organizerId);
    const { action } = z.object({ action: z.enum(["approve", "reject", "remove"]) }).parse(req.body);
    if (c.status !== "OPEN")
        throw badRequest("This competition is closed");
    const key = { competitionId_userId: { competitionId: c.id, userId: String(req.params.userId) } };
    const p = await prisma.competitionParticipant.findUnique({ where: key });
    if (!p)
        throw notFound("Participant");
    if (action === "approve") {
        if (p.status === "APPROVED")
            return void res.json({ status: p.status });
        if (p.status !== "PENDING" && p.status !== "REJECTED")
            throw badRequest("This person withdrew");
        if (c.maxParticipants != null && (await approvedCount(c.id)) >= c.maxParticipants)
            throw badRequest("All places are taken");
    }
    if (action === "reject" && p.status !== "PENDING")
        throw badRequest("Only pending requests can be declined");
    if (action === "remove" && p.status !== "APPROVED")
        throw badRequest("Only participants can be removed");
    const status = action === "approve" ? "APPROVED" : action === "reject" ? "REJECTED" : "REMOVED";
    await prisma.competitionParticipant.update({ where: key, data: { status, decidedAt: new Date() } });
    await notify({
        userId: p.userId, actorId: organizerId,
        type: action === "approve" ? "COMPETITION_APPROVED" : action === "reject" ? "COMPETITION_DECLINED" : "COMPETITION_REMOVED",
        entityId: c.postId, data: { competitionId: c.id, title: c.title },
    }).catch(() => { });
    publishPost(c.postId).catch(() => { });
    res.json({ status });
});
// ── Results ──
competitionsRouter.put("/:id/results", requireAuth, async (req, res) => {
    const organizerId = me(req).id;
    const c = await ownCompetition(String(req.params.id), organizerId);
    if (c.status === "CANCELLED")
        throw badRequest("This competition was cancelled");
    if (Date.now() < c.startsAt.getTime())
        throw badRequest("Results can be published once the competition has started");
    const { winners } = z.object({
        winners: z.array(z.object({ userId: z.string(), rank: z.number().int().min(1).max(1000), note: z.string().trim().max(200).nullish() })).min(1).max(1000),
    }).parse(req.body);
    const ids = new Set(winners.map((w) => w.userId));
    if (ids.size !== winners.length)
        throw badRequest("Each person can appear once");
    const approved = new Set(await participantIds(c.id));
    if (winners.some((w) => !approved.has(w.userId)))
        throw badRequest("Winners must be approved participants");
    const first = c.status !== "FINISHED";
    await prisma.$transaction([
        prisma.competitionWinner.deleteMany({ where: { competitionId: c.id } }),
        prisma.competitionWinner.createMany({ data: winners.map((w) => ({ competitionId: c.id, userId: w.userId, rank: w.rank, note: w.note || null })) }),
        prisma.competition.update({ where: { id: c.id }, data: { status: "FINISHED", resultsPublishedAt: new Date() } }),
    ]);
    if (first) {
        const winnerIds = new Set(winners.map((w) => w.userId));
        await notifyMany([...winnerIds], organizerId, "COMPETITION_WON", c);
        await notifyMany([...approved].filter((id) => !winnerIds.has(id)), organizerId, "COMPETITION_RESULTS", c);
    }
    publishPost(c.postId).catch(() => { });
    res.json({ competition: serializeCompetition(await loadCompetition(c.id, organizerId), organizerId) });
});
// ── Reminders (scheduler) ──
/** Sends "the competition is in N days" to everyone taking part, once per competition date. */
export async function runCompetitionReminders(now = new Date()) {
    const due = await prisma.competition.findMany({
        where: { status: "OPEN", reminderDays: { not: null }, reminderSentAt: null, startsAt: { gt: now } },
        select: { id: true, postId: true, title: true, creatorId: true, startsAt: true, reminderDays: true },
        take: 200,
    });
    for (const c of due) {
        if (c.startsAt.getTime() - (c.reminderDays ?? 0) * DAY > now.getTime())
            continue;
        // Claim it first so two servers never send it twice.
        const claimed = await prisma.competition.updateMany({ where: { id: c.id, reminderSentAt: null }, data: { reminderSentAt: now } });
        if (!claimed.count)
            continue;
        const days = Math.max(1, Math.round((c.startsAt.getTime() - now.getTime()) / DAY));
        await notifyMany(await participantIds(c.id), c.creatorId, "COMPETITION_REMINDER", c, { startsAt: c.startsAt, days });
        // The organizer gets the same reminder (as a system notice).
        await notify({ userId: c.creatorId, type: "COMPETITION_REMINDER", entityId: c.postId, data: { competitionId: c.id, title: c.title, startsAt: c.startsAt, days, organizer: true } }).catch(() => { });
    }
}
//# sourceMappingURL=competitions.js.map
import { Router } from "express";
import { verifyGoogleIdToken } from "../lib/google.js";
import { z } from "zod";
import rateLimit from "express-rate-limit";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma.js";
import { badRequest, HttpError, notFound } from "../lib/errors.js";
import { userSummarySelect } from "../lib/serialize.js";
import { me, requireAuth } from "../middleware/auth.js";
import { notify } from "../lib/notify.js";
import { verifyPassword } from "../lib/auth.js";
import { config } from "../config.js";
import { SURAHS } from "../data/surahs.js";
import { buildMonthlyReport } from "./workspace.js";
/**
 * Kids section (أطفالي). Children are profiles owned by a parent account — they never have
 * a login, public profile or messaging. The parent:
 *  - manages child profiles and a memorized-surahs checklist,
 *  - follows teachers/institutions that linked the child (guardian invitations),
 *  - unlocks "kids mode" games; game results earn stars, streaks and badges.
 * Every route verifies the child belongs to the signed-in parent (otherwise 404).
 */
export const kidsRouter = Router();
kidsRouter.use(requireAuth);
export const MAX_CHILDREN = 10;
/** Quran games use surah names, order, numbers and ayah counts only — never Quran text. */
export const QURAN_GAMES = ["SURAH_ORDER", "AYAH_COUNT", "NEXT_SURAH", "MEMORY_MATCH"];
/** Fun & learning games: Arabic letters, numbers, patterns, categories, visual memory, good manners. */
export const FUN_GAMES = ["LETTERS", "COUNTING", "PATTERNS", "ODD_ONE_OUT", "SEQUENCE", "MANNERS"];
export const GAMES = [...QURAN_GAMES, ...FUN_GAMES];
// Picture ids (illustrations drawn by the client). The last four are legacy ids kept valid for existing profiles.
const AVATARS = [
    "mosque", "kaaba", "aqsa", "mushaf", "moon", "lantern", "minaret", "tasbih", "prayermat", "palm", "dates", "qalam",
    "star", "flower", "sun", "tree", "rainbow", "rocket",
    "book", "bird", "fish", "cat",
];
const thisYear = () => new Date().getUTCFullYear();
const childSchema = z.object({
    name: z.string().trim().min(1, "Enter the child's first name").max(40),
    birthYear: z.number().int().min(thisYear() - 17, "Kids section is for children under 18").max(thisYear()).nullable().optional(),
    gender: z.enum(["MALE", "FEMALE"]).nullable().optional(),
    avatar: z.enum(AVATARS).optional(),
    photoUrl: z.string().url().max(500).nullable().optional(),
    goal: z.string().trim().max(200).nullable().optional(),
});
async function ownChild(parentId, id) {
    const c = await prisma.childProfile.findFirst({ where: { id, parentId } });
    if (!c)
        throw notFound("Child");
    return c;
}
/** Stars, streak (consecutive days with at least one game) and earned badges. */
export async function rewardsFor(childId) {
    const [games, memorized] = await Promise.all([
        prisma.gameResult.findMany({ where: { childId }, select: { stars: true, createdAt: true, game: true }, orderBy: { createdAt: "desc" } }),
        prisma.childSurah.count({ where: { childId, status: "MEMORIZED" } }),
    ]);
    const totalStars = games.reduce((s, g) => s + g.stars, 0) + memorized * 5;
    const days = new Set(games.map((g) => g.createdAt.toISOString().slice(0, 10)));
    let streak = 0;
    const d = new Date();
    // A streak is still alive if today has no game yet but yesterday did.
    if (!days.has(d.toISOString().slice(0, 10)))
        d.setUTCDate(d.getUTCDate() - 1);
    while (days.has(d.toISOString().slice(0, 10))) {
        streak++;
        d.setUTCDate(d.getUTCDate() - 1);
    }
    const perfect = games.filter((g) => g.stars === 3).length;
    const kinds = new Set(games.map((g) => g.game));
    const badges = [
        { id: "FIRST_GAME", earned: games.length >= 1 },
        { id: "ALL_GAMES", earned: QURAN_GAMES.every((g) => kinds.has(g)) },
        { id: "BRIGHT_MIND", earned: FUN_GAMES.every((g) => kinds.has(g)) },
        { id: "PERFECT_5", earned: perfect >= 5 },
        { id: "STREAK_3", earned: streak >= 3 },
        { id: "STREAK_7", earned: streak >= 7 },
        { id: "SURAH_1", earned: memorized >= 1 },
        { id: "SURAH_10", earned: memorized >= 10 },
        { id: "JUZ_AMMA", earned: (await prisma.childSurah.count({ where: { childId, status: "MEMORIZED", surahNumber: { gte: 78 } } })) >= 37 },
        { id: "HAFIZ", earned: memorized >= 114 },
    ];
    return { totalStars, streak, gamesPlayed: games.length, memorized, badges };
}
const publicChild = (c) => ({ ...c, age: c.birthYear ? thisYear() - c.birthYear : null });
// ── Children ──
kidsRouter.get("/children", async (req, res) => {
    const children = await prisma.childProfile.findMany({ where: { parentId: me(req).id }, orderBy: { createdAt: "asc" } });
    const withStats = await Promise.all(children.map(async (c) => {
        const [rewards, teachers] = await Promise.all([
            rewardsFor(c.id),
            prisma.enrollment.count({ where: { childId: c.id, guardianUserId: me(req).id, guardianStatus: "LINKED", status: "ACTIVE" } }),
        ]);
        return { ...publicChild(c), rewards, activeTeachers: teachers };
    }));
    res.json({ children: withStats });
});
kidsRouter.post("/children", async (req, res) => {
    const data = childSchema.parse(req.body);
    const parentId = me(req).id;
    if ((await prisma.childProfile.count({ where: { parentId } })) >= MAX_CHILDREN)
        throw badRequest(`You can add up to ${MAX_CHILDREN} children`);
    const child = await prisma.childProfile.create({ data: { ...data, parentId } });
    res.status(201).json({ child: publicChild(child) });
});
kidsRouter.get("/children/:id", async (req, res) => {
    const c = await ownChild(me(req).id, String(req.params.id));
    res.json({ child: publicChild(c), rewards: await rewardsFor(c.id) });
});
kidsRouter.patch("/children/:id", async (req, res) => {
    const c = await ownChild(me(req).id, String(req.params.id));
    const data = childSchema.partial().parse(req.body);
    res.json({ child: publicChild(await prisma.childProfile.update({ where: { id: c.id }, data })) });
});
/** Deleting a child unlinks (but never deletes) the teachers' enrollment records. */
kidsRouter.delete("/children/:id", async (req, res) => {
    const c = await ownChild(me(req).id, String(req.params.id));
    await prisma.$transaction([
        prisma.enrollment.updateMany({ where: { childId: c.id }, data: { childId: null, guardianUserId: null, guardianStatus: "NONE" } }),
        prisma.childProfile.delete({ where: { id: c.id } }),
    ]);
    res.status(204).end();
});
// ── Progress with teachers ──
kidsRouter.get("/children/:id/overview", async (req, res) => {
    const parentId = me(req).id;
    const c = await ownChild(parentId, String(req.params.id));
    const monthStart = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1));
    const enrollments = await prisma.enrollment.findMany({
        where: { childId: c.id, guardianUserId: parentId, guardianStatus: "LINKED" },
        include: {
            teacher: { select: { ...userSummarySelect, isBanned: true } },
            group: { select: { id: true, name: true } },
            assessments: { orderBy: { date: "desc" }, take: 5 },
            progress: { orderBy: { date: "desc" }, take: 10 },
            certificates: { where: { revoked: false }, orderBy: { issuedAt: "desc" } },
            attendance: { where: { lesson: { startsAt: { gte: monthStart } } }, select: { status: true } },
            studentOfMonth: { orderBy: { month: "desc" }, take: 3 },
        },
        orderBy: { createdAt: "asc" },
    });
    const now = new Date();
    const result = await Promise.all(enrollments
        .filter((e) => !e.teacher.isBanned)
        .map(async (e) => {
        const lessons = e.status === "ACTIVE"
            ? await prisma.lesson.findMany({
                where: { teacherId: e.teacherId, status: { not: "CANCELLED" }, startsAt: { gte: now }, OR: [{ enrollmentId: e.id }, ...(e.groupId ? [{ groupId: e.groupId }] : [])] },
                orderBy: { startsAt: "asc" },
                take: 5,
            })
            : [];
        const counts = { PRESENT: 0, ABSENT: 0, LATE: 0, EXCUSED: 0 };
        for (const a of e.attendance)
            counts[a.status]++;
        const total = e.attendance.length;
        // Never expose the teacher's private notes or the guardian contact details to parents.
        const { privateNotes: _n, guardianContact: _gc, attendance: _a, teacher, ...rest } = e;
        const { isBanned: _b, ...teacherSummary } = teacher;
        return {
            ...rest,
            teacher: teacherSummary,
            upcomingLessons: lessons,
            attendanceThisMonth: { ...counts, total, rate: total ? Math.round(((counts.PRESENT + counts.LATE) / total) * 100) : null },
        };
    }));
    res.json({ child: publicChild(c), enrollments: result, rewards: await rewardsFor(c.id) });
});
kidsRouter.get("/children/:id/enrollments/:eid/reports/:month", async (req, res) => {
    const parentId = me(req).id;
    const c = await ownChild(parentId, String(req.params.id));
    const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).parse(req.params.month);
    const e = await prisma.enrollment.findFirst({ where: { id: String(req.params.eid), childId: c.id, guardianUserId: parentId, guardianStatus: "LINKED" } });
    if (!e)
        throw notFound("Enrollment");
    res.json({ report: await buildMonthlyReport(e.id, month) });
});
/** Parent stops following a teacher's record for this child (the teacher keeps the record). */
kidsRouter.delete("/children/:id/enrollments/:eid", async (req, res) => {
    const parentId = me(req).id;
    const c = await ownChild(parentId, String(req.params.id));
    const e = await prisma.enrollment.findFirst({ where: { id: String(req.params.eid), childId: c.id, guardianUserId: parentId } });
    if (!e)
        throw notFound("Enrollment");
    await prisma.enrollment.update({ where: { id: e.id }, data: { childId: null, guardianUserId: null, guardianStatus: "NONE" } });
    await notify({ userId: e.teacherId, actorId: parentId, type: "GUARDIAN_UNLINKED", entityId: e.id, data: { studentName: e.studentName } });
    res.status(204).end();
});
// ── Guardian invitations from teachers ──
kidsRouter.get("/invitations", async (req, res) => {
    const items = await prisma.enrollment.findMany({
        where: { guardianUserId: me(req).id, guardianStatus: "INVITED", status: { in: ["ACTIVE", "INVITED"] }, teacher: { isBanned: false } },
        select: { id: true, studentName: true, guardianInvitedAt: true, teacher: { select: userSummarySelect }, group: { select: { name: true } } },
        orderBy: { guardianInvitedAt: "desc" },
    });
    res.json({ invitations: items });
});
kidsRouter.post("/invitations/:enrollmentId/respond", async (req, res) => {
    const parent = me(req);
    const input = z
        .object({ accept: z.boolean(), childId: z.string().optional(), newChild: childSchema.optional() })
        .refine((v) => !v.accept || !!v.childId !== !!v.newChild, { message: "Choose an existing child or add a new one" })
        .parse(req.body);
    const e = await prisma.enrollment.findFirst({
        where: { id: String(req.params.enrollmentId), guardianUserId: parent.id, guardianStatus: "INVITED", teacher: { isBanned: false } },
    });
    if (!e)
        throw notFound("Invitation");
    if (!input.accept) {
        await prisma.enrollment.update({ where: { id: e.id }, data: { guardianStatus: "DECLINED", guardianUserId: null } });
        await notify({ userId: e.teacherId, actorId: parent.id, type: "GUARDIAN_DECLINED", entityId: e.id, data: { studentName: e.studentName } });
        res.json({ linked: false });
        return;
    }
    let childId = input.childId;
    if (childId)
        await ownChild(parent.id, childId);
    else {
        if ((await prisma.childProfile.count({ where: { parentId: parent.id } })) >= MAX_CHILDREN)
            throw badRequest(`You can add up to ${MAX_CHILDREN} children`);
        childId = (await prisma.childProfile.create({ data: { ...input.newChild, parentId: parent.id } })).id;
    }
    // One child cannot be linked twice to the same teacher.
    const dup = await prisma.enrollment.findFirst({ where: { childId, teacherId: e.teacherId, guardianStatus: "LINKED", status: { not: "REMOVED" }, id: { not: e.id } } });
    if (dup)
        throw badRequest("This child is already linked with this teacher");
    await prisma.enrollment.update({ where: { id: e.id }, data: { childId, guardianStatus: "LINKED" } });
    await notify({ userId: e.teacherId, actorId: parent.id, type: "GUARDIAN_LINKED", entityId: e.id, data: { studentName: e.studentName } });
    res.json({ linked: true, childId });
});
// ── Memorized surahs (parent-managed checklist) ──
kidsRouter.get("/children/:id/surahs", async (req, res) => {
    const c = await ownChild(me(req).id, String(req.params.id));
    const rows = await prisma.childSurah.findMany({ where: { childId: c.id } });
    res.json({ surahs: rows.map((r) => ({ surahNumber: r.surahNumber, status: r.status })) });
});
kidsRouter.put("/children/:id/surahs/:n", async (req, res) => {
    const c = await ownChild(me(req).id, String(req.params.id));
    const n = z.coerce.number().int().min(1).max(114).parse(req.params.n);
    const { status } = z.object({ status: z.enum(["LEARNING", "MEMORIZED"]).nullable() }).parse(req.body);
    if (status === null)
        await prisma.childSurah.deleteMany({ where: { childId: c.id, surahNumber: n } });
    else
        await prisma.childSurah.upsert({ where: { childId_surahNumber: { childId: c.id, surahNumber: n } }, create: { childId: c.id, surahNumber: n, status }, update: { status } });
    res.json({ surahNumber: n, status, rewards: await rewardsFor(c.id) });
});
// ── Games ──
/** Stars are always computed on the server from the score. */
export const starsFor = (score, total) => {
    const pct = total ? score / total : 0;
    return pct >= 0.9 ? 3 : pct >= 0.6 ? 2 : pct >= 0.3 ? 1 : 0;
};
const gameLimiter = rateLimit({ windowMs: 60_000, limit: config.isTest ? 10_000 : 30, keyGenerator: (req) => req.user?.id ?? "anon", standardHeaders: true, legacyHeaders: false, message: { error: { code: "RATE_LIMITED", message: "Too many requests, please try again later." } } });
kidsRouter.post("/children/:id/games", gameLimiter, async (req, res) => {
    const c = await ownChild(me(req).id, String(req.params.id));
    const { game, score, total } = z
        .object({ game: z.enum(GAMES), total: z.number().int().min(1).max(50), score: z.number().int().min(0).max(50) })
        .refine((v) => v.score <= v.total, { message: "Score cannot exceed total" })
        .parse(req.body);
    const before = await rewardsFor(c.id);
    const stars = starsFor(score, total);
    await prisma.gameResult.create({ data: { childId: c.id, game, score, total, stars } });
    const after = await rewardsFor(c.id);
    const newBadges = after.badges.filter((b) => b.earned && !before.badges.find((x) => x.id === b.id)?.earned).map((b) => b.id);
    res.status(201).json({ stars, rewards: after, newBadges });
});
kidsRouter.get("/children/:id/games", async (req, res) => {
    const c = await ownChild(me(req).id, String(req.params.id));
    const recent = await prisma.gameResult.findMany({ where: { childId: c.id }, orderBy: { createdAt: "desc" }, take: 20 });
    res.json({ recent });
});
// ── Kids-mode PIN ──
kidsRouter.get("/pin", async (req, res) => {
    const u = me(req);
    // How the parent can prove it is them when changing a forgotten PIN.
    res.json({ hasPin: !!u.kidsPinHash, passwordSet: u.passwordSet, google: !!u.googleUid });
});
kidsRouter.put("/pin", async (req, res) => {
    const user = me(req);
    const { pin, currentPin, password, googleIdToken } = z
        .object({
        pin: z.string().regex(/^\d{4}$/, "The PIN must be 4 digits"),
        currentPin: z.string().max(6).optional(),
        password: z.string().optional(),
        googleIdToken: z.string().max(4096).optional(),
    })
        .parse(req.body);
    // Changing an existing PIN needs proof that it's the parent (a child could otherwise reset it): the current
    // PIN; or, if it's forgotten, the account password — or, for accounts that sign in with Google (no password),
    // signing in with that same Google account again.
    if (user.kidsPinHash) {
        let ok = !!currentPin && (await bcrypt.compare(currentPin, user.kidsPinHash));
        if (!ok && password && user.passwordSet)
            ok = await verifyPassword(password, user.passwordHash);
        if (!ok && googleIdToken && user.googleUid)
            ok = (await verifyGoogleIdToken(googleIdToken)).uid === user.googleUid;
        if (!ok)
            throw badRequest(user.passwordSet ? "Enter the current PIN (or your account password)" : "Enter the current PIN (or confirm with Google)");
    }
    await prisma.user.update({ where: { id: user.id }, data: { kidsPinHash: await bcrypt.hash(pin, config.isTest ? 4 : 10) } });
    res.json({ hasPin: true });
});
const pinLimiter = rateLimit({
    windowMs: 15 * 60_000,
    limit: config.isTest ? 5 : 5,
    keyGenerator: (req) => req.user?.id ?? "anon",
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: { code: "RATE_LIMITED", message: "Too many wrong attempts. Try again in 15 minutes, or sign in again with your password." } },
});
kidsRouter.post("/pin/verify", pinLimiter, async (req, res) => {
    const user = me(req);
    const { pin } = z.object({ pin: z.string().max(6) }).parse(req.body);
    if (!user.kidsPinHash)
        throw badRequest("No PIN set");
    if (!(await bcrypt.compare(pin, user.kidsPinHash)))
        throw new HttpError(400, "Wrong PIN", "WRONG_PIN");
    res.json({ ok: true });
});
// ─────────────── Parent certificates ───────────────
const PARENT_CERT_TYPES = ["MEMORIZATION", "ACHIEVEMENT", "COMMITMENT", "LEVEL_COMPLETION"];
const SURAH_RANGES = [
    { from: 78, to: 114 }, { from: 67, to: 77 }, { from: 58, to: 66 },
    { from: 46, to: 57 }, { from: 30, to: 45 }, { from: 10, to: 29 }, { from: 1, to: 9 },
];
kidsRouter.post("/:id/certificates", async (req, res) => {
    const parentId = me(req).id;
    const c = await ownChild(parentId, String(req.params.id));
    const input = z
        .object({
        type: z.enum(PARENT_CERT_TYPES),
        title: z.string().trim().min(1).max(160),
        description: z.string().trim().min(1).max(1000),
    })
        .parse(req.body);
    if (input.type === "MEMORIZATION" || input.type === "LEVEL_COMPLETION") {
        const rows = await prisma.childSurah.findMany({ where: { childId: c.id, status: "MEMORIZED" } });
        const mem = new Set(rows.map((r) => r.surahNumber));
        const hasCompletedRange = SURAH_RANGES.some((r) => { for (let n = r.from; n <= r.to; n++)
            if (!mem.has(n))
                return false; return true; });
        if (!hasCompletedRange)
            throw badRequest("Child has not completed memorization of any juz yet");
    }
    const refNumber = `TS-${new Date().getFullYear()}-${(await import("crypto")).randomBytes(4).toString("hex").toUpperCase()}`;
    const certificate = await prisma.certificate.create({
        data: { refNumber, issuerId: parentId, recipientName: c.name, type: input.type, title: input.title, description: input.description },
    });
    res.status(201).json({ certificate });
});
kidsRouter.get("/:id/certificates", async (req, res) => {
    const parentId = me(req).id;
    const c = await ownChild(parentId, String(req.params.id));
    const certificates = await prisma.certificate.findMany({
        where: { issuerId: parentId, recipientName: c.name, enrollmentId: null },
        orderBy: { issuedAt: "desc" },
    });
    res.json({ certificates });
});
export const JUZ_AMMA = SURAHS.filter((s) => s.number >= 78);
//# sourceMappingURL=kids.js.map
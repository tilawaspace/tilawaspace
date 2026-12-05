import { Router } from "express";
import { z } from "zod";
import crypto from "node:crypto";
import { prisma } from "../lib/prisma.js";
import { badRequest, forbidden, notFound } from "../lib/errors.js";
import { userSummarySelect } from "../lib/serialize.js";
import { me, requireAuth, requireTeacher } from "../middleware/auth.js";
import { notify } from "../lib/notify.js";
import { getSurah, validateReference } from "../data/surahs.js";
import { isBlockedBetween } from "../lib/blocks.js";
/**
 * Teacher workspace (README §5). Every route is scoped to the authenticated teacher:
 * a teacher can only ever read or modify their own students, groups and lessons.
 */
export const workspaceRouter = Router();
workspaceRouter.use(requireAuth, requireTeacher);
/**
 * Notify everyone on the student's side: the student's own account and/or a linked parent.
 * Parent notifications carry the childId so they open the child's page in the Kids section.
 */
export async function notifyStudentSide(rows, opts) {
    const jobs = [];
    for (const e of rows) {
        if (e.studentId)
            jobs.push(notify({ ...opts, userId: e.studentId }));
        if (e.guardianStatus === "LINKED" && e.guardianUserId)
            jobs.push(notify({ ...opts, userId: e.guardianUserId, data: { ...opts.data, childId: e.childId, studentName: e.studentName } }));
    }
    await Promise.all(jobs);
}
async function ownEnrollment(teacherId, id) {
    const e = await prisma.enrollment.findFirst({ where: { id, teacherId } });
    if (!e)
        throw notFound("Student");
    return e;
}
async function ownLesson(teacherId, id) {
    const l = await prisma.lesson.findFirst({ where: { id, teacherId } });
    if (!l)
        throw notFound("Lesson");
    return l;
}
async function ownGroup(teacherId, id) {
    const g = await prisma.studentGroup.findFirst({ where: { id, teacherId } });
    if (!g)
        throw notFound("Group");
    return g;
}
const monthRange = (month) => {
    const [y, m] = month.split("-").map(Number);
    return { gte: new Date(Date.UTC(y, m - 1, 1)), lt: new Date(Date.UTC(y, m, 1)) };
};
const currentMonth = () => new Date().toISOString().slice(0, 7);
const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Month must be YYYY-MM");
// ── Dashboard ──
workspaceRouter.get("/dashboard", async (req, res) => {
    const teacherId = me(req).id;
    const now = new Date();
    const month = monthRange(currentMonth());
    const [total, active, pending, upcoming, attendance, recentAssessments, groups, studentOfMonth] = await Promise.all([
        prisma.enrollment.count({ where: { teacherId, status: { in: ["ACTIVE", "INVITED"] } } }),
        prisma.enrollment.count({ where: { teacherId, status: "ACTIVE" } }),
        prisma.enrollment.count({ where: { teacherId, status: "INVITED" } }),
        prisma.lesson.findMany({
            where: { teacherId, status: "SCHEDULED", startsAt: { gte: now } },
            include: { group: true, enrollment: { select: { id: true, studentName: true } } },
            orderBy: { startsAt: "asc" },
            take: 5,
        }),
        prisma.attendance.groupBy({
            by: ["status"],
            where: { lesson: { teacherId, startsAt: month } },
            _count: true,
        }),
        prisma.assessment.findMany({
            where: { enrollment: { teacherId } },
            include: { enrollment: { select: { id: true, studentName: true } } },
            orderBy: { date: "desc" },
            take: 5,
        }),
        prisma.studentGroup.count({ where: { teacherId } }),
        prisma.studentOfMonth.findUnique({
            where: { teacherId_month: { teacherId, month: currentMonth() } },
            include: { enrollment: { select: { id: true, studentName: true } } },
        }),
    ]);
    const att = Object.fromEntries(attendance.map((a) => [a.status, a._count]));
    const attTotal = attendance.reduce((s, a) => s + a._count, 0);
    const attended = (att.PRESENT ?? 0) + (att.LATE ?? 0);
    res.json({
        students: { total, active, pending },
        groups,
        upcomingLessons: upcoming,
        attendanceThisMonth: { ...att, total: attTotal, rate: attTotal ? Math.round((attended / attTotal) * 100) : null },
        recentAssessments,
        studentOfMonth,
    });
});
// ── Groups ──
const groupSchema = z.object({ name: z.string().trim().min(1).max(100), description: z.string().max(1000).nullish() });
workspaceRouter.get("/groups", async (req, res) => {
    const groups = await prisma.studentGroup.findMany({
        where: { teacherId: me(req).id },
        include: { _count: { select: { enrollments: { where: { status: "ACTIVE" } } } } },
        orderBy: { name: "asc" },
    });
    res.json({ groups });
});
workspaceRouter.post("/groups", async (req, res) => {
    const group = await prisma.studentGroup.create({ data: { ...groupSchema.parse(req.body), teacherId: me(req).id } });
    res.status(201).json({ group });
});
workspaceRouter.patch("/groups/:id", async (req, res) => {
    const g = await ownGroup(me(req).id, String(req.params.id));
    const group = await prisma.studentGroup.update({ where: { id: g.id }, data: groupSchema.partial().parse(req.body) });
    res.json({ group });
});
workspaceRouter.delete("/groups/:id", async (req, res) => {
    const g = await ownGroup(me(req).id, String(req.params.id));
    await prisma.studentGroup.delete({ where: { id: g.id } });
    res.status(204).end();
});
// ── Students ──
workspaceRouter.get("/students", async (req, res) => {
    const f = z
        .object({
        status: z.enum(["INVITED", "ACTIVE", "DECLINED", "REMOVED"]).optional(),
        groupId: z.string().optional(),
        q: z.string().optional(),
    })
        .parse(req.query);
    const where = { teacherId: me(req).id };
    where.status = f.status ?? { in: ["ACTIVE", "INVITED"] };
    if (f.groupId)
        where.groupId = f.groupId;
    if (f.q)
        where.studentName = { contains: f.q, mode: "insensitive" };
    const students = await prisma.enrollment.findMany({
        where,
        include: { student: { select: userSummarySelect }, guardianUser: { select: userSummarySelect }, group: true },
        orderBy: { studentName: "asc" },
    });
    res.json({ students });
});
const studentSchema = z.object({
    studentName: z.string().trim().min(1).max(120),
    guardianName: z.string().max(120).nullish(),
    guardianContact: z.string().max(200).nullish(),
    groupId: z.string().nullish(),
    memorizationTarget: z.string().max(500).nullish(),
    privateNotes: z.string().max(5000).nullish(),
});
/**
 * Add a student. With `username`, an invitation is sent to that Tilawa member
 * (they must accept). Without it, an offline student record is created.
 */
workspaceRouter.post("/students", async (req, res) => {
    const teacherId = me(req).id;
    const input = studentSchema
        .extend({ username: z.string().optional(), studentName: z.string().trim().max(120).optional(), guardianUsername: z.string().optional() })
        .parse(req.body);
    if (input.username && input.guardianUsername)
        throw badRequest("Invite either the student's own account or their parent, not both");
    if (input.groupId)
        await ownGroup(teacherId, input.groupId);
    if (input.username) {
        const student = await prisma.user.findUnique({ where: { username: input.username.toLowerCase() } });
        if (!student)
            throw notFound("Member");
        if (student.id === teacherId)
            throw badRequest("You cannot add yourself as a student");
        const existing = await prisma.enrollment.findFirst({
            where: { teacherId, studentId: student.id, status: { in: ["ACTIVE", "INVITED"] } },
        });
        if (existing)
            throw badRequest("This member is already your student or has a pending invitation");
        const { username: _u, ...rest } = input;
        const enrollment = await prisma.enrollment.create({
            data: { ...rest, studentName: input.studentName || student.displayName, teacherId, studentId: student.id, status: "INVITED" },
            include: { student: { select: userSummarySelect }, guardianUser: { select: userSummarySelect }, group: true },
        });
        await notify({ userId: student.id, actorId: teacherId, type: "INVITATION", entityId: enrollment.id });
        res.status(201).json({ student: enrollment });
        return;
    }
    if (!input.studentName)
        throw badRequest("studentName is required for an offline student");
    const guardian = input.guardianUsername ? await resolveGuardian(teacherId, input.guardianUsername, null) : null;
    const { username: _u, guardianUsername: _g, ...rest } = input;
    const enrollment = await prisma.enrollment.create({
        data: {
            ...rest, studentName: input.studentName, teacherId, status: "ACTIVE", joinedAt: new Date(),
            ...(guardian ? { guardianUserId: guardian.id, guardianStatus: "INVITED", guardianInvitedAt: new Date() } : {}),
        },
        include: { group: true, guardianUser: { select: userSummarySelect } },
    });
    if (guardian)
        await notify({ userId: guardian.id, actorId: teacherId, type: "GUARDIAN_INVITATION", entityId: enrollment.id, data: { studentName: enrollment.studentName } });
    res.status(201).json({ student: enrollment });
});
workspaceRouter.get("/students/:id", async (req, res) => {
    const e = await ownEnrollment(me(req).id, String(req.params.id));
    const student = await prisma.enrollment.findUniqueOrThrow({
        where: { id: e.id },
        include: {
            student: { select: userSummarySelect }, guardianUser: { select: userSummarySelect },
            group: true,
            assessments: { orderBy: { date: "desc" }, take: 50 },
            progress: { orderBy: { date: "desc" }, take: 100 },
            attendance: { include: { lesson: { select: { id: true, title: true, startsAt: true } } }, orderBy: { createdAt: "desc" }, take: 50 },
            certificates: { orderBy: { issuedAt: "desc" } },
            studentOfMonth: { orderBy: { month: "desc" } },
        },
    });
    res.json({ student });
});
workspaceRouter.patch("/students/:id", async (req, res) => {
    const teacherId = me(req).id;
    const e = await ownEnrollment(teacherId, String(req.params.id));
    const data = studentSchema.partial().extend({ status: z.enum(["ACTIVE", "REMOVED"]).optional() }).parse(req.body);
    if (data.groupId)
        await ownGroup(teacherId, data.groupId);
    if (data.status === "ACTIVE" && e.studentId && e.status !== "ACTIVE")
        throw badRequest("A member must accept the invitation themselves");
    const student = await prisma.enrollment.update({ where: { id: e.id }, data, include: { group: true, student: { select: userSummarySelect }, guardianUser: { select: userSummarySelect } } });
    res.json({ student });
});
/** Validate a parent account a teacher wants to invite to follow a student. */
async function resolveGuardian(teacherId, username, studentId) {
    const g = await prisma.user.findUnique({ where: { username: username.trim().toLowerCase().replace(/^@/, "") } });
    if (!g || g.isBanned)
        throw notFound("Member");
    if (g.id === teacherId)
        throw badRequest("You cannot invite yourself as the parent");
    if (studentId && g.id === studentId)
        throw badRequest("The student cannot be their own parent");
    if (g.accountType === "INSTITUTION")
        throw badRequest("Invite a personal (parent) account");
    if (await isBlockedBetween(teacherId, g.id))
        throw notFound("Member");
    return g;
}
/** Invite a parent to follow this student's progress from their Kids section. */
workspaceRouter.post("/students/:id/guardian", async (req, res) => {
    const teacherId = me(req).id;
    const e = await ownEnrollment(teacherId, String(req.params.id));
    const { username } = z.object({ username: z.string().trim().min(1) }).parse(req.body);
    if (e.status === "REMOVED" || e.status === "DECLINED")
        throw badRequest("This student is no longer active");
    if (e.guardianStatus === "LINKED")
        throw badRequest("A parent is already following this student. Remove them first.");
    const g = await resolveGuardian(teacherId, username, e.studentId);
    const student = await prisma.enrollment.update({
        where: { id: e.id },
        data: { guardianUserId: g.id, guardianStatus: "INVITED", guardianInvitedAt: new Date(), childId: null },
        include: { group: true, student: { select: userSummarySelect }, guardianUser: { select: userSummarySelect } },
    });
    await notify({ userId: g.id, actorId: teacherId, type: "GUARDIAN_INVITATION", entityId: e.id, data: { studentName: e.studentName } });
    res.json({ student });
});
workspaceRouter.delete("/students/:id/guardian", async (req, res) => {
    const e = await ownEnrollment(me(req).id, String(req.params.id));
    await prisma.enrollment.update({ where: { id: e.id }, data: { guardianUserId: null, guardianStatus: "NONE", childId: null, guardianInvitedAt: null } });
    res.status(204).end();
});
workspaceRouter.delete("/students/:id", async (req, res) => {
    const e = await ownEnrollment(me(req).id, String(req.params.id));
    await prisma.enrollment.update({ where: { id: e.id }, data: { status: "REMOVED" } });
    res.status(204).end();
});
// ── Progress & assessments ──
const progressSchema = z
    .object({
    kind: z.enum(["NEW", "REVISION"]).default("NEW"),
    surahNumber: z.number().int(),
    ayahFrom: z.number().int(),
    ayahTo: z.number().int(),
    date: z.coerce.date().optional(),
    note: z.string().max(1000).optional(),
})
    .superRefine((p, ctx) => {
    const err = validateReference(p.surahNumber, p.ayahFrom, p.ayahTo);
    if (err)
        ctx.addIssue({ code: "custom", message: err, path: ["surahNumber"] });
});
workspaceRouter.post("/students/:id/progress", async (req, res) => {
    const e = await ownEnrollment(me(req).id, String(req.params.id));
    const progress = await prisma.memorizationProgress.create({ data: { ...progressSchema.parse(req.body), enrollmentId: e.id } });
    res.status(201).json({ progress });
});
workspaceRouter.delete("/students/:id/progress/:pid", async (req, res) => {
    const e = await ownEnrollment(me(req).id, String(req.params.id));
    await prisma.memorizationProgress.deleteMany({ where: { id: String(req.params.pid), enrollmentId: e.id } });
    res.status(204).end();
});
const s10 = z.number().int().min(0).max(10).nullish();
const assessmentSchema = z.object({
    type: z.enum(["DAILY", "WEEKLY", "MONTHLY"]).default("DAILY"),
    date: z.coerce.date().optional(),
    memorization: s10,
    recitation: s10,
    tajweed: s10,
    revision: s10,
    commitment: s10,
    comment: z.string().max(3000).nullish(),
});
workspaceRouter.post("/students/:id/assessments", async (req, res) => {
    const teacherId = me(req).id;
    const e = await ownEnrollment(teacherId, String(req.params.id));
    const assessment = await prisma.assessment.create({ data: { ...assessmentSchema.parse(req.body), enrollmentId: e.id } });
    await notifyStudentSide([e], { actorId: teacherId, type: "ASSESSMENT", entityId: e.id });
    res.status(201).json({ assessment });
});
workspaceRouter.delete("/students/:id/assessments/:aid", async (req, res) => {
    const e = await ownEnrollment(me(req).id, String(req.params.id));
    await prisma.assessment.deleteMany({ where: { id: String(req.params.aid), enrollmentId: e.id } });
    res.status(204).end();
});
// ── Lessons & attendance ──
const lessonSchema = z
    .object({
    title: z.string().trim().min(1).max(160),
    description: z.string().max(2000).nullish(),
    startsAt: z.coerce.date(),
    durationMin: z.number().int().min(5).max(600).default(60),
    recurrence: z.enum(["NONE", "WEEKLY"]).default("NONE"),
    occurrences: z.number().int().min(1).max(52).default(1),
    location: z.string().max(300).nullish(),
    onlineUrl: z.string().max(500).nullish(),
    groupId: z.string().nullish(),
    enrollmentId: z.string().nullish(),
})
    .refine((l) => !(l.groupId && l.enrollmentId), { message: "Assign a lesson to a group or a student, not both" });
/** Who receives lesson notifications: the linked member(s) of the student or group. */
async function lessonRecipients(teacherId, lesson) {
    const where = { teacherId, status: "ACTIVE" };
    if (lesson.enrollmentId)
        where.id = lesson.enrollmentId;
    else if (lesson.groupId)
        where.groupId = lesson.groupId;
    return prisma.enrollment.findMany({ where, select: { studentId: true, guardianUserId: true, guardianStatus: true, childId: true, studentName: true } });
}
async function lessonStudents(teacherId, lesson) {
    const where = { teacherId, status: "ACTIVE" };
    if (lesson.enrollmentId)
        where.id = lesson.enrollmentId;
    else if (lesson.groupId)
        where.groupId = lesson.groupId;
    return prisma.enrollment.findMany({ where, select: { id: true, studentName: true, studentId: true }, orderBy: { studentName: "asc" } });
}
workspaceRouter.get("/lessons", async (req, res) => {
    const f = z
        .object({ from: z.coerce.date().optional(), to: z.coerce.date().optional(), status: z.enum(["SCHEDULED", "DONE", "CANCELLED"]).optional() })
        .parse(req.query);
    const lessons = await prisma.lesson.findMany({
        where: {
            teacherId: me(req).id,
            ...(f.status ? { status: f.status } : {}),
            startsAt: { ...(f.from ? { gte: f.from } : {}), ...(f.to ? { lt: f.to } : {}) },
        },
        include: { group: true, enrollment: { select: { id: true, studentName: true } }, _count: { select: { attendance: true } } },
        orderBy: { startsAt: "asc" },
        take: 500,
    });
    res.json({ lessons });
});
workspaceRouter.post("/lessons", async (req, res) => {
    const teacherId = me(req).id;
    const { occurrences, ...input } = lessonSchema.parse(req.body);
    if (input.groupId)
        await ownGroup(teacherId, input.groupId);
    if (input.enrollmentId)
        await ownEnrollment(teacherId, input.enrollmentId);
    const count = input.recurrence === "WEEKLY" ? occurrences : 1;
    const lessons = await prisma.$transaction(Array.from({ length: count }, (_, i) => prisma.lesson.create({
        data: { ...input, teacherId, startsAt: new Date(input.startsAt.getTime() + i * 7 * 24 * 3600 * 1000) },
    })));
    await notifyStudentSide(await lessonRecipients(teacherId, lessons[0]), {
        actorId: teacherId,
        type: "LESSON_SCHEDULED",
        entityId: lessons[0].id,
        data: { title: input.title, startsAt: input.startsAt, count },
    });
    res.status(201).json({ lessons });
});
workspaceRouter.get("/lessons/:id", async (req, res) => {
    const teacherId = me(req).id;
    const lesson = await ownLesson(teacherId, String(req.params.id));
    const [full, students] = await Promise.all([
        prisma.lesson.findUniqueOrThrow({ where: { id: lesson.id }, include: { group: true, enrollment: true, attendance: true } }),
        lessonStudents(teacherId, lesson),
    ]);
    res.json({ lesson: full, students });
});
workspaceRouter.patch("/lessons/:id", async (req, res) => {
    const teacherId = me(req).id;
    const lesson = await ownLesson(teacherId, String(req.params.id));
    const data = z
        .object({
        title: z.string().trim().min(1).max(160),
        description: z.string().max(2000).nullable(),
        startsAt: z.coerce.date(),
        durationMin: z.number().int().min(5).max(600),
        location: z.string().max(300).nullable(),
        onlineUrl: z.string().max(500).nullable(),
        status: z.enum(["SCHEDULED", "DONE", "CANCELLED"]),
    })
        .partial()
        .parse(req.body);
    const updated = await prisma.lesson.update({ where: { id: lesson.id }, data });
    const type = data.status === "CANCELLED" && lesson.status !== "CANCELLED"
        ? "LESSON_CANCELLED"
        : data.startsAt && data.startsAt.getTime() !== lesson.startsAt.getTime()
            ? "LESSON_UPDATED"
            : null;
    if (type)
        await notifyStudentSide(await lessonRecipients(teacherId, lesson), {
            actorId: teacherId,
            type,
            entityId: lesson.id,
            data: { title: updated.title, startsAt: updated.startsAt },
        });
    res.json({ lesson: updated });
});
workspaceRouter.delete("/lessons/:id", async (req, res) => {
    const lesson = await ownLesson(me(req).id, String(req.params.id));
    await prisma.lesson.delete({ where: { id: lesson.id } });
    res.status(204).end();
});
/** Send a reminder for an upcoming lesson to its students. */
workspaceRouter.post("/lessons/:id/remind", async (req, res) => {
    const teacherId = me(req).id;
    const lesson = await ownLesson(teacherId, String(req.params.id));
    const recipients = await lessonRecipients(teacherId, lesson);
    await notifyStudentSide(recipients, {
        actorId: teacherId,
        type: "LESSON_REMINDER",
        entityId: lesson.id,
        data: { title: lesson.title, startsAt: lesson.startsAt },
    });
    const sent = recipients.reduce((n, r) => n + (r.studentId ? 1 : 0) + (r.guardianStatus === "LINKED" && r.guardianUserId ? 1 : 0), 0);
    res.json({ sent });
});
workspaceRouter.put("/lessons/:id/attendance", async (req, res) => {
    const teacherId = me(req).id;
    const lesson = await ownLesson(teacherId, String(req.params.id));
    const { records } = z
        .object({
        records: z
            .array(z.object({ enrollmentId: z.string(), status: z.enum(["PRESENT", "ABSENT", "LATE", "EXCUSED"]), note: z.string().max(500).nullish() }))
            .min(1)
            .max(500),
    })
        .parse(req.body);
    const owned = await prisma.enrollment.findMany({
        where: { teacherId, id: { in: records.map((r) => r.enrollmentId) } },
    });
    const byId = new Map(owned.map((e) => [e.id, e]));
    if (byId.size !== new Set(records.map((r) => r.enrollmentId)).size)
        throw forbidden("Unknown student in attendance");
    const saved = await prisma.$transaction(records.map((r) => prisma.attendance.upsert({
        where: { lessonId_enrollmentId: { lessonId: lesson.id, enrollmentId: r.enrollmentId } },
        create: { lessonId: lesson.id, enrollmentId: r.enrollmentId, status: r.status, note: r.note },
        update: { status: r.status, note: r.note },
    })));
    if (lesson.status === "SCHEDULED" && lesson.startsAt <= new Date())
        await prisma.lesson.update({ where: { id: lesson.id }, data: { status: "DONE" } });
    const absent = records.filter((r) => r.status === "ABSENT").map((r) => byId.get(r.enrollmentId));
    await notifyStudentSide(absent, { actorId: teacherId, type: "ABSENCE", entityId: lesson.id, data: { title: lesson.title, startsAt: lesson.startsAt } });
    res.json({ attendance: saved });
});
// ── Monthly reports ──
export async function buildMonthlyReport(enrollmentId, month) {
    const range = monthRange(month);
    const enrollment = await prisma.enrollment.findUniqueOrThrow({
        where: { id: enrollmentId },
        include: { teacher: { select: userSummarySelect }, group: true },
    });
    const [progress, assessments, attendance, som] = await Promise.all([
        prisma.memorizationProgress.findMany({ where: { enrollmentId, date: range }, orderBy: { date: "asc" } }),
        prisma.assessment.findMany({ where: { enrollmentId, date: range }, orderBy: { date: "asc" } }),
        prisma.attendance.findMany({ where: { enrollmentId, lesson: { startsAt: range } } }),
        prisma.studentOfMonth.findFirst({ where: { enrollmentId, month } }),
    ]);
    const avg = (k) => {
        const vals = assessments.map((a) => a[k]).filter((v) => v != null);
        return vals.length ? Math.round((vals.reduce((s, v) => s + v, 0) / vals.length) * 10) / 10 : null;
    };
    const counts = { PRESENT: 0, ABSENT: 0, LATE: 0, EXCUSED: 0 };
    for (const a of attendance)
        counts[a.status]++;
    const ayahs = (kind) => progress.filter((p) => p.kind === kind).reduce((s, p) => s + (p.ayahTo - p.ayahFrom + 1), 0);
    const describe = (p) => ({
        ...p,
        surahName: getSurah(p.surahNumber)?.nameAr,
        surahNameEn: getSurah(p.surahNumber)?.nameTranslit,
    });
    const averages = {
        memorization: avg("memorization"),
        recitation: avg("recitation"),
        tajweed: avg("tajweed"),
        revision: avg("revision"),
        commitment: avg("commitment"),
    };
    const recommendations = [];
    const attRate = attendance.length ? Math.round(((counts.PRESENT + counts.LATE) / attendance.length) * 100) : null;
    if (attRate != null && attRate < 75)
        recommendations.push("IMPROVE_ATTENDANCE");
    if (averages.revision != null && averages.revision < 6)
        recommendations.push("MORE_REVISION");
    if (averages.tajweed != null && averages.tajweed < 6)
        recommendations.push("FOCUS_TAJWEED");
    if (ayahs("NEW") === 0)
        recommendations.push("SET_NEW_MEMORIZATION_TARGET");
    return {
        month,
        student: { id: enrollment.id, name: enrollment.studentName, group: enrollment.group?.name ?? null, target: enrollment.memorizationTarget },
        teacher: enrollment.teacher,
        memorization: { newAyahs: ayahs("NEW"), revisedAyahs: ayahs("REVISION"), entries: progress.map(describe) },
        assessments: { count: assessments.length, averages, comments: assessments.filter((a) => a.comment).map((a) => ({ date: a.date, comment: a.comment })) },
        attendance: { ...counts, total: attendance.length, rate: attRate },
        studentOfMonth: !!som,
        recommendations,
    };
}
workspaceRouter.get("/students/:id/reports/:month", async (req, res) => {
    const e = await ownEnrollment(me(req).id, String(req.params.id));
    res.json({ report: await buildMonthlyReport(e.id, monthSchema.parse(req.params.month)) });
});
// ── Student of the Month ──
workspaceRouter.get("/student-of-month", async (req, res) => {
    const items = await prisma.studentOfMonth.findMany({
        where: { teacherId: me(req).id },
        include: { enrollment: { select: { id: true, studentName: true, studentId: true } } },
        orderBy: { month: "desc" },
    });
    res.json({ items });
});
workspaceRouter.put("/student-of-month/:month", async (req, res) => {
    const teacherId = me(req).id;
    const month = monthSchema.parse(req.params.month);
    const { enrollmentId, reason } = z.object({ enrollmentId: z.string(), reason: z.string().max(1000).optional() }).parse(req.body);
    const e = await ownEnrollment(teacherId, enrollmentId);
    if (e.status !== "ACTIVE")
        throw badRequest("Only active students can be selected");
    const item = await prisma.studentOfMonth.upsert({
        where: { teacherId_month: { teacherId, month } },
        create: { teacherId, month, enrollmentId: e.id, reason },
        update: { enrollmentId: e.id, reason },
        include: { enrollment: { select: { id: true, studentName: true } } },
    });
    await notifyStudentSide([e], { actorId: teacherId, type: "STUDENT_OF_MONTH", entityId: item.id, data: { month } });
    res.json({ item });
});
// ── Certificates ──
const CERT_TYPES = ["MEMORIZATION", "ACHIEVEMENT", "RECITATION_EXCELLENCE", "COMMITMENT", "STUDENT_OF_MONTH", "LEVEL_COMPLETION"];
workspaceRouter.get("/certificates", async (req, res) => {
    const certificates = await prisma.certificate.findMany({ where: { issuerId: me(req).id }, orderBy: { issuedAt: "desc" } });
    res.json({ certificates });
});
workspaceRouter.post("/certificates", async (req, res) => {
    const teacherId = me(req).id;
    const input = z
        .object({
        enrollmentId: z.string(),
        type: z.enum(CERT_TYPES),
        title: z.string().trim().min(1).max(160),
        description: z.string().trim().min(1).max(1000),
        issuedAt: z.coerce.date().optional(),
    })
        .parse(req.body);
    const e = await ownEnrollment(teacherId, input.enrollmentId);
    const refNumber = `TS-${new Date().getFullYear()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
    const certificate = await prisma.certificate.create({
        data: { ...input, refNumber, issuerId: teacherId, recipientName: e.studentName, recipientId: e.studentId },
    });
    await notifyStudentSide([e], { actorId: teacherId, type: "CERTIFICATE", entityId: certificate.refNumber });
    res.status(201).json({ certificate });
});
workspaceRouter.post("/certificates/:id/revoke", async (req, res) => {
    const cert = await prisma.certificate.findFirst({ where: { id: String(req.params.id), issuerId: me(req).id } });
    if (!cert)
        throw notFound("Certificate");
    res.json({ certificate: await prisma.certificate.update({ where: { id: cert.id }, data: { revoked: true } }) });
});
// ─────────────── Student-side routes (no teacher role required) ───────────────
export const learningRouter = Router();
learningRouter.use(requireAuth);
learningRouter.get("/enrollments", async (req, res) => {
    const enrollments = await prisma.enrollment.findMany({
        where: { studentId: me(req).id, status: { in: ["INVITED", "ACTIVE"] } },
        include: { teacher: { select: userSummarySelect }, group: { select: { id: true, name: true } } },
        orderBy: { createdAt: "desc" },
    });
    // Never expose the teacher's private notes to students.
    res.json({ enrollments: enrollments.map(({ privateNotes: _n, ...e }) => e) });
});
learningRouter.post("/enrollments/:id/respond", async (req, res) => {
    const { accept } = z.object({ accept: z.boolean() }).parse(req.body);
    const e = await prisma.enrollment.findFirst({ where: { id: String(req.params.id), studentId: me(req).id, status: "INVITED" } });
    if (!e)
        throw notFound("Invitation");
    const updated = await prisma.enrollment.update({
        where: { id: e.id },
        data: accept ? { status: "ACTIVE", joinedAt: new Date() } : { status: "DECLINED" },
    });
    await notify({ userId: e.teacherId, actorId: me(req).id, type: accept ? "INVITATION_ACCEPTED" : "INVITATION_DECLINED", entityId: e.id });
    res.json({ enrollment: { ...updated, privateNotes: undefined } });
});
learningRouter.post("/enrollments/:id/leave", async (req, res) => {
    const e = await prisma.enrollment.findFirst({ where: { id: String(req.params.id), studentId: me(req).id, status: "ACTIVE" } });
    if (!e)
        throw notFound("Enrollment");
    await prisma.enrollment.update({ where: { id: e.id }, data: { status: "REMOVED" } });
    res.status(204).end();
});
async function ownStudentEnrollment(userId, id) {
    const e = await prisma.enrollment.findFirst({ where: { id, studentId: userId, status: "ACTIVE" } });
    if (!e)
        throw notFound("Enrollment");
    return e;
}
learningRouter.get("/enrollments/:id", async (req, res) => {
    const e = await ownStudentEnrollment(me(req).id, String(req.params.id));
    const data = await prisma.enrollment.findUniqueOrThrow({
        where: { id: e.id },
        include: {
            teacher: { select: userSummarySelect },
            group: { select: { id: true, name: true } },
            assessments: { orderBy: { date: "desc" }, take: 50 },
            progress: { orderBy: { date: "desc" }, take: 100 },
            attendance: { include: { lesson: { select: { id: true, title: true, startsAt: true } } }, orderBy: { createdAt: "desc" }, take: 50 },
            certificates: { where: { revoked: false } },
        },
    });
    const now = new Date();
    const lessons = await prisma.lesson.findMany({
        where: {
            teacherId: e.teacherId,
            status: { not: "CANCELLED" },
            startsAt: { gte: now },
            OR: [{ enrollmentId: e.id }, ...(e.groupId ? [{ groupId: e.groupId }] : [])],
        },
        orderBy: { startsAt: "asc" },
        take: 20,
    });
    const { privateNotes: _n, ...rest } = data;
    res.json({ enrollment: rest, upcomingLessons: lessons });
});
learningRouter.get("/enrollments/:id/reports/:month", async (req, res) => {
    const e = await ownStudentEnrollment(me(req).id, String(req.params.id));
    res.json({ report: await buildMonthlyReport(e.id, monthSchema.parse(req.params.month)) });
});
learningRouter.get("/certificates", async (req, res) => {
    const certificates = await prisma.certificate.findMany({
        where: { recipientId: me(req).id, revoked: false },
        include: { issuer: { select: userSummarySelect } },
        orderBy: { issuedAt: "desc" },
    });
    res.json({ certificates });
});
/** Public certificate verification page data. */
export const certificatesPublicRouter = Router();
certificatesPublicRouter.get("/:ref", async (req, res) => {
    const cert = await prisma.certificate.findUnique({
        where: { refNumber: String(req.params.ref).toUpperCase() },
        include: { issuer: { select: userSummarySelect } },
    });
    if (!cert)
        throw notFound("Certificate");
    const { enrollmentId: _e, recipientId: _r, ...rest } = cert;
    res.json({ certificate: rest, valid: !cert.revoked });
});
//# sourceMappingURL=workspace.js.map
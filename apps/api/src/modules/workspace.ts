import { Router } from "express";
import { z } from "zod";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import type { Enrollment, Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { badRequest, forbidden, notFound } from "../lib/errors.js";
import { userSummarySelect } from "../lib/serialize.js";
import { me, requireAuth, requireTeacher } from "../middleware/auth.js";
import { notify } from "../lib/notify.js";
import { getSurah, validateReference } from "../data/surahs.js";
import { isBlockedBetween } from "../lib/blocks.js";
import { config } from "../config.js";

/**
 * Teacher workspace (README §5). Every route is scoped to the authenticated teacher:
 * a teacher can only ever read or modify their own students, groups and lessons.
 */
export const workspaceRouter = Router();
workspaceRouter.use(requireAuth, requireTeacher);

type StudentSideRow = { studentId: string | null; guardianUserId: string | null; guardianStatus: string; childId: string | null; studentName: string };

/**
 * Notify everyone on the student's side: the student's own account and/or a linked parent.
 * Parent notifications carry the childId so they open the child's page in the Kids section.
 */
export async function notifyStudentSide(rows: StudentSideRow[], opts: { actorId: string; type: string; entityId: string; data?: Record<string, unknown> }) {
  const jobs: Promise<unknown>[] = [];
  for (const e of rows) {
    if (e.studentId) jobs.push(notify({ ...opts, userId: e.studentId }));
    if (e.guardianStatus === "LINKED" && e.guardianUserId)
      jobs.push(notify({ ...opts, userId: e.guardianUserId, data: { ...opts.data, childId: e.childId, studentName: e.studentName } }));
  }
  await Promise.all(jobs);
}

async function ownEnrollment(teacherId: string, id: string) {
  const e = await prisma.enrollment.findFirst({ where: { id, teacherId } });
  if (!e) throw notFound("Student");
  return e;
}
async function ownLesson(teacherId: string, id: string) {
  const l = await prisma.lesson.findFirst({ where: { id, teacherId } });
  if (!l) throw notFound("Lesson");
  return l;
}
async function ownGroup(teacherId: string, id: string) {
  const g = await prisma.studentGroup.findFirst({ where: { id, teacherId } });
  if (!g) throw notFound("Group");
  return g;
}

const monthRange = (month: string) => {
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
  const where: Prisma.EnrollmentWhereInput = { teacherId: me(req).id };
  where.status = f.status ?? { in: ["ACTIVE", "INVITED"] };
  if (f.groupId) where.groupId = f.groupId;
  if (f.q) where.studentName = { contains: f.q, mode: "insensitive" };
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
  if (input.username && input.guardianUsername) throw badRequest("Invite either the student's own account or their parent, not both");
  if (input.groupId) await ownGroup(teacherId, input.groupId);

  if (input.username) {
    const student = await prisma.user.findUnique({ where: { username: input.username.toLowerCase() } });
    if (!student) throw notFound("Member");
    if (student.id === teacherId) throw badRequest("You cannot add yourself as a student");
    const existing = await prisma.enrollment.findFirst({
      where: { teacherId, studentId: student.id, status: { in: ["ACTIVE", "INVITED"] } },
    });
    if (existing) throw badRequest("This member is already your student or has a pending invitation");
    const { username: _u, ...rest } = input;
    const enrollment = await prisma.enrollment.create({
      data: { ...rest, studentName: input.studentName || student.displayName, teacherId, studentId: student.id, status: "INVITED" },
      include: { student: { select: userSummarySelect }, guardianUser: { select: userSummarySelect }, group: true },
    });
    await notify({ userId: student.id, actorId: teacherId, type: "INVITATION", entityId: enrollment.id });
    res.status(201).json({ student: enrollment });
    return;
  }
  if (!input.studentName) throw badRequest("studentName is required for an offline student");
  const guardian = input.guardianUsername ? await resolveGuardian(teacherId, input.guardianUsername, null) : null;
  const { username: _u, guardianUsername: _g, ...rest } = input;
  const enrollment = await prisma.enrollment.create({
    data: {
      ...rest, studentName: input.studentName, teacherId, status: "ACTIVE", joinedAt: new Date(),
      ...(guardian ? { guardianUserId: guardian.id, guardianStatus: "INVITED", guardianInvitedAt: new Date() } : {}),
    },
    include: { group: true, guardianUser: { select: userSummarySelect } },
  });
  if (guardian) await notify({ userId: guardian.id, actorId: teacherId, type: "GUARDIAN_INVITATION", entityId: enrollment.id, data: { studentName: enrollment.studentName } });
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
  if (data.groupId) await ownGroup(teacherId, data.groupId);
  if (data.status === "ACTIVE" && e.studentId && e.status !== "ACTIVE")
    throw badRequest("A member must accept the invitation themselves");
  const student = await prisma.enrollment.update({ where: { id: e.id }, data, include: { group: true, student: { select: userSummarySelect }, guardianUser: { select: userSummarySelect } } });
  res.json({ student });
});

/** Validate a parent account a teacher wants to invite to follow a student. */
async function resolveGuardian(teacherId: string, username: string, studentId: string | null) {
  const g = await prisma.user.findUnique({ where: { username: username.trim().toLowerCase().replace(/^@/, "") } });
  if (!g || g.isBanned) throw notFound("Member");
  if (g.id === teacherId) throw badRequest("You cannot invite yourself as the parent");
  if (studentId && g.id === studentId) throw badRequest("The student cannot be their own parent");
  if (g.accountType === "INSTITUTION") throw badRequest("Invite a personal (parent) account");
  if (await isBlockedBetween(teacherId, g.id)) throw notFound("Member");
  return g;
}

/** Invite a parent to follow this student's progress from their Kids section. */
workspaceRouter.post("/students/:id/guardian", async (req, res) => {
  const teacherId = me(req).id;
  const e = await ownEnrollment(teacherId, String(req.params.id));
  const { username } = z.object({ username: z.string().trim().min(1) }).parse(req.body);
  if (e.status === "REMOVED" || e.status === "DECLINED") throw badRequest("This student is no longer active");
  if (e.guardianStatus === "LINKED") throw badRequest("A parent is already following this student. Remove them first.");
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
    if (err) ctx.addIssue({ code: "custom", message: err, path: ["surahNumber"] });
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
async function lessonRecipients(teacherId: string, lesson: { groupId: string | null; enrollmentId: string | null }) {
  const where: Prisma.EnrollmentWhereInput = { teacherId, status: "ACTIVE" };
  if (lesson.enrollmentId) where.id = lesson.enrollmentId;
  else if (lesson.groupId) where.groupId = lesson.groupId;
  return prisma.enrollment.findMany({ where, select: { studentId: true, guardianUserId: true, guardianStatus: true, childId: true, studentName: true } });
}

async function lessonStudents(teacherId: string, lesson: { groupId: string | null; enrollmentId: string | null }) {
  const where: Prisma.EnrollmentWhereInput = { teacherId, status: "ACTIVE" };
  if (lesson.enrollmentId) where.id = lesson.enrollmentId;
  else if (lesson.groupId) where.groupId = lesson.groupId;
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
  if (input.groupId) await ownGroup(teacherId, input.groupId);
  if (input.enrollmentId) await ownEnrollment(teacherId, input.enrollmentId);
  const count = input.recurrence === "WEEKLY" ? occurrences : 1;
  const lessons = await prisma.$transaction(
    Array.from({ length: count }, (_, i) =>
      prisma.lesson.create({
        data: { ...input, teacherId, startsAt: new Date(input.startsAt.getTime() + i * 7 * 24 * 3600 * 1000) },
      }),
    ),
  );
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
  const type =
    data.status === "CANCELLED" && lesson.status !== "CANCELLED"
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
  const byId = new Map<string, Enrollment>(owned.map((e) => [e.id, e]));
  if (byId.size !== new Set(records.map((r) => r.enrollmentId)).size) throw forbidden("Unknown student in attendance");
  const saved = await prisma.$transaction(
    records.map((r) =>
      prisma.attendance.upsert({
        where: { lessonId_enrollmentId: { lessonId: lesson.id, enrollmentId: r.enrollmentId } },
        create: { lessonId: lesson.id, enrollmentId: r.enrollmentId, status: r.status, note: r.note },
        update: { status: r.status, note: r.note },
      }),
    ),
  );
  if (lesson.status === "SCHEDULED" && lesson.startsAt <= new Date())
    await prisma.lesson.update({ where: { id: lesson.id }, data: { status: "DONE" } });
  const absent = records.filter((r) => r.status === "ABSENT").map((r) => byId.get(r.enrollmentId)!);
  await notifyStudentSide(absent, { actorId: teacherId, type: "ABSENCE", entityId: lesson.id, data: { title: lesson.title, startsAt: lesson.startsAt } });
  res.json({ attendance: saved });
});

// ── Monthly reports ──

export async function buildMonthlyReport(enrollmentId: string, month: string) {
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
  const avg = (k: "memorization" | "recitation" | "tajweed" | "revision" | "commitment") => {
    const vals = assessments.map((a) => a[k]).filter((v): v is number => v != null);
    return vals.length ? Math.round((vals.reduce((s, v) => s + v, 0) / vals.length) * 10) / 10 : null;
  };
  const counts = { PRESENT: 0, ABSENT: 0, LATE: 0, EXCUSED: 0 };
  for (const a of attendance) counts[a.status]++;
  const ayahs = (kind: "NEW" | "REVISION") =>
    progress.filter((p) => p.kind === kind).reduce((s, p) => s + (p.ayahTo - p.ayahFrom + 1), 0);
  const describe = (p: (typeof progress)[number]) => ({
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
  const recommendations: string[] = [];
  const attRate = attendance.length ? Math.round(((counts.PRESENT + counts.LATE) / attendance.length) * 100) : null;
  if (attRate != null && attRate < 75) recommendations.push("IMPROVE_ATTENDANCE");
  if (averages.revision != null && averages.revision < 6) recommendations.push("MORE_REVISION");
  if (averages.tajweed != null && averages.tajweed < 6) recommendations.push("FOCUS_TAJWEED");
  if (ayahs("NEW") === 0) recommendations.push("SET_NEW_MEMORIZATION_TARGET");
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
  if (e.status !== "ACTIVE") throw badRequest("Only active students can be selected");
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

const CERT_TYPES = ["MEMORIZATION", "ACHIEVEMENT", "RECITATION_EXCELLENCE", "COMMITMENT", "STUDENT_OF_MONTH", "LEVEL_COMPLETION"] as const;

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
  if (!cert) throw notFound("Certificate");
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
  if (!e) throw notFound("Invitation");
  const updated = await prisma.enrollment.update({
    where: { id: e.id },
    data: accept ? { status: "ACTIVE", joinedAt: new Date() } : { status: "DECLINED" },
  });
  await notify({ userId: e.teacherId, actorId: me(req).id, type: accept ? "INVITATION_ACCEPTED" : "INVITATION_DECLINED", entityId: e.id });
  res.json({ enrollment: { ...updated, privateNotes: undefined } });
});

learningRouter.post("/enrollments/:id/leave", async (req, res) => {
  const e = await prisma.enrollment.findFirst({ where: { id: String(req.params.id), studentId: me(req).id, status: "ACTIVE" } });
  if (!e) throw notFound("Enrollment");
  await prisma.enrollment.update({ where: { id: e.id }, data: { status: "REMOVED" } });
  res.status(204).end();
});

async function ownStudentEnrollment(userId: string, id: string) {
  const e = await prisma.enrollment.findFirst({ where: { id, studentId: userId, status: "ACTIVE" } });
  if (!e) throw notFound("Enrollment");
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
  if (!cert) throw notFound("Certificate");
  const { enrollmentId: _e, recipientId: _r, ...rest } = cert;
  res.json({ certificate: rest, valid: !cert.revoked });
});

// ─────── Certificate image (server-rendered PNG) ───────

type CertResvgCtor = typeof import("@resvg/resvg-js").Resvg;
let certResvg: CertResvgCtor | null | undefined;
function CertResvg(): CertResvgCtor {
  if (certResvg === undefined) {
    try { certResvg = (createRequire(import.meta.url)("@resvg/resvg-js") as typeof import("@resvg/resvg-js")).Resvg; }
    catch (e) { console.error("resvg unavailable for certs", e); certResvg = null; }
  }
  if (!certResvg) throw new Error("resvg unavailable");
  return certResvg;
}

const CERT_FONTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../assets/fonts");
const certFontFiles = ["amiri_400.ttf", "plex_arabic_400.ttf", "plex_arabic_700.ttf"].map((f) => path.join(CERT_FONTS, f)).filter((f) => fs.existsSync(f));
const CERT_DIR = () => path.join(config.uploadDir, "certs");

const certEsc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const CERT_TYPE_AR: Record<string, string> = {
  MEMORIZATION: "شهادة حفظ", ACHIEVEMENT: "شهادة إنجاز", RECITATION_EXCELLENCE: "شهادة تميّز في التلاوة",
  COMMITMENT: "شهادة التزام", STUDENT_OF_MONTH: "شهادة طالب الشهر", LEVEL_COMPLETION: "شهادة إتمام مستوى",
};
const CERT_TYPE_EN: Record<string, string> = {
  MEMORIZATION: "Certificate of Memorization", ACHIEVEMENT: "Certificate of Achievement", RECITATION_EXCELLENCE: "Certificate of Recitation Excellence",
  COMMITMENT: "Certificate of Commitment", STUDENT_OF_MONTH: "Student of the Month", LEVEL_COMPLETION: "Certificate of Level Completion",
};

const CERT_COLORS: Record<string, { border: string; accent: string; light: string }> = {
  MEMORIZATION: { border: "#0f5f4a", accent: "#0f5f4a", light: "#e8f3ef" },
  ACHIEVEMENT: { border: "#c9a24a", accent: "#8a6a1c", light: "#faf3e1" },
  RECITATION_EXCELLENCE: { border: "#0a7c72", accent: "#0a7c72", light: "#e6f5f3" },
  COMMITMENT: { border: "#2b6280", accent: "#2b6280", light: "#e6f0f7" },
  STUDENT_OF_MONTH: { border: "#c06014", accent: "#c06014", light: "#fdf0e6" },
  LEVEL_COMPLETION: { border: "#6b3fa0", accent: "#6b3fa0", light: "#f2ecf8" },
};

const QURAN_VERSES: Record<string, { ar: string; en: string }> = {
  MEMORIZATION: { ar: "وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ", en: "And We have certainly made the Quran easy to remember. So is there anyone who will be mindful?" },
  ACHIEVEMENT: { ar: "إِنَّ اللَّهَ لَا يُضِيعُ أَجْرَ الْمُحْسِنِينَ", en: "Indeed, Allah does not waste the reward of the doers of good." },
  RECITATION_EXCELLENCE: { ar: "الَّذِينَ آتَيْنَاهُمُ الْكِتَابَ يَتْلُونَهُ حَقَّ تِلَاوَتِهِ", en: "Those to whom We have given the Book recite it as it should be recited." },
  COMMITMENT: { ar: "وَاسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ", en: "And seek help through patience and prayer." },
  STUDENT_OF_MONTH: { ar: "خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ", en: "The best of you are those who learn the Quran and teach it." },
  LEVEL_COMPLETION: { ar: "وَقُل رَّبِّ زِدْنِي عِلْمًا", en: "And say: My Lord, increase me in knowledge." },
};

const LOGO_SVG = `<g transform="translate(0 0) scale(0.7)"><defs><linearGradient id="lbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#13755a"/><stop offset="1" stop-color="#0b4a39"/></linearGradient><linearGradient id="lgold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3d991"/><stop offset="1" stop-color="#cda54c"/></linearGradient></defs><rect width="64" height="64" rx="15" fill="url(#lbg)"/><g fill="url(#lgold)" transform="translate(32 32) scale(1.12) translate(-32 -33.687)"><rect x="27.56" y="30.668" width="2.8" height="13.246" rx="1.4"/><rect x="23.88" y="25.033" width="2.8" height="20.302" rx="1.4"/><rect x="20.2" y="22.04" width="2.8" height="22.941" rx="1.4"/><rect x="16.52" y="23.015" width="2.8" height="18.573" rx="1.4"/><rect x="12.84" y="24.365" width="2.8" height="14.492" rx="1.4"/><rect x="33.64" y="30.668" width="2.8" height="13.246" rx="1.4"/><rect x="37.32" y="25.033" width="2.8" height="20.302" rx="1.4"/><rect x="41" y="22.04" width="2.8" height="22.941" rx="1.4"/><rect x="44.68" y="23.015" width="2.8" height="18.573" rx="1.4"/><rect x="48.36" y="24.365" width="2.8" height="14.492" rx="1.4"/></g></g>`;

function certSvg(cert: { type: string; recipientName: string; title: string; description: string; refNumber: string; issuedAt: Date; issuer: { displayName: string }; revoked: boolean }, lang: "ar" | "en"): string {
  const W = 1600, H = 1132; // landscape A4 proportions
  const c = CERT_COLORS[cert.type] || CERT_COLORS.ACHIEVEMENT;
  const verse = QURAN_VERSES[cert.type] || QURAN_VERSES.ACHIEVEMENT;
  const typeName = lang === "ar" ? (CERT_TYPE_AR[cert.type] || "شهادة") : (CERT_TYPE_EN[cert.type] || "Certificate");
  const presented = lang === "ar" ? "مقدّمة إلى" : "PRESENTED TO";
  const issuedByLabel = lang === "ar" ? "صادرة من" : "Issued by";
  const dateLabel = lang === "ar" ? "التاريخ" : "Date";
  const refLabel = lang === "ar" ? "المرجع" : "Reference";
  const signatureLabel = lang === "ar" ? "التوقيع" : "Signature";
  const verifyLabel = lang === "ar" ? "التحقق" : "Verify";
  const disclaimer = lang === "ar"
    ? "هذه الشهادة صادرة من مجتمع تلاوة ويمكن التحقق منها عبر الرابط أعلاه"
    : "This certificate is issued by TilawaSpace and can be verified at the link above";
  const brandName = lang === "ar" ? "مجتمع تلاوة" : "TilawaSpace";
  const dateStr = cert.issuedAt.toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US", { year: "numeric", month: "long", day: "numeric" });
  const verifyUrl = `tilawaspace.com/certificates/${cert.refNumber}`;
  const dir = lang === "ar" ? "rtl" : "ltr";
  const anchor = lang === "ar" ? "middle" : "middle";
  const cx = W / 2;

  const revokedOverlay = cert.revoked ? `<rect x="40" y="40" width="${W - 80}" height="${H - 80}" fill="#000" fill-opacity="0.3" rx="4"/>
    <text x="${cx}" y="${H / 2}" font-family="IBM Plex Sans Arabic" font-size="80" font-weight="700" fill="#ff4444" text-anchor="middle" transform="rotate(-30 ${cx} ${H / 2})">${lang === "ar" ? "ملغاة" : "REVOKED"}</text>` : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="cbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fefdfb"/><stop offset="1" stop-color="#faf8f2"/></linearGradient>
    <linearGradient id="cborder" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.border}"/><stop offset="0.5" stop-color="${c.border}" stop-opacity="0.7"/><stop offset="1" stop-color="${c.border}"/></linearGradient>
    <pattern id="islamic" x="0" y="0" width="80" height="80" patternUnits="userSpaceOnUse">
      <circle cx="40" cy="40" r="30" fill="none" stroke="${c.border}" stroke-width="0.3" stroke-opacity="0.08"/>
      <circle cx="0" cy="0" r="30" fill="none" stroke="${c.border}" stroke-width="0.3" stroke-opacity="0.08"/>
      <circle cx="80" cy="0" r="30" fill="none" stroke="${c.border}" stroke-width="0.3" stroke-opacity="0.08"/>
      <circle cx="0" cy="80" r="30" fill="none" stroke="${c.border}" stroke-width="0.3" stroke-opacity="0.08"/>
      <circle cx="80" cy="80" r="30" fill="none" stroke="${c.border}" stroke-width="0.3" stroke-opacity="0.08"/>
    </pattern>
  </defs>

  <!-- Background -->
  <rect width="${W}" height="${H}" fill="url(#cbg)"/>
  <rect width="${W}" height="${H}" fill="url(#islamic)"/>

  <!-- Outer border -->
  <rect x="24" y="24" width="${W - 48}" height="${H - 48}" rx="6" fill="none" stroke="url(#cborder)" stroke-width="3"/>

  <!-- Inner border -->
  <rect x="36" y="36" width="${W - 72}" height="${H - 72}" rx="4" fill="none" stroke="${c.border}" stroke-width="1" stroke-opacity="0.3"/>

  <!-- Corner decorations -->
  <g fill="${c.border}" fill-opacity="0.4">
    <circle cx="44" cy="44" r="6"/><circle cx="${W - 44}" cy="44" r="6"/>
    <circle cx="44" cy="${H - 44}" r="6"/><circle cx="${W - 44}" cy="${H - 44}" r="6"/>
  </g>

  <!-- Top decorative line -->
  <line x1="200" y1="150" x2="${W - 200}" y2="150" stroke="${c.border}" stroke-width="1" stroke-opacity="0.2"/>

  <!-- Logo + Brand -->
  <g transform="translate(${cx - 120} 70)">${LOGO_SVG}</g>
  <text x="${cx + 30}" y="102" font-family="IBM Plex Sans Arabic" font-size="24" font-weight="700" fill="${c.accent}" text-anchor="start" direction="${dir}">TilawaSpace</text>
  <text x="${cx + 30}" y="128" font-family="IBM Plex Sans Arabic" font-size="18" fill="${c.accent}" fill-opacity="0.7" text-anchor="start" direction="${dir}">${brandName}</text>

  <!-- Quran verse -->
  <text x="${cx}" y="192" font-family="Amiri" font-size="26" fill="${c.accent}" fill-opacity="0.6" text-anchor="middle" direction="rtl">﴿ ${certEsc(verse.ar)} ﴾</text>

  <!-- Certificate type -->
  <text x="${cx}" y="280" font-family="Amiri" font-size="56" font-weight="700" fill="${c.accent}" text-anchor="middle" direction="${dir}">${certEsc(typeName)}</text>

  <!-- Decorative divider -->
  <line x1="${cx - 120}" y1="300" x2="${cx + 120}" y2="300" stroke="${c.border}" stroke-width="2" stroke-opacity="0.4"/>
  <circle cx="${cx}" cy="300" r="4" fill="${c.border}" fill-opacity="0.5"/>
  <circle cx="${cx - 130}" cy="300" r="3" fill="${c.border}" fill-opacity="0.3"/>
  <circle cx="${cx + 130}" cy="300" r="3" fill="${c.border}" fill-opacity="0.3"/>

  <!-- Presented to -->
  <text x="${cx}" y="360" font-family="IBM Plex Sans Arabic" font-size="20" fill="#8a9690" text-anchor="middle" letter-spacing="3" direction="${dir}">${certEsc(presented)}</text>

  <!-- Recipient name -->
  <text x="${cx}" y="430" font-family="Amiri" font-size="52" font-weight="700" fill="${c.accent}" text-anchor="middle" direction="${dir}">${certEsc(cert.recipientName)}</text>

  <!-- Name underline -->
  <line x1="${cx - 180}" y1="450" x2="${cx + 180}" y2="450" stroke="${c.border}" stroke-width="1.5" stroke-opacity="0.3"/>

  <!-- Title -->
  <text x="${cx}" y="510" font-family="IBM Plex Sans Arabic" font-size="28" font-weight="700" fill="#2d4a3f" text-anchor="middle" direction="${dir}">${certEsc(cert.title)}</text>

  <!-- Description -->
  <text x="${cx}" y="560" font-family="IBM Plex Sans Arabic" font-size="22" fill="#5a6e66" text-anchor="middle" direction="${dir}">${certEsc(cert.description.length > 100 ? cert.description.slice(0, 100) + "…" : cert.description)}</text>

  <!-- Bottom divider -->
  <line x1="200" y1="620" x2="${W - 200}" y2="620" stroke="${c.border}" stroke-width="1" stroke-opacity="0.15"/>

  <!-- Meta: Issuer, Date, Reference -->
  <g font-family="IBM Plex Sans Arabic" text-anchor="middle" direction="${dir}">
    <text x="400" y="680" font-size="14" fill="#8a9690" letter-spacing="1">${certEsc(issuedByLabel.toUpperCase())}</text>
    <text x="400" y="710" font-size="22" font-weight="700" fill="#1d2723">${certEsc(cert.issuer.displayName)}</text>

    <text x="${cx}" y="680" font-size="14" fill="#8a9690" letter-spacing="1">${certEsc(dateLabel.toUpperCase())}</text>
    <text x="${cx}" y="710" font-size="22" font-weight="700" fill="#1d2723">${certEsc(dateStr)}</text>

    <text x="${W - 400}" y="680" font-size="14" fill="#8a9690" letter-spacing="1">${certEsc(refLabel.toUpperCase())}</text>
    <text x="${W - 400}" y="710" font-size="22" font-weight="700" fill="#1d2723" direction="ltr">${certEsc(cert.refNumber)}</text>
  </g>

  <!-- Signature line -->
  <line x1="${cx - 100}" y1="790" x2="${cx + 100}" y2="790" stroke="#999" stroke-width="1"/>
  <text x="${cx}" y="815" font-family="IBM Plex Sans Arabic" font-size="14" fill="#8a9690" text-anchor="middle">${certEsc(signatureLabel)}</text>

  <!-- Hadith -->
  <text x="${cx}" y="880" font-family="Amiri" font-size="20" fill="${c.accent}" fill-opacity="0.5" text-anchor="middle" direction="rtl">قال رسول الله ﷺ: «${certEsc(QURAN_VERSES.STUDENT_OF_MONTH.ar)}»</text>

  <!-- Verify URL -->
  <text x="${cx}" y="940" font-family="IBM Plex Sans Arabic" font-size="16" fill="#a0a8a4" text-anchor="middle">${certEsc(verifyLabel)}: ${certEsc(verifyUrl)}</text>

  <!-- Disclaimer -->
  <text x="${cx}" y="975" font-family="IBM Plex Sans Arabic" font-size="13" fill="#b0b8b4" text-anchor="middle" direction="${dir}">${certEsc(disclaimer)}</text>

  <!-- Bottom decorative arc -->
  <path d="M ${cx - 200} 1020 Q ${cx} 1060 ${cx + 200} 1020" fill="none" stroke="${c.border}" stroke-width="1" stroke-opacity="0.15"/>

  <!-- Accent strip at very bottom -->
  <rect x="24" y="${H - 32}" width="${W - 48}" height="8" rx="4" fill="${c.border}" fill-opacity="0.15"/>

  ${revokedOverlay}
</svg>`;
}

certificatesPublicRouter.get("/:ref/image.png", async (req, res) => {
  const ref = String(req.params.ref).toUpperCase();
  const lang = (String(req.query.lang || "ar") === "en" ? "en" : "ar") as "ar" | "en";
  const cert = await prisma.certificate.findUnique({
    where: { refNumber: ref },
    include: { issuer: { select: userSummarySelect } },
  });
  if (!cert) throw notFound("Certificate");

  const cacheKey = `${cert.refNumber}-${lang}-${cert.revoked ? "r" : "v"}-v1`;
  const file = path.join(CERT_DIR(), `${cacheKey}.png`);
  if (!fs.existsSync(file)) {
    const svg = certSvg(cert, lang);
    const png = new (CertResvg())(svg, {
      font: { fontFiles: certFontFiles, loadSystemFonts: false, defaultFontFamily: "Amiri" },
      fitTo: { mode: "width", value: 1600 },
    }).render().asPng();
    fs.mkdirSync(CERT_DIR(), { recursive: true });
    fs.writeFileSync(file, png);
  }
  res.setHeader("Cache-Control", "public, max-age=86400");
  res.type("png").sendFile(file);
});

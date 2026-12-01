import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { notFound } from "../lib/errors.js";
import { userSummarySelect } from "../lib/serialize.js";
import { me, requireAuth, requireRole } from "../middleware/auth.js";
import { page, pageParams } from "../lib/http.js";

/** Reporting (any user) and the admin/moderation dashboard (README §10, §12). */
export const moderationRouter = Router();

const TARGETS = ["POST", "COMMENT", "USER", "REVIEW", "OPPORTUNITY"] as const;

moderationRouter.post("/reports", requireAuth, async (req, res) => {
  const input = z
    .object({
      targetType: z.enum(TARGETS),
      targetId: z.string().min(1),
      reason: z.enum(["SPAM", "INAPPROPRIATE", "HARASSMENT", "MISINFORMATION", "FAKE_ACCOUNT", "CHILD_SAFETY", "OTHER"]),
      details: z.string().max(2000).optional(),
    })
    .parse(req.body);
  const exists = await targetExists(input.targetType, input.targetId);
  if (!exists) throw notFound("Reported item");
  const report = await prisma.report.create({ data: { ...input, reporterId: me(req).id } });
  res.status(201).json({ report: { id: report.id, status: report.status } });
});

async function targetExists(type: (typeof TARGETS)[number], id: string) {
  switch (type) {
    case "POST": return !!(await prisma.post.findUnique({ where: { id } }));
    case "COMMENT": return !!(await prisma.comment.findUnique({ where: { id } }));
    case "USER": return !!(await prisma.user.findUnique({ where: { id } }));
    case "REVIEW": return !!(await prisma.review.findUnique({ where: { id } }));
    case "OPPORTUNITY": return !!(await prisma.opportunity.findUnique({ where: { id } }));
  }
}

async function setHidden(type: (typeof TARGETS)[number], id: string, hidden: boolean) {
  switch (type) {
    case "POST": await prisma.post.updateMany({ where: { id }, data: { isHidden: hidden } }); break;
    case "COMMENT": await prisma.comment.updateMany({ where: { id }, data: { isHidden: hidden } }); break;
    case "REVIEW": await prisma.review.updateMany({ where: { id }, data: { isHidden: hidden } }); break;
    case "OPPORTUNITY": await prisma.opportunity.updateMany({ where: { id }, data: { isHidden: hidden } }); break;
    case "USER": await prisma.user.updateMany({ where: { id, role: "USER" }, data: { isBanned: hidden } }); break;
  }
}

// ── Admin ──
export const adminRouter = Router();
adminRouter.use(requireAuth, requireRole("ADMIN", "MODERATOR"));

adminRouter.get("/stats", async (_req, res) => {
  const [users, teachers, institutions, posts, recitations, evaluations, openReports, students, opportunities] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { isTeacher: true } }),
      prisma.user.count({ where: { accountType: "INSTITUTION" } }),
      prisma.post.count(),
      prisma.post.count({ where: { type: "RECITATION" } }),
      prisma.recitationEvaluation.count(),
      prisma.report.count({ where: { status: "OPEN" } }),
      prisma.enrollment.count({ where: { status: "ACTIVE" } }),
      prisma.opportunity.count({ where: { isActive: true } }),
    ]);
  res.json({ users, teachers, institutions, posts, recitations, evaluations, openReports, students, opportunities });
});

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
  // Attach a preview of each reported item.
  const withTarget = await Promise.all(
    reports.map(async (r) => {
      let target: unknown = null;
      if (r.targetType === "POST") target = await prisma.post.findUnique({ where: { id: r.targetId }, include: { author: { select: userSummarySelect } } });
      if (r.targetType === "COMMENT") target = await prisma.comment.findUnique({ where: { id: r.targetId }, include: { author: { select: userSummarySelect } } });
      if (r.targetType === "USER") target = await prisma.user.findUnique({ where: { id: r.targetId }, select: userSummarySelect });
      if (r.targetType === "REVIEW") target = await prisma.review.findUnique({ where: { id: r.targetId } });
      if (r.targetType === "OPPORTUNITY") target = await prisma.opportunity.findUnique({ where: { id: r.targetId } });
      return { ...r, target };
    }),
  );
  res.json(page(withTarget, limit));
});

adminRouter.post("/reports/:id/resolve", async (req, res) => {
  const { action, resolution } = z
    .object({ action: z.enum(["HIDE", "DISMISS"]), resolution: z.string().max(1000).optional() })
    .parse(req.body);
  const report = await prisma.report.findUnique({ where: { id: String(req.params.id) } });
  if (!report) throw notFound("Report");
  if (action === "HIDE") await setHidden(report.targetType, report.targetId, true);
  const updated = await prisma.report.update({
    where: { id: report.id },
    data: {
      status: action === "HIDE" ? "RESOLVED" : "DISMISSED",
      resolution,
      resolvedBy: me(req).id,
      resolvedAt: new Date(),
    },
  });
  // Close duplicate open reports on the same target.
  if (action === "HIDE")
    await prisma.report.updateMany({
      where: { targetType: report.targetType, targetId: report.targetId, status: "OPEN" },
      data: { status: "RESOLVED", resolvedBy: me(req).id, resolvedAt: new Date(), resolution: "Duplicate" },
    });
  res.json({ report: updated });
});

adminRouter.post("/content/:type/:id/visibility", async (req, res) => {
  const type = z.enum(TARGETS).parse(String(req.params.type).toUpperCase());
  const { hidden } = z.object({ hidden: z.boolean() }).parse(req.body);
  await setHidden(type, String(req.params.id), hidden);
  res.json({ ok: true });
});

adminRouter.get("/users", async (req, res) => {
  const { limit, cursor } = pageParams(req);
  const { q } = z.object({ q: z.string().optional() }).parse(req.query);
  const users = await prisma.user.findMany({
    where: q
      ? { OR: [{ username: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }, { displayName: { contains: q, mode: "insensitive" } }] }
      : {},
    select: { ...userSummarySelect, email: true, role: true, isBanned: true, createdAt: true, teacherProfile: { select: { isVerified: true } } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  });
  res.json(page(users, limit));
});

adminRouter.patch("/users/:id", async (req, res) => {
  const data = z
    .object({
      isBanned: z.boolean(),
      isVerified: z.boolean(),
      teacherVerified: z.boolean(),
      role: z.enum(["USER", "MODERATOR", "ADMIN"]),
    })
    .partial()
    .parse(req.body);
  const id = String(req.params.id);
  // Only admins may change roles.
  if (data.role && me(req).role !== "ADMIN") delete data.role;
  const { teacherVerified, ...userData } = data;
  const user = await prisma.user.update({ where: { id }, data: userData, select: { ...userSummarySelect, role: true, isBanned: true } });
  if (teacherVerified !== undefined) {
    await prisma.teacherProfile.updateMany({ where: { userId: id }, data: { isVerified: teacherVerified } });
    await prisma.institutionProfile.updateMany({ where: { userId: id }, data: { isVerified: teacherVerified } });
  }
  res.json({ user });
});

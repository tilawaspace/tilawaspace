import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { userSummarySelect } from "../lib/serialize.js";
import { me, requireAuth } from "../middleware/auth.js";
import { page, pageParams } from "../lib/http.js";
export const notificationsRouter = Router();
notificationsRouter.use(requireAuth);
notificationsRouter.get("/", async (req, res) => {
    const { limit, cursor } = pageParams(req);
    const unreadOnly = z.object({ unread: z.enum(["true"]).optional() }).parse(req.query).unread;
    const items = await prisma.notification.findMany({
        where: { userId: me(req).id, ...(unreadOnly ? { readAt: null } : {}) },
        include: { actor: { select: userSummarySelect } },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: limit + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    res.json(page(items, limit));
});
notificationsRouter.get("/unread-count", async (req, res) => {
    const count = await prisma.notification.count({ where: { userId: me(req).id, readAt: null } });
    res.json({ count });
});
notificationsRouter.post("/read", async (req, res) => {
    const { ids } = z.object({ ids: z.array(z.string()).optional() }).parse(req.body ?? {});
    await prisma.notification.updateMany({
        where: { userId: me(req).id, readAt: null, ...(ids ? { id: { in: ids } } : {}) },
        data: { readAt: new Date() },
    });
    res.json({ ok: true });
});
/** Delete one notification. */
notificationsRouter.delete("/:id", async (req, res) => {
    await prisma.notification.deleteMany({ where: { id: String(req.params.id), userId: me(req).id } });
    res.status(204).end();
});
/** Delete all notifications (or only the read ones with ?read=true). */
notificationsRouter.delete("/", async (req, res) => {
    const readOnly = req.query.read === "true";
    await prisma.notification.deleteMany({ where: { userId: me(req).id, ...(readOnly ? { readAt: { not: null } } : {}) } });
    res.status(204).end();
});
//# sourceMappingURL=notifications.js.map
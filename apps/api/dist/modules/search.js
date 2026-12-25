import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { userSummarySelect } from "../lib/serialize.js";
import { optionalAuth } from "../middleware/auth.js";
import { blockedIds } from "../lib/blocks.js";
import { SURAHS } from "../data/surahs.js";
import { postInclude, serializePost, visiblePostsWhere } from "./posts.js";
/** Unified search across people, posts, opportunities and surahs. */
export const searchRouter = Router();
searchRouter.get("/", optionalAuth, async (req, res) => {
    const { q } = z.object({ q: z.string().trim().min(1).max(100) }).parse(req.query);
    const viewerId = req.user?.id;
    const blocked = await blockedIds(viewerId);
    const ci = { contains: q, mode: "insensitive" };
    const [users, posts, opportunities] = await Promise.all([
        prisma.user.findMany({
            where: { isBanned: false, id: { notIn: blocked }, OR: [{ displayName: ci }, { username: ci }, { city: ci }] },
            select: userSummarySelect,
            take: 10,
        }),
        prisma.post.findMany({
            where: { AND: [await visiblePostsWhere(viewerId), { content: ci }] },
            include: postInclude(viewerId),
            orderBy: { createdAt: "desc" },
            take: 10,
        }),
        prisma.opportunity.findMany({
            where: { isHidden: false, isActive: true, OR: [{ title: ci }, { description: ci }] },
            include: { author: { select: userSummarySelect } },
            take: 10,
        }),
    ]);
    const lq = q.toLowerCase();
    const surahs = SURAHS.filter((s) => s.nameAr.includes(q) || s.nameTranslit.toLowerCase().includes(lq) || s.nameEn.toLowerCase().includes(lq) || String(s.number) === q).slice(0, 10);
    res.json({ users, posts: posts.map(serializePost), opportunities, surahs });
});
//# sourceMappingURL=search.js.map
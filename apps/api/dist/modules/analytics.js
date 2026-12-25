import { Router } from "express";
import crypto from "node:crypto";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { config } from "../config.js";
/**
 * Privacy-friendly, first-party visit counting. No cookies, no IP addresses stored:
 * a visitor is a keyed hash of (day, IP, user-agent) that cannot be reversed and
 * changes every day, so people cannot be tracked across days.
 */
export const analyticsRouter = Router();
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|preview|headless|lighthouse|monitor|curl|wget|python|axios|node-fetch/i;
const limiter = rateLimit({ windowMs: 60_000, limit: config.isTest ? 10_000 : 120, standardHeaders: true, legacyHeaders: false, message: { error: { code: "RATE_LIMITED", message: "Too many requests, please try again later." } } });
export const utcDay = (d = new Date()) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
analyticsRouter.post("/visit", limiter, async (req, res) => {
    z.object({ path: z.string().max(300).optional() }).parse(req.body ?? {});
    const ua = String(req.headers["user-agent"] ?? "");
    if (!ua || BOT.test(ua) || req.headers["dnt"] === "1") {
        res.status(204).end();
        return;
    }
    const day = utcDay();
    const visitorHash = crypto
        .createHmac("sha256", config.jwtSecret)
        .update(`${day.toISOString().slice(0, 10)}|${req.ip}|${ua}`)
        .digest("hex")
        .slice(0, 32);
    await prisma.$transaction([
        prisma.dailyVisitor.createMany({ data: [{ day, visitorHash }], skipDuplicates: true }),
        prisma.dailyStat.upsert({ where: { day }, create: { day, pageViews: 1 }, update: { pageViews: { increment: 1 } } }),
    ]);
    res.status(204).end();
});
//# sourceMappingURL=analytics.js.map
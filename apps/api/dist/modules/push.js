import { Router } from "express";
import { z } from "zod";
import rateLimit from "express-rate-limit";
import { prisma } from "../lib/prisma.js";
import { me, requireAuth, requireRole } from "../middleware/auth.js";
import { badRequest, notFound } from "../lib/errors.js";
import { audit } from "../lib/audit.js";
import { config } from "../config.js";
import { deliverToUsers, fcmConfigured, hmsConfigured } from "../lib/push.js";
import { normalizeCountry } from "./geo.js";
/**
 * Push notifications.
 *   /push/config            public: what the web client needs to subscribe
 *   /push/devices           members register / remove their devices (web, Android, iOS, Huawei)
 *   /admin/push/*           admins compose broadcasts with audience targeting and scheduling
 */
export const pushRouter = Router();
const MAX_DEVICES_PER_USER = 20;
const deviceLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: config.isTest ? 10_000 : 60, standardHeaders: true, legacyHeaders: false, message: { error: { code: "RATE_LIMITED", message: "Too many requests, please try again later." } } });
pushRouter.get("/push/config", (_req, res) => {
    res.json({
        web: { enabled: fcmConfigured() && !!process.env.FIREBASE_VAPID_KEY, vapidKey: process.env.FIREBASE_VAPID_KEY ?? null },
    });
});
const deviceSchema = z.object({
    token: z.string().trim().min(20).max(4096),
    platform: z.enum(["WEB", "ANDROID", "IOS", "HUAWEI"]),
    provider: z.enum(["FCM", "HMS"]).optional(),
    locale: z.string().trim().max(10).optional(),
    appVersion: z.string().trim().max(40).optional(),
});
pushRouter.post("/push/devices", requireAuth, deviceLimiter, async (req, res) => {
    const input = deviceSchema.parse(req.body);
    const userId = me(req).id;
    // Huawei phones without Google services register an HMS token; everything else uses FCM.
    const provider = input.provider ?? (input.platform === "HUAWEI" ? "HMS" : "FCM");
    const userAgent = String(req.headers["user-agent"] ?? "").slice(0, 300) || null;
    // A token moves with whoever is signed in on that device now.
    const device = await prisma.deviceToken.upsert({
        where: { token: input.token },
        create: { userId, token: input.token, platform: input.platform, provider, locale: input.locale, appVersion: input.appVersion, userAgent },
        update: { userId, platform: input.platform, provider, locale: input.locale, appVersion: input.appVersion, userAgent, failures: 0, lastSeenAt: new Date() },
    });
    const extra = await prisma.deviceToken.findMany({
        where: { userId },
        orderBy: { lastSeenAt: "desc" },
        skip: MAX_DEVICES_PER_USER,
        select: { id: true },
    });
    if (extra.length)
        await prisma.deviceToken.deleteMany({ where: { id: { in: extra.map((d) => d.id) } } });
    res.status(201).json({ device: { id: device.id, platform: device.platform, provider: device.provider } });
});
pushRouter.delete("/push/devices", requireAuth, async (req, res) => {
    const { token } = z.object({ token: z.string().min(1).max(4096) }).parse(req.body);
    const { count } = await prisma.deviceToken.deleteMany({ where: { token, userId: me(req).id } });
    res.json({ removed: count });
});
pushRouter.get("/push/devices", requireAuth, async (req, res) => {
    const devices = await prisma.deviceToken.findMany({
        where: { userId: me(req).id },
        orderBy: { lastSeenAt: "desc" },
        select: { id: true, platform: true, provider: true, appVersion: true, userAgent: true, createdAt: true, lastSeenAt: true },
    });
    res.json({ devices });
});
pushRouter.delete("/push/devices/:id", requireAuth, async (req, res) => {
    const { count } = await prisma.deviceToken.deleteMany({ where: { id: String(req.params.id), userId: me(req).id } });
    if (!count)
        throw notFound("Device");
    res.json({ removed: count });
});
// ── Admin broadcasts ─────────────────────────────────────────────────
const link = z
    .string()
    .trim()
    .max(500)
    .refine((v) => (v.startsWith("/") && !v.startsWith("//")) || /^https:\/\/[^\s]+$/.test(v), "Link must be a site path (/…) or an https:// URL");
const image = z
    .string()
    .trim()
    .max(500)
    .refine((v) => /^https:\/\/[^\s]+$/.test(v) || /^\/uploads\/[\w./-]+$/.test(v), "Image must be an https:// URL or an uploaded image");
export const audienceSchema = z
    .object({
    kind: z.enum(["all", "filtered", "users"]),
    roles: z.array(z.enum(["USER", "MODERATOR", "ADMIN"])).max(3).optional(),
    accountTypes: z.array(z.enum(["PERSONAL", "INSTITUTION"])).max(2).optional(),
    genders: z.array(z.enum(["MALE", "FEMALE"])).max(2).optional(),
    countries: z.array(z.string().max(80)).max(50).optional(),
    locales: z.array(z.enum(["ar", "en"])).max(2).optional(),
    platforms: z.array(z.enum(["WEB", "ANDROID", "IOS", "HUAWEI"])).max(4).optional(),
    teachersOnly: z.boolean().optional(),
    reviewersOnly: z.boolean().optional(),
    parentsOnly: z.boolean().optional(),
    verifiedOnly: z.boolean().optional(),
    activeWithinDays: z.number().int().min(1).max(365).optional(),
    usernames: z.array(z.string().trim().toLowerCase().max(30)).max(500).optional(),
})
    .refine((a) => a.kind !== "users" || (a.usernames && a.usernames.length > 0), { message: "Add at least one username", path: ["usernames"] });
const campaignSchema = z
    .object({
    titleAr: z.string().trim().min(1).max(80),
    bodyAr: z.string().trim().min(1).max(300),
    titleEn: z.string().trim().max(80).optional().transform((v) => v || undefined),
    bodyEn: z.string().trim().max(300).optional().transform((v) => v || undefined),
    link: link.optional().or(z.literal("").transform(() => undefined)),
    imageUrl: image.optional().or(z.literal("").transform(() => undefined)),
    audience: audienceSchema,
    inApp: z.boolean().default(true),
    scheduledAt: z.coerce.date().optional(),
})
    .refine((c) => !c.titleEn === !c.bodyEn, { message: "Fill both the English title and body, or neither", path: ["titleEn"] });
/** Members matching an audience (banned accounts are never included). */
export function audienceWhere(a) {
    const where = [{ isBanned: false, bannedAt: null }];
    if (a.kind === "users") {
        where.push({ username: { in: a.usernames ?? [] } });
    }
    else if (a.kind === "filtered") {
        if (a.roles?.length)
            where.push({ role: { in: a.roles } });
        if (a.accountTypes?.length)
            where.push({ accountType: { in: a.accountTypes } });
        if (a.genders?.length)
            where.push({ gender: { in: a.genders } });
        if (a.countries?.length) {
            const names = a.countries.map((c) => normalizeCountry(c) ?? c);
            where.push({ country: { in: names } });
        }
        if (a.locales?.length)
            where.push({ locale: { in: a.locales } });
        if (a.teachersOnly)
            where.push({ isTeacher: true });
        if (a.reviewersOnly)
            where.push({ reviewerProfile: { isNot: null } });
        if (a.parentsOnly)
            where.push({ children: { some: {} } });
        if (a.verifiedOnly)
            where.push({ isVerified: true });
        if (a.activeWithinDays)
            where.push({ lastSeenAt: { gte: new Date(Date.now() - a.activeWithinDays * 86_400_000) } });
        if (a.platforms?.length)
            where.push({ deviceTokens: { some: { platform: { in: a.platforms } } } });
    }
    return { AND: where };
}
/** Devices of those members that will actually receive the push (opt-outs and platform filter applied). */
function deviceWhere(a, userIds) {
    return {
        userId: { in: userIds },
        ...(a.kind === "filtered" && a.platforms?.length ? { platform: { in: a.platforms } } : {}),
        user: { OR: [{ notificationPrefs: { is: null } }, { notificationPrefs: { is: { push: true, announcements: true } } }] },
    };
}
async function countAudience(a) {
    const users = await prisma.user.findMany({ where: audienceWhere(a), select: { id: true } });
    const ids = users.map((u) => u.id);
    const byPlatform = await prisma.deviceToken.groupBy({ by: ["platform"], where: deviceWhere(a, ids), _count: { _all: true } });
    const platforms = Object.fromEntries(byPlatform.map((p) => [p.platform, p._count._all]));
    const devices = byPlatform.reduce((n, p) => n + p._count._all, 0);
    return { users: ids.length, devices, platforms };
}
const absoluteImage = (img) => (img && img.startsWith("/") ? config.appUrl.replace(/\/$/, "") + img : img ?? null);
function campaignMessage(c) {
    return (lang) => ({
        title: (lang === "en" && c.titleEn) || c.titleAr,
        body: (lang === "en" && c.bodyEn) || c.bodyAr,
        link: c.link || "/notifications",
        image: absoluteImage(c.imageUrl),
        tag: `campaign-${c.id}`,
        data: { type: "ANNOUNCEMENT", campaignId: c.id },
    });
}
/** Send one campaign. Safe to call concurrently: only one caller wins the SCHEDULED → SENDING switch. */
export async function runCampaign(id) {
    const claimed = await prisma.pushCampaign.updateMany({
        where: { id, status: "SCHEDULED", scheduledAt: { lte: new Date() } },
        data: { status: "SENDING", startedAt: new Date() },
    });
    if (!claimed.count)
        return;
    const c = await prisma.pushCampaign.findUniqueOrThrow({ where: { id } });
    try {
        const audience = audienceSchema.parse(c.audience);
        const users = await prisma.user.findMany({ where: audienceWhere(audience), select: { id: true } });
        const ids = users.map((u) => u.id);
        if (c.inApp && ids.length) {
            for (let i = 0; i < ids.length; i += 1000) {
                await prisma.notification.createMany({
                    data: ids.slice(i, i + 1000).map((userId) => ({
                        userId,
                        actorId: null,
                        type: "ANNOUNCEMENT",
                        entityId: c.id,
                        data: { titleAr: c.titleAr, bodyAr: c.bodyAr, titleEn: c.titleEn, bodyEn: c.bodyEn, link: c.link, imageUrl: c.imageUrl },
                    })),
                });
            }
        }
        const devices = await prisma.deviceToken.findMany({ where: deviceWhere(audience, ids), select: { userId: true } });
        const stats = await deliverToUsers([...new Set(devices.map((d) => d.userId))], campaignMessage(c), {
            platforms: audience.kind === "filtered" ? audience.platforms : undefined,
        });
        await prisma.pushCampaign.update({
            where: { id },
            data: { status: "SENT", sentAt: new Date(), targetUsers: ids.length, targetDevices: stats.devices, successCount: stats.success, failureCount: stats.failure },
        });
    }
    catch (e) {
        await prisma.pushCampaign.update({ where: { id }, data: { status: "FAILED", error: String(e.message).slice(0, 500) } });
    }
}
/** Run due campaigns; called on an interval by the server process. */
export async function runDueCampaigns() {
    // A campaign stuck in SENDING (process restarted mid-send) is marked failed after 30 minutes.
    await prisma.pushCampaign.updateMany({
        where: { status: "SENDING", startedAt: { lt: new Date(Date.now() - 30 * 60_000) } },
        data: { status: "FAILED", error: "Interrupted" },
    });
    const due = await prisma.pushCampaign.findMany({ where: { status: "SCHEDULED", scheduledAt: { lte: new Date() } }, select: { id: true }, take: 5 });
    for (const d of due)
        await runCampaign(d.id);
}
const admin = [requireAuth, requireRole("ADMIN")];
pushRouter.get("/admin/push/overview", ...admin, async (_req, res) => {
    const [byPlatform, optedOut, members] = await Promise.all([
        prisma.deviceToken.groupBy({ by: ["platform"], _count: { _all: true } }),
        prisma.notificationPreference.count({ where: { OR: [{ push: false }, { announcements: false }] } }),
        prisma.deviceToken.findMany({ distinct: ["userId"], select: { userId: true } }),
    ]);
    res.json({
        providers: { fcm: fcmConfigured(), hms: hmsConfigured(), webVapid: !!process.env.FIREBASE_VAPID_KEY },
        devices: Object.fromEntries(byPlatform.map((p) => [p.platform, p._count._all])),
        membersWithDevices: members.length,
        optedOut,
    });
});
pushRouter.post("/admin/push/audience", ...admin, async (req, res) => {
    const a = audienceSchema.parse(req.body);
    const { users, devices, platforms } = await countAudience(a);
    let unknownUsernames = [];
    if (a.kind === "users") {
        const found = await prisma.user.findMany({ where: { username: { in: a.usernames } }, select: { username: true } });
        const set = new Set(found.map((u) => u.username));
        unknownUsernames = (a.usernames ?? []).filter((u) => !set.has(u));
    }
    res.json({ users, devices, platforms, unknownUsernames });
});
pushRouter.get("/admin/push/campaigns", ...admin, async (_req, res) => {
    const campaigns = await prisma.pushCampaign.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
        include: { createdBy: { select: { username: true, displayName: true } } },
    });
    res.json({ campaigns });
});
pushRouter.post("/admin/push/campaigns", ...admin, async (req, res) => {
    const input = campaignSchema.parse(req.body);
    if (input.scheduledAt && input.scheduledAt.getTime() > Date.now() + 90 * 86_400_000)
        throw badRequest("Schedule at most 90 days ahead");
    const { users } = await countAudience(input.audience);
    if (!users)
        throw badRequest("No members match this audience");
    const c = await prisma.pushCampaign.create({
        data: {
            createdById: me(req).id,
            titleAr: input.titleAr,
            bodyAr: input.bodyAr,
            titleEn: input.titleEn,
            bodyEn: input.bodyEn,
            link: input.link,
            imageUrl: input.imageUrl,
            audience: input.audience,
            inApp: input.inApp,
            scheduledAt: input.scheduledAt && input.scheduledAt > new Date() ? input.scheduledAt : new Date(),
            targetUsers: users,
        },
    });
    await audit(me(req).id, "PUSH_CAMPAIGN", "PushCampaign", c.id, `${c.titleAr} → ${users} members`);
    const sendNow = c.scheduledAt <= new Date();
    if (sendNow)
        await runCampaign(c.id);
    res.status(201).json({ campaign: await prisma.pushCampaign.findUnique({ where: { id: c.id } }) });
});
pushRouter.post("/admin/push/campaigns/:id/cancel", ...admin, async (req, res) => {
    const { count } = await prisma.pushCampaign.updateMany({ where: { id: String(req.params.id), status: "SCHEDULED" }, data: { status: "CANCELLED" } });
    if (!count)
        throw badRequest("Only scheduled campaigns can be cancelled");
    await audit(me(req).id, "PUSH_CAMPAIGN_CANCEL", "PushCampaign", String(req.params.id));
    res.json({ cancelled: true });
});
/** Send the draft to the admin's own devices only. */
pushRouter.post("/admin/push/test", ...admin, async (req, res) => {
    const input = campaignSchema.parse({ ...req.body, audience: { kind: "all" } });
    const stats = await deliverToUsers([me(req).id], campaignMessage({ id: "test", ...input, titleEn: input.titleEn ?? null, bodyEn: input.bodyEn ?? null, link: input.link ?? null, imageUrl: input.imageUrl ?? null }));
    res.json(stats);
});
//# sourceMappingURL=push.js.map
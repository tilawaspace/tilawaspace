import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { me, requireAuth, requireRole } from "../middleware/auth.js";
import { audit } from "../lib/audit.js";
import { SIZE_LIMITS } from "./uploads.js";

/** Admin-editable public links: app stores and social accounts. Empty = not available (hidden). */
export const settingsRouter = Router();

const SOCIAL = ["x", "facebook", "instagram", "youtube", "tiktok", "telegram", "whatsapp"] as const;
const APPS = ["android", "ios", "huawei"] as const;

// Only https:// links (no javascript:, data:, etc.); empty string means "not available".
const link = z.union([z.literal(""), z.url({ protocol: /^https$/, message: "Links must start with https://" }).max(500)]);

const linksSchema = z.object({
  social: z.object(Object.fromEntries(SOCIAL.map((k) => [k, link])) as Record<(typeof SOCIAL)[number], typeof link>),
  apps: z.object(Object.fromEntries(APPS.map((k) => [k, link])) as Record<(typeof APPS)[number], typeof link>),
});
export type SiteLinks = z.infer<typeof linksSchema>;

/** Nothing is shown until the admin enters the real links in the dashboard. */
export const DEFAULT_LINKS: SiteLinks = {
  social: { x: "", facebook: "", instagram: "", youtube: "", tiktok: "", telegram: "", whatsapp: "" },
  apps: { android: "", ios: "", huawei: "" },
};

/** Placeholder links shipped by earlier versions: never shown, even if they were saved. */
const PLACEHOLDERS = new Set([
  "https://x.com/tilawaspace", "https://www.facebook.com/tilawaspace", "https://www.instagram.com/tilawaspace",
  "https://www.youtube.com/@tilawaspace", "https://www.tiktok.com/@tilawaspace", "https://t.me/tilawaspace",
  "https://play.google.com/store/apps/details?id=com.tilawaspace.app",
  "https://apps.apple.com/app/tilawaspace/id0000000000", "https://appgallery.huawei.com/app/C000000000",
]);
const real = <T extends Record<string, string>>(o: T): T =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [k, PLACEHOLDERS.has(v) ? "" : v])) as T;

export async function getLinks(): Promise<SiteLinks> {
  const row = await prisma.siteSetting.findUnique({ where: { key: "links" } });
  const parsed = row ? linksSchema.safeParse(row.value) : null;
  const links = parsed?.success ? parsed.data : DEFAULT_LINKS;
  return { social: real(links.social), apps: real(links.apps) };
}

settingsRouter.get("/settings/public", async (_req, res) => {
  res.set("Cache-Control", "public, max-age=60");
  const mb = (n: number) => Math.floor(n / 1024 / 1024);
  res.json({ links: await getLinks(), uploadLimitsMb: { IMAGE: mb(SIZE_LIMITS.IMAGE), AUDIO: mb(SIZE_LIMITS.AUDIO), VIDEO: mb(SIZE_LIMITS.VIDEO) } });
});

settingsRouter.put("/admin/settings/links", requireAuth, requireRole("ADMIN"), async (req, res) => {
  const value = linksSchema.parse(req.body);
  await prisma.siteSetting.upsert({
    where: { key: "links" },
    create: { key: "links", value, updatedBy: me(req).id },
    update: { value, updatedBy: me(req).id },
  });
  await audit(me(req).id, "SETTINGS_UPDATED", "SETTINGS", "links");
  res.json({ links: value });
});

/**
 * Which app store fits this device. Huawei phones (AppGallery / HarmonyOS) get AppGallery
 * when it is listed, otherwise Google Play; other Android → Google Play; iPhone/iPad → App Store.
 * Returns null for computers or when the matching store has no link yet.
 */
export function storeForUserAgent(ua: string, apps: SiteLinks["apps"]): string | null {
  const isHuawei = /HuaweiBrowser|HMSCore|HarmonyOS|OpenHarmony|\bHUAWEI\b|\bHONOR\b/i.test(ua);
  const isAndroid = /Android/i.test(ua) || isHuawei;
  // iPadOS 13+ reports itself as a Mac; it is still told apart by "Mobile" in Safari's UA.
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && /Mobile\//i.test(ua));
  if (isHuawei && apps.huawei) return apps.huawei;
  if (isAndroid) return apps.android || null;
  if (isIOS) return apps.ios || null;
  return null;
}

/** Smart download link: /app redirects to the right store for the visitor's device. */
export const appRedirect: import("express").RequestHandler = async (req, res, next) => {
  const url = storeForUserAgent(String(req.headers["user-agent"] ?? ""), (await getLinks()).apps);
  if (url) {
    res.set("Cache-Control", "no-store");
    res.redirect(302, url);
    return;
  }
  next(); // computers / no link yet: the website's /app page lists every available store
};

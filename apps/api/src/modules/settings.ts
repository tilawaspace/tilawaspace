import fs from "node:fs";
import path from "node:path";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { me, requireAuth, requireRole } from "../middleware/auth.js";
import { audit } from "../lib/audit.js";
import { SIZE_LIMITS } from "./uploads.js";
import { config } from "../config.js";

/** Admin-editable public links: app stores and social accounts. Empty = not available (hidden). */
export const settingsRouter = Router();

const SOCIAL = ["x", "facebook", "instagram", "youtube", "tiktok", "telegram", "whatsapp"] as const;
const APPS = ["android", "ios", "huawei", "apk"] as const;

// Only https:// links (no javascript:, data:, etc.); empty string means "not available".
const link = z.union([z.literal(""), z.url({ protocol: /^https$/, message: "Links must start with https://" }).max(500)]);

const linksSchema = z.object({
  social: z.object(Object.fromEntries(SOCIAL.map((k) => [k, link])) as Record<(typeof SOCIAL)[number], typeof link>),
  // .default(""): links saved before a store was added still parse.
  apps: z.object(Object.fromEntries(APPS.map((k) => [k, link.default("")])) as Record<(typeof APPS)[number], ReturnType<typeof link.default>>),
  /** Site media: the adhan recording played at prayer time (an https audio link). */
  media: z.object({ adhan: link.default("") }).default({ adhan: "" }),
});
export type SiteLinks = z.infer<typeof linksSchema>;

/** Nothing is shown until the admin enters the real links in the dashboard. */
export const DEFAULT_LINKS: SiteLinks = {
  social: { x: "", facebook: "", instagram: "", youtube: "", tiktok: "", telegram: "", whatsapp: "" },
  apps: { android: "", ios: "", huawei: "", apk: "" },
  media: { adhan: "" },
};

/**
 * Placeholder app links shipped by earlier versions. The two with all-zero ids can never be real.
 * The Google Play one could become real, so it is only hidden until an admin saves the links.
 * Social links are never filtered: whatever the admin saves is shown.
 */
const FAKE_APP_LINKS = new Set(["https://apps.apple.com/app/tilawaspace/id0000000000", "https://appgallery.huawei.com/app/C000000000"]);
const OLD_PLAY_PLACEHOLDER = "https://play.google.com/store/apps/details?id=com.tilawaspace.app";
const REVIEWED_KEY = "links.reviewed";

let apkCheck: { at: number; exists: boolean } | null = null;
/** Is the APK built by the deploy present next to the website files? (checked once a minute) */
function builtApkExists() {
  if (apkCheck && Date.now() - apkCheck.at < 60_000) return apkCheck.exists;
  const webDist = path.resolve(process.env.WEB_DIST ?? path.join(process.cwd(), "../web/dist"));
  apkCheck = { at: Date.now(), exists: fs.existsSync(path.join(webDist, "downloads", "tilawaspace.apk")) };
  return apkCheck.exists;
}

export interface ApkInfo { versionName: string | null; versionCode: number | null; builtAt: string | null; size: number }
let apkInfoCache: { at: number; info: ApkInfo | null } | null = null;
/** Version, build date and size of the APK published with the site (from downloads/android.json + the file). */
export function builtApkInfo(): ApkInfo | null {
  if (apkInfoCache && Date.now() - apkInfoCache.at < 60_000) return apkInfoCache.info;
  const dir = path.join(path.resolve(process.env.WEB_DIST ?? path.join(process.cwd(), "../web/dist")), "downloads");
  let info: ApkInfo | null = null;
  try {
    const stat = fs.statSync(path.join(dir, "tilawaspace.apk"));
    let meta: { versionName?: string; versionCode?: number; builtAt?: string } = {};
    try { meta = JSON.parse(fs.readFileSync(path.join(dir, "android.json"), "utf8")); } catch { /* older deploys have no metadata */ }
    info = {
      versionName: meta.versionName ?? null,
      versionCode: typeof meta.versionCode === "number" ? meta.versionCode : null,
      builtAt: meta.builtAt ?? stat.mtime.toISOString(),
      size: stat.size,
    };
  } catch { info = null; }
  apkInfoCache = { at: Date.now(), info };
  return info;
}

export async function getLinks(): Promise<SiteLinks> {
  const [row, reviewed] = await Promise.all([
    prisma.siteSetting.findUnique({ where: { key: "links" } }),
    prisma.siteSetting.findUnique({ where: { key: REVIEWED_KEY } }),
  ]);
  const parsed = row ? linksSchema.safeParse(row.value) : null;
  const links = parsed?.success ? parsed.data : DEFAULT_LINKS;
  const fake = (v: string) => FAKE_APP_LINKS.has(v) || (!reviewed && v === OLD_PLAY_PLACEHOLDER);
  const apps = Object.fromEntries(Object.entries(links.apps).map(([k, v]) => [k, fake(v) ? "" : v])) as SiteLinks["apps"];
  // The deploy publishes the Android app with the site: offer it when no APK link was set by hand.
  if (!apps.apk && builtApkExists()) apps.apk = `${config.appUrl.replace(/\/$/, "")}/downloads/tilawaspace.apk`;
  return { social: links.social, apps, media: links.media };
}

settingsRouter.get("/settings/public", async (_req, res) => {
  res.set("Cache-Control", "public, max-age=60");
  const mb = (n: number) => Math.floor(n / 1024 / 1024);
  res.json({ links: await getLinks(), apk: builtApkInfo(), uploadLimitsMb: { IMAGE: mb(SIZE_LIMITS.IMAGE), AUDIO: mb(SIZE_LIMITS.AUDIO), VIDEO: mb(SIZE_LIMITS.VIDEO) } });
});

settingsRouter.put("/admin/settings/links", requireAuth, requireRole("ADMIN"), async (req, res) => {
  const value = linksSchema.parse(req.body);
  await prisma.siteSetting.upsert({
    where: { key: "links" },
    create: { key: "links", value, updatedBy: me(req).id },
    update: { value, updatedBy: me(req).id },
  });
  const at = { at: new Date().toISOString() };
  await prisma.siteSetting.upsert({ where: { key: REVIEWED_KEY }, create: { key: REVIEWED_KEY, value: at }, update: { value: at } });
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
  if (isAndroid) return apps.android || apps.apk || null;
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

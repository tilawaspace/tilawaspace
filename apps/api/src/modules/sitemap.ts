/**
 * /sitemap.xml for search engines: the main pages, all 114 surahs of the reader, teacher and
 * institution profiles, and recent public posts. Built on request and cached for an hour.
 */
import type { Request, Response } from "express";
import { prisma } from "../lib/prisma.js";
import { config } from "../config.js";

const STATIC: Array<[string, string, number]> = [
  ["/", "daily", 1.0], ["/explore", "hourly", 0.9], ["/teachers", "daily", 0.9], ["/institutions", "weekly", 0.7],
  ["/opportunities", "daily", 0.7], ["/utilities", "weekly", 0.8], ["/qibla", "monthly", 0.6], ["/zakat", "monthly", 0.7], ["/app", "monthly", 0.6],
  ["/download-apk", "monthly", 0.5], ["/ai-tasmee", "monthly", 0.5], ["/contact", "yearly", 0.3],
  ["/terms", "yearly", 0.2], ["/privacy", "yearly", 0.2],
];

let cache: { at: number; xml: string } | null = null;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function sitemapHandler(req: Request, res: Response) {
  if (!cache || Date.now() - cache.at > 3600_000) {
    const base = (config.isProd ? config.appUrl : `${req.protocol}://${req.get("host")}`).replace(/\/$/, "");
    const [profiles, posts] = await Promise.all([
      prisma.user.findMany({
        where: { isBanned: false, isPrivate: false, OR: [{ isTeacher: true }, { accountType: "INSTITUTION" }, { isVerified: true }] },
        select: { username: true, updatedAt: true },
        orderBy: { updatedAt: "desc" },
        take: 5000,
      }),
      prisma.post.findMany({
        where: { visibility: "PUBLIC", isHidden: false, author: { isBanned: false, isPrivate: false } },
        select: { id: true, updatedAt: true },
        orderBy: { createdAt: "desc" },
        take: 10000,
      }),
    ]);
    const url = (loc: string, changefreq: string, priority: number, lastmod?: Date) =>
      `<url><loc>${esc(base + loc)}</loc>${lastmod ? `<lastmod>${lastmod.toISOString().slice(0, 10)}</lastmod>` : ""}<changefreq>${changefreq}</changefreq><priority>${priority.toFixed(1)}</priority></url>`;
    const rows = [
      ...STATIC.map(([p, f, pr]) => url(p, f, pr)),
      ...Array.from({ length: 114 }, (_, i) => url(`/quran/${i + 1}`, "yearly", 0.7)),
      ...profiles.map((u) => url(`/u/${encodeURIComponent(u.username)}`, "weekly", 0.6, u.updatedAt)),
      ...posts.map((p) => url(`/p/${p.id}`, "monthly", 0.5, p.updatedAt)),
    ];
    cache = { at: Date.now(), xml: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join("\n")}\n</urlset>\n` };
  }
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.send(cache.xml);
}

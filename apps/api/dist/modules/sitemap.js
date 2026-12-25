import { prisma } from "../lib/prisma.js";
import { config } from "../config.js";
import { SURAHS } from "../data/surahs.js";
import { cityPath, prayerCities } from "./prayer-cities.js";
const PARTS = ["pages", "quran", "prayer", "profiles", "posts"];
const STATIC = [
    ["/", "daily", 1.0], ["/explore", "hourly", 0.9], ["/teachers", "daily", 0.9], ["/institutions", "weekly", 0.8],
    ["/opportunities", "daily", 0.8], ["/utilities", "daily", 0.9], ["/azkar", "weekly", 0.9],
    ["/tasbih", "monthly", 0.9], ["/qibla", "monthly", 0.8], ["/zakat", "monthly", 0.8], ["/tasks", "weekly", 0.7],
    ["/app", "monthly", 0.6], ["/download-apk", "monthly", 0.6], ["/contact", "yearly", 0.3],
    ["/terms", "yearly", 0.2], ["/privacy", "yearly", 0.2], ["/delete-account", "yearly", 0.1],
];
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
const day = (d) => d.toISOString().slice(0, 10);
const cache = new Map();
const TTL = 3600_000;
function baseUrl(req) {
    return (config.isProd ? config.appUrl : `${req.protocol}://${req.get("host")}`).replace(/\/$/, "");
}
const abs = (base, u) => (/^https?:\/\//.test(u) ? u : `${base}${u.startsWith("/") ? "" : "/"}${u}`);
const urlset = (base, rows) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${rows
    .map((r) => `<url><loc>${esc(base + r.loc)}</loc>${r.lastmod ? `<lastmod>${day(r.lastmod)}</lastmod>` : ""}${r.changefreq ? `<changefreq>${r.changefreq}</changefreq>` : ""}${r.priority != null ? `<priority>${r.priority.toFixed(1)}</priority>` : ""}${(r.images ?? [])
    .map((i) => `<image:image><image:loc>${esc(i.loc)}</image:loc>${i.title ? `<image:title>${esc(i.title)}</image:title>` : ""}</image:image>`).join("")}</url>`)
    .join("\n")}\n</urlset>\n`;
async function build(part, base) {
    if (part === "pages") {
        const [latestPost, opportunities] = await Promise.all([
            prisma.post.findFirst({ where: { visibility: "PUBLIC", isHidden: false }, select: { updatedAt: true }, orderBy: { updatedAt: "desc" } }),
            prisma.opportunity.findMany({ where: { isActive: true, isHidden: false }, select: { id: true, updatedAt: true }, orderBy: { updatedAt: "desc" }, take: 5000 }),
        ]);
        const rows = [
            ...STATIC.map(([loc, changefreq, priority]) => ({ loc, changefreq, priority, lastmod: loc === "/" || loc === "/explore" ? latestPost?.updatedAt : undefined })),
            ...opportunities.map((o) => ({ loc: `/opportunities/${o.id}`, lastmod: o.updatedAt, changefreq: "weekly", priority: 0.6 })),
        ];
        return { xml: urlset(base, rows), lastmod: latestPost?.updatedAt ?? opportunities[0]?.updatedAt };
    }
    if (part === "quran") {
        const rows = SURAHS.map((s) => ({ loc: `/quran/${s.number}`, changefreq: "yearly", priority: s.number === 1 || s.number === 2 || s.number === 18 || s.number === 36 || s.number === 67 ? 0.8 : 0.7 }));
        return { xml: urlset(base, rows) };
    }
    if (part === "prayer") {
        // Times change every day; the biggest cities first, with a higher priority.
        const rows = prayerCities().map((c) => ({ loc: cityPath(c), changefreq: "daily", priority: c.population >= 1_000_000 ? 0.8 : c.population >= 300_000 ? 0.7 : 0.6 }));
        return { xml: urlset(base, [{ loc: "/prayer-times", changefreq: "weekly", priority: 0.9 }, ...rows]) };
    }
    if (part === "profiles") {
        const users = await prisma.user.findMany({
            where: { isBanned: false, isPrivate: false, OR: [{ isTeacher: true }, { accountType: "INSTITUTION" }, { isVerified: true }] },
            select: { username: true, displayName: true, avatarUrl: true, updatedAt: true, accountType: true },
            orderBy: { updatedAt: "desc" },
            take: 20000,
        });
        const rows = users.map((u) => ({
            loc: `/u/${encodeURIComponent(u.username)}`, lastmod: u.updatedAt, changefreq: "weekly", priority: u.accountType === "INSTITUTION" ? 0.7 : 0.6,
            images: u.avatarUrl ? [{ loc: abs(base, u.avatarUrl), title: u.displayName }] : undefined,
        }));
        return { xml: urlset(base, rows), lastmod: users[0]?.updatedAt };
    }
    const posts = await prisma.post.findMany({
        where: { visibility: "PUBLIC", isHidden: false, author: { isBanned: false, isPrivate: false } },
        select: { id: true, updatedAt: true, mediaKind: true, mediaUrl: true, author: { select: { displayName: true } } },
        orderBy: { createdAt: "desc" },
        take: 20000,
    });
    const rows = posts.map((p) => ({
        loc: `/p/${p.id}`, lastmod: p.updatedAt, changefreq: "monthly", priority: 0.5,
        images: [{ loc: p.mediaKind === "IMAGE" && p.mediaUrl ? abs(base, p.mediaUrl) : `${base}/api/v1/og/post/${p.id}.png`, title: p.author.displayName }],
    }));
    return { xml: urlset(base, rows), lastmod: posts.reduce((m, p) => (!m || p.updatedAt > m ? p.updatedAt : m), undefined) };
}
const lastmods = new Map();
async function get(part, base) {
    const hit = cache.get(part);
    if (hit && Date.now() - hit.at < TTL)
        return hit.xml;
    const { xml, lastmod } = await build(part, base);
    cache.set(part, { at: Date.now(), xml });
    lastmods.set(part, lastmod);
    return xml;
}
function send(res, xml) {
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.setHeader("X-Robots-Tag", "noindex");
    res.send(xml);
}
/** /sitemap.xml — the index of the parts below. */
export async function sitemapHandler(req, res) {
    const base = baseUrl(req);
    await Promise.all(PARTS.map((p) => get(p, base))); // fills lastmods
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PARTS.map((p) => {
        const lm = lastmods.get(p);
        return `<sitemap><loc>${base}/sitemaps/${p}.xml</loc>${lm ? `<lastmod>${lm.toISOString()}</lastmod>` : ""}</sitemap>`;
    }).join("\n")}\n</sitemapindex>\n`;
    send(res, xml);
}
/** /sitemaps/{pages,quran,profiles,posts}.xml */
export async function sitemapPartHandler(req, res) {
    const part = /\/sitemaps\/(\w+)\.xml$/.exec(req.path)?.[1];
    if (!part || !PARTS.includes(part))
        return res.status(404).end();
    send(res, await get(part, baseUrl(req)));
}
//# sourceMappingURL=sitemap.js.map
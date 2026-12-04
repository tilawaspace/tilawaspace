/**
 * Rich link previews for shared posts (WhatsApp, Facebook, X, Telegram…):
 *  - GET /api/v1/og/post/:id.png → a 1200×630 card (author, type, surah, excerpt, media badge, logo),
 *    rendered once with resvg and cached under uploads/og.
 *  - postMeta(id) → the <meta> tags (title, description, image, video/audio) injected into the page
 *    served for /p/:id, so link previews show the post itself instead of the site's generic card.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Router } from "express";
import { createRequire } from "node:module";

// The renderer is a native module: load it lazily so a server where it can't load still starts
// (cards then fall back to the site cover image).
type ResvgCtor = typeof import("@resvg/resvg-js").Resvg;
let resvg: ResvgCtor | null | undefined;
function Resvg(): ResvgCtor {
  if (resvg === undefined) {
    try { resvg = (createRequire(import.meta.url)("@resvg/resvg-js") as typeof import("@resvg/resvg-js")).Resvg; }
    catch (e) { console.error("resvg unavailable", e); resvg = null; }
  }
  if (!resvg) throw new Error("resvg unavailable");
  return resvg;
}
import { prisma } from "../lib/prisma.js";
import { config } from "../config.js";
import { SURAHS } from "../data/surahs.js";

export const ogRouter = Router();

const FONTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../assets/fonts");
const fontFiles = ["plex_arabic_400.ttf", "plex_arabic_700.ttf", "amiri_400.ttf"].map((f) => path.join(FONTS, f)).filter((f) => fs.existsSync(f));
const OG_DIR = () => path.join(config.uploadDir, "og");
const site = () => config.appUrl.replace(/\/$/, "");

const TYPE_AR: Record<string, string> = {
  TEXT: "منشور", RECITATION: "تلاوة", AUDIO: "تلاوة صوتية", VIDEO: "فيديو", IMAGE: "صورة", ACHIEVEMENT: "إنجاز", ANNOUNCEMENT: "إعلان", TEACHING_AD: "دروس",
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const isArabic = (s: string) => /[؀-ۿ]/.test(s);

/** Greedy word wrap by an estimated character width (good enough for a preview card). */
function wrap(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if ((line + " " + w).trim().length > maxChars) {
      if (line) lines.push(line);
      line = w;
      if (lines.length === maxLines) break;
    } else line = (line + " " + w).trim();
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines && words.join(" ").length > lines.join(" ").length) lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, "") + "…";
  return lines;
}

type OgPost = {
  id: string; type: string; content: string; mediaKind: string | null; surahNumber: number | null; ayahFrom: number | null; ayahTo: number | null;
  author: { displayName: string; username: string; isVerified: boolean };
};

function surahLine(p: OgPost): string | null {
  const s = p.surahNumber ? SURAHS[p.surahNumber - 1] : null;
  if (!s) return null;
  const range = p.ayahFrom ? (p.ayahTo && p.ayahTo !== p.ayahFrom ? ` · الآيات ${p.ayahFrom}–${p.ayahTo}` : ` · الآية ${p.ayahFrom}`) : "";
  return `سورة ${s.nameAr}${range}`;
}

/** Width in px of a line of text as rendered with our fonts (Arabic shaping included). */
function textWidth(text: string, size: number, weight: number): number {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="200"><text x="10" y="120" font-family="IBM Plex Sans Arabic" font-size="${size}" font-weight="${weight}" direction="rtl">${esc(text)}</text></svg>`;
  try {
    const box = new (Resvg())(svg, { font: { fontFiles, loadSystemFonts: false, defaultFontFamily: "IBM Plex Sans Arabic" } }).innerBBox();
    return box ? Math.ceil(box.width) : text.length * size * 0.5;
  } catch { return text.length * size * 0.5; }
}

function cardSvg(p: OgPost): string {
  const W = 1200, H = 630, R = W - 80; // right edge for RTL text
  const name = esc(p.author.displayName);
  const initial = esc([...p.author.displayName.trim()][0] ?? "T");
  const tag = esc(TYPE_AR[p.type] ?? "منشور");
  const surah = surahLine(p);
  const lines = wrap(p.content || (p.mediaKind === "AUDIO" ? "استمع إلى هذه التلاوة على مجتمع تلاوة" : p.mediaKind === "VIDEO" ? "شاهد هذا الفيديو على مجتمع تلاوة" : "مجتمع أهل القرآن"), 46, surah ? 3 : 4);
  const rtl = isArabic(p.content || "ع");
  const textX = rtl ? R : 80;
  const anchor = rtl ? "end" : "start";
  let y = surah ? 330 : 290;
  const body = lines.map((l, i) => `<text x="${textX}" y="${y + i * 62}" font-family="IBM Plex Sans Arabic" font-size="44" font-weight="400" fill="#ffffff" text-anchor="${anchor}" direction="${rtl ? "rtl" : "ltr"}">${esc(l)}</text>`).join("");
  y += lines.length * 62;
  // Media badge: waveform for audio, play button for video.
  const media = p.mediaKind === "AUDIO"
    ? `<g transform="translate(80 ${H - 175})"><rect width="300" height="70" rx="35" fill="#ffffff" fill-opacity="0.12"/>${Array.from({ length: 18 }, (_, i) => { const h = [18, 34, 26, 44, 30, 52, 22, 40, 56, 28, 46, 20, 38, 50, 24, 42, 30, 18][i]; return `<rect x="${82 + i * 11}" y="${35 - h / 2}" width="6" height="${h}" rx="3" fill="#E8C877"/>`; }).join("")}<circle cx="38" cy="35" r="24" fill="#E8C877"/><path d="M31 23 L50 35 L31 47 Z" fill="#0b3d30"/></g>`
    : p.mediaKind === "VIDEO"
    ? `<g transform="translate(80 ${H - 185})"><circle cx="45" cy="45" r="45" fill="#E8C877"/><path d="M33 26 L64 45 L33 64 Z" fill="#0b3d30"/></g>`
    : "";
  // Verified badge right after the name (its real rendered width is measured, so it never overlaps).
  const nameW = p.author.isVerified ? textWidth(p.author.displayName, 40, 700) : 0;
  const bx = R - 104 - nameW - 26;
  const verified = p.author.isVerified ? `<circle cx="${bx}" cy="94" r="17" fill="#E8C877"/><path d="M${bx - 8} 94 l6 6 l11 -12" stroke="#0b3d30" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#157a5e"/><stop offset="0.55" stop-color="#0f5f4a"/><stop offset="1" stop-color="#083a2d"/></linearGradient>
    <radialGradient id="glow" cx="0.85" cy="0.1" r="0.6"><stop offset="0" stop-color="#E8C877" stop-opacity="0.25"/><stop offset="1" stop-color="#E8C877" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>
  <circle cx="-60" cy="${H + 40}" r="260" fill="none" stroke="#ffffff" stroke-opacity="0.06" stroke-width="2"/>
  <circle cx="${W + 40}" cy="-40" r="200" fill="none" stroke="#ffffff" stroke-opacity="0.06" stroke-width="2"/>
  <!-- author -->
  <circle cx="${R - 40}" cy="110" r="44" fill="#E8C877"/>
  <text x="${R - 40}" y="127" font-family="IBM Plex Sans Arabic" font-size="44" font-weight="700" fill="#0b3d30" text-anchor="middle">${initial}</text>
  <text x="${R - 104}" y="108" font-family="IBM Plex Sans Arabic" font-size="40" font-weight="700" fill="#ffffff" text-anchor="end" direction="rtl">${name}</text>
  <text x="${R - 104}" y="150" font-family="IBM Plex Sans Arabic" font-size="28" fill="#ffffff" fill-opacity="0.7" text-anchor="end">@${esc(p.author.username)}</text>
  ${verified}
  <!-- type tag -->
  <rect x="80" y="78" width="${40 + tag.length * 22}" height="52" rx="26" fill="#E8C877" fill-opacity="0.18" stroke="#E8C877" stroke-opacity="0.5"/>
  <text x="${100 + tag.length * 11}" y="113" font-family="IBM Plex Sans Arabic" font-size="28" font-weight="700" fill="#F1DCA0" text-anchor="middle" direction="rtl">${tag}</text>
  ${surah ? `<text x="${R}" y="255" font-family="Amiri" font-size="40" fill="#E8C877" text-anchor="end" direction="rtl">${esc(surah)}</text>` : ""}
  ${body}
  ${media}
  <!-- footer -->
  <line x1="80" y1="${H - 80}" x2="${W - 80}" y2="${H - 80}" stroke="#ffffff" stroke-opacity="0.12"/>
  <text x="${R}" y="${H - 34}" font-family="IBM Plex Sans Arabic" font-size="30" font-weight="700" fill="#ffffff" text-anchor="end" direction="rtl">مجتمع تلاوة</text>
  <text x="80" y="${H - 34}" font-family="IBM Plex Sans Arabic" font-size="28" fill="#E8C877">tilawaspace.com</text>
</svg>`;
}

async function findPost(id: string): Promise<(OgPost & { mediaUrl: string | null; updatedAt: Date; createdAt: Date }) | null> {
  return prisma.post.findFirst({
    where: { id, isHidden: false, visibility: "PUBLIC" },
    select: {
      id: true, type: true, content: true, mediaUrl: true, mediaKind: true, surahNumber: true, ayahFrom: true, ayahTo: true, updatedAt: true, createdAt: true,
      author: { select: { displayName: true, username: true, isVerified: true } },
    },
  });
}

ogRouter.get("/og/post/:file", async (req, res) => {
  const id = String(req.params.file).replace(/\.png$/, "");
  const post = await findPost(id);
  if (!post) return res.redirect(302, "/brand/tilawaspace-cover-1200x630.png");
  // "v2" in the name: bump it when the design changes so cached cards are redrawn.
  const file = path.join(OG_DIR(), `${post.id}-${post.updatedAt.getTime()}-v2.png`);
  if (!fs.existsSync(file)) {
    try {
      const png = new (Resvg())(cardSvg(post), { font: { fontFiles, loadSystemFonts: false, defaultFontFamily: "IBM Plex Sans Arabic" }, fitTo: { mode: "width", value: 1200 } }).render().asPng();
      fs.mkdirSync(OG_DIR(), { recursive: true });
      fs.writeFileSync(file, png);
    } catch (e) {
      console.error("og image", e);
      return res.redirect(302, "/brand/tilawaspace-cover-1200x630.png");
    }
  }
  res.setHeader("Cache-Control", "public, max-age=86400");
  res.type("png").sendFile(file);
});

const abs = (u: string) => (/^https?:\/\//.test(u) ? u : `${site()}${u.startsWith("/") ? "" : "/"}${u}`);

/** <meta> tags for a shared post page (null → keep the site's default tags). */
export async function postMeta(id: string): Promise<string | null> {
  const p = await findPost(id).catch(() => null);
  if (!p) return null;
  const surah = surahLine(p);
  const title = `${p.author.displayName}${surah ? ` · ${surah}` : ""} — مجتمع تلاوة`;
  const desc = (p.content || (p.mediaKind === "AUDIO" ? "استمع إلى هذه التلاوة على مجتمع تلاوة." : "شاهد المنشور على مجتمع تلاوة.")).replace(/\s+/g, " ").slice(0, 200);
  const url = `${site()}/p/${p.id}`;
  const image = p.mediaKind === "IMAGE" && p.mediaUrl ? abs(p.mediaUrl) : `${site()}/api/v1/og/post/${p.id}.png`;
  const tags = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="${p.mediaKind === "VIDEO" ? "video.other" : "article"}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:site_name" content="مجتمع تلاوة · TilawaSpace" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(desc)}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    ...(p.mediaKind === "IMAGE" ? [] : [`<meta property="og:image:width" content="1200" />`, `<meta property="og:image:height" content="630" />`]),
    `<meta property="og:image:alt" content="${esc(title)}" />`,
    ...(p.mediaKind === "VIDEO" && p.mediaUrl ? [`<meta property="og:video" content="${esc(abs(p.mediaUrl))}" />`, `<meta property="og:video:type" content="video/mp4" />`] : []),
    ...(p.mediaKind === "AUDIO" && p.mediaUrl ? [`<meta property="og:audio" content="${esc(abs(p.mediaUrl))}" />`] : []),
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(desc)}" />`,
    `<meta name="twitter:image" content="${esc(image)}" />`,
    `<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />`,
    `<meta property="article:published_time" content="${p.createdAt.toISOString()}" />`,
    `<meta property="article:modified_time" content="${p.updatedAt.toISOString()}" />`,
    `<script type="application/ld+json">${JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "SocialMediaPosting",
          "@id": url,
          url,
          headline: title.slice(0, 110),
          ...(p.content ? { articleBody: p.content.slice(0, 2000) } : {}),
          datePublished: p.createdAt.toISOString(),
          dateModified: p.updatedAt.toISOString(),
          inLanguage: "ar",
          image,
          author: { "@type": "Person", name: p.author.displayName, url: `${site()}/u/${p.author.username}` },
          publisher: { "@id": `${site()}/#org` },
          isPartOf: { "@id": `${site()}/#website` },
          ...(p.mediaKind === "AUDIO" && p.mediaUrl ? { audio: { "@type": "AudioObject", contentUrl: abs(p.mediaUrl), name: title } } : {}),
          ...(p.mediaKind === "VIDEO" && p.mediaUrl ? { video: { "@type": "VideoObject", contentUrl: abs(p.mediaUrl), name: title, description: desc || title, thumbnailUrl: `${site()}/api/v1/og/post/${p.id}.png`, uploadDate: p.createdAt.toISOString() } } : {}),
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "مجتمع تلاوة", item: `${site()}/` },
            { "@type": "ListItem", position: 2, name: p.author.displayName, item: `${site()}/u/${p.author.username}` },
            { "@type": "ListItem", position: 3, name: title.slice(0, 80), item: url },
          ],
        },
      ],
    }).replace(/</g, "\\u003c")}</script>`,
  ];
  return tags.join("\n    ");
}

/** Replace the default title/description/OG/Twitter tags of index.html with the post's own. */
export function withMeta(html: string, meta: string): string {
  const cleaned = html
    .replace(/<title>[\s\S]*?<\/title>/, "")
    .replace(/<meta (?:name|property)="(?:description|robots|og:[^"]+|twitter:[^"]+)"[^>]*>\s*/g, "")
    .replace(/<link rel="canonical"[^>]*>\s*/g, "");
  return cleaned.replace("</head>", `    ${meta}\n  </head>`);
}

/** For local testing / tooling. */
export const _cardSvg = cardSvg;

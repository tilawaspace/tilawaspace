/**
 * "For you" order of the home feed. Each recent post gets a score:
 *
 *   score = engagement × freshness × boosts
 *   engagement = 1 + likes + 2·comments + 3·evaluations        (log-damped so one viral post
 *                                                                does not take over the feed)
 *   freshness  = 1 / (age in hours + 2)^1.3                     (new posts rise, old ones fade)
 *   boosts     = ×2.2 same country as the viewer
 *                ×1.8 author the viewer follows
 *                ×1.2 post in the viewer's language
 *                ×1.15 teacher / verified / institution author
 *
 * Then a light diversity pass keeps one author from filling consecutive slots.
 * Only the newest posts are ranked; older pages continue in plain time order.
 */
import { CITIES } from "../data/cities.js";

export const RANK_WINDOW = 300;

export interface RankInput {
  id: string;
  authorId: string;
  createdAt: Date;
  likeCount: number;
  commentCount: number;
  language: string | null;
  evaluations: number;
  author: { country: string | null; isTeacher: boolean; isVerified: boolean; accountType: string };
}
export interface Viewer { id?: string; country?: string | null; locale?: string | null; following: Set<string> }

const same = (a?: string | null, b?: string | null) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

export function scorePost(p: RankInput, v: Viewer, now = Date.now()) {
  const ageH = Math.max(0, (now - p.createdAt.getTime()) / 3_600_000);
  const engagement = 1 + Math.log1p(p.likeCount + 2 * p.commentCount + 3 * p.evaluations) * 1.6;
  let score = engagement / Math.pow(ageH + 2, 1.3);
  if (same(p.author.country, v.country)) score *= 2.2;
  if (v.following.has(p.authorId)) score *= 1.8;
  if (v.locale && p.language && p.language.toLowerCase().startsWith(v.locale.toLowerCase())) score *= 1.2;
  if (p.author.isTeacher || p.author.isVerified || p.author.accountType === "INSTITUTION") score *= 1.15;
  return score;
}

export function rankPosts<T extends RankInput>(posts: T[], v: Viewer, now = Date.now()): T[] {
  const sorted = posts.map((p) => ({ p, s: scorePost(p, v, now) })).sort((a, b) => b.s - a.s).map((x) => x.p);
  // Diversity: if the next post is by the same author as the previous one, pull the next
  // different author forward (looking a few places ahead only, so the order stays close).
  const out: T[] = [];
  const rest = [...sorted];
  while (rest.length) {
    const prev = out[out.length - 1];
    let i = 0;
    if (prev && rest[0].authorId === prev.authorId) {
      const j = rest.slice(0, 6).findIndex((x) => x.authorId !== prev.authorId);
      if (j > 0) i = j;
    }
    out.push(rest.splice(i, 1)[0]);
  }
  return out;
}

/** Guests: guess the country from the browser time zone (prayer-city list plus a few extras). */
const TZ_EXTRA: Record<string, string> = { "Asia/Gaza": "PS", "Asia/Hebron": "PS", "Asia/Jerusalem": "PS" };
const TZ_COUNTRY = new Map<string, string>(Object.entries(TZ_EXTRA));
for (const c of CITIES) if (!TZ_COUNTRY.has(c.tz)) TZ_COUNTRY.set(c.tz, c.country);
export const countryCodeForTimeZone = (tz?: string) => (tz ? TZ_COUNTRY.get(tz) : undefined);

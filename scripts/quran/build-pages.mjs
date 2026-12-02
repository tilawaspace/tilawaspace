#!/usr/bin/env node
/**
 * Builds apps/web/public/quran/pages.json — where each of the 604 pages of the Madinah Mushaf
 * (King Fahd Complex, Hafs) begins, as [surah, ayah] pairs.
 *
 * Source: the Hafs page list of the `quran-meta` npm package (MIT), read as plain text from
 * dist/HafsLists-*.js — the package's code is never executed. Known page starts of the printed
 * mushaf are checked; the build fails on any difference.
 *
 * Usage: node scripts/quran/build-pages.mjs <quran-meta>/dist
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dist = process.argv[2];
if (!dist) { console.error("usage: node scripts/quran/build-pages.mjs <quran-meta>/dist"); process.exit(1); }
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const file = fs.readdirSync(dist).find((f) => /^HafsLists-.*\.js$/.test(f));
if (!file) { console.error("HafsLists-*.js not found"); process.exit(1); }
const src = fs.readFileSync(path.join(dist, file), "utf8");
const m = src.match(/PageList:\s*\[([^\]]*)\]/);
if (!m) { console.error("PageList not found"); process.exit(1); }
const starts = m[1].match(/-?\d+/g).map(Number).filter((n) => n > 0).slice(0, 604);

const surahsTs = fs.readFileSync(path.join(root, "apps/api/src/data/surahs.ts"), "utf8");
const counts = [...surahsTs.matchAll(/\["[^"]+",\s*"[^"]*",\s*"[^"]*",\s*(\d+)/g)].map((x) => Number(x[1]));
const cum = [0];
for (const c of counts) cum.push(cum[cum.length - 1] + c);
const toRef = (g) => { const s = cum.findIndex((v) => v >= g); return [s, g - cum[s - 1]]; };

const fail = (msg) => { console.error("✗", msg); process.exit(1); };
if (starts.length !== 604) fail(`expected 604 pages, got ${starts.length}`);
if (starts.some((v, i) => i && v <= starts[i - 1])) fail("page starts are not increasing");
const pageOf = (s, a) => { const g = cum[s - 1] + a; let p = 0; while (p + 1 < 604 && starts[p + 1] <= g) p++; return p + 1; };
const KNOWN = [[1, 1, 1], [2, 1, 2], [2, 6, 3], [2, 255, 42], [2, 286, 49], [3, 1, 50], [18, 1, 293], [36, 1, 440], [67, 1, 562], [78, 1, 582], [112, 1, 604], [114, 6, 604]];
for (const [s, a, p] of KNOWN) if (pageOf(s, a) !== p) fail(`${s}:${a} should be on page ${p}, got ${pageOf(s, a)}`);

fs.writeFileSync(path.join(root, "apps/web/public/quran/pages.json"), JSON.stringify(starts.map(toRef)));
console.log(`✓ 604 pages; ${KNOWN.length} known page starts verified; written to apps/web/public/quran/pages.json`);

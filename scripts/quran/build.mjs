#!/usr/bin/env node
/**
 * Builds the Quran text served by the website (apps/web/public/quran/<n>.json).
 *
 * Source text: King Fahd Glorious Quran Printing Complex — Madinah Mushaf, Hafs ʿan ʿAsim (Uthmani),
 * as distributed in the `quran-json` npm package (CC BY 4.0, text from quranenc.com).
 * Verification: every ayah is compared, letter by letter (diacritics and orthographic variants
 * normalised), against the independent Tanzil Project Uthmani text (`@muslims-community/quran`).
 * The build fails on any surah/ayah count difference or any letter difference.
 *
 * Usage:
 *   npm pack quran-json@3.1.2 @muslims-community/quran@1.1.0   (in an empty folder, then extract both)
 *   node scripts/quran/build.mjs <quran-json>/dist/quran.json <muslims-community-quran>/dist/quran.json
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const [kfgqpcPath, tanzilPath] = process.argv.slice(2);
if (!kfgqpcPath || !tanzilPath) {
  console.error("usage: node scripts/quran/build.mjs <quran-json dist/quran.json> <tanzil dist/quran.json>");
  process.exit(1);
}
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const kfgqpc = JSON.parse(fs.readFileSync(kfgqpcPath, "utf8"));
const tanzil = JSON.parse(fs.readFileSync(tanzilPath, "utf8")).surahs;

// Ayah counts used by the site (apps/api/src/data/surahs.ts).
const surahsTs = fs.readFileSync(path.join(root, "apps/api/src/data/surahs.ts"), "utf8");
const siteCounts = [...surahsTs.matchAll(/\["[^"]+",\s*"[^"]*",\s*"[^"]*",\s*(\d+)/g)].map((m) => Number(m[1]));

const FOLD = { "ٱ": "ا", "أ": "ا", "إ": "ا", "آ": "ا", "ى": "ي", "ؤ": "و", "ئ": "ي", "ء": "", "ـ": "", "ۥ": "", "ۦ": "" };
const skeleton = (t) =>
  [...t.normalize("NFD")]
    .filter((c) => !/\p{M}/u.test(c) && !(c >= "ۖ" && c <= "ۭ"))
    .map((c) => FOLD[c] ?? c)
    .join("")
    .replace(/\s+/g, "");

const fail = (msg) => { console.error("✗", msg); process.exit(1); };
if (kfgqpc.length !== 114 || tanzil.length !== 114) fail("expected 114 surahs in both sources");
if (siteCounts.length !== 114) fail(`could not read 114 ayah counts from surahs.ts (got ${siteCounts.length})`);

const outDir = path.join(root, "apps/web/public/quran");
fs.mkdirSync(outDir, { recursive: true });
let ayahs = 0;
for (let i = 0; i < 114; i++) {
  const a = kfgqpc[i];
  const b = tanzil[i];
  const n = i + 1;
  if (a.id !== n || b.id !== n) fail(`surah order mismatch at ${n}`);
  if (a.verses.length !== b.ayat.length || a.verses.length !== siteCounts[i]) fail(`ayah count mismatch in surah ${n}`);
  a.verses.forEach((v, j) => {
    if (v.id !== j + 1) fail(`ayah numbering mismatch at ${n}:${j + 1}`);
    if (skeleton(v.text) !== skeleton(b.ayat[j].text)) fail(`letter mismatch at ${n}:${j + 1}`);
  });
  ayahs += a.verses.length;
  const data = { n, name: a.name, type: a.type, ayahs: a.verses.map((v) => v.text.replace(/ /g, " ").trim()) };
  fs.writeFileSync(path.join(outDir, `${n}.json`), JSON.stringify(data));
}
if (ayahs !== 6236) fail(`expected 6236 ayahs, got ${ayahs}`);
console.log(`✓ 114 surahs, ${ayahs} ayahs — identical letters in both sources; written to apps/web/public/quran/`);

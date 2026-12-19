// Draws every story picture (cover + pages) as a 1600×1067 WebP with the TilawaSpace watermark, and writes
// public/kids/stories.json for the website and the app. Needs Playwright's Chromium and Python Pillow.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { scene } from "./art.mjs";

const require = createRequire(import.meta.url);
const pwPath = (() => { try { return require.resolve("playwright"); } catch { return "/opt/node-tools/node_modules/playwright/index.js"; } })();
const { chromium } = require(pwPath);

const here = path.dirname(new URL(import.meta.url).pathname);
const pub = path.join(here, "..", "..", "public", "kids");
const imgDir = path.join(pub, "stories");
const fonts = path.join(here, "..", "..", "..", "..", "node_modules", "@fontsource");
const css = `<style>
@font-face{font-family:Amiri;font-weight:700;src:url(file://${fonts}/amiri/files/amiri-arabic-700-normal.woff2)}
@font-face{font-family:"IBM Plex Sans Arabic";font-weight:700;src:url(file://${fonts}/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-700-normal.woff2)}
@font-face{font-family:"IBM Plex Sans Arabic";font-weight:700;src:url(file://${fonts}/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-latin-700-normal.woff2);unicode-range:U+0000-00FF}
@font-face{font-family:"IBM Plex Sans Arabic";font-weight:400;src:url(file://${fonts}/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-400-normal.woff2)}
body{margin:0}</style>`;

const src = JSON.parse(fs.readFileSync(path.join(here, ".src.json"), "utf8"));
const cats = Object.fromEntries(src.categories.map((c) => [c.id, c]));
fs.rmSync(imgDir, { recursive: true, force: true });
fs.mkdirSync(imgDir, { recursive: true });
const tmp = fs.mkdtempSync("/tmp/stories-");

const browser = await chromium.launch();
// Drawn at twice the size, then scaled down to 1600×1067: sharp edges and smooth gradients.
const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 2 });
const pngs = [];
async function draw(spec, opts, name) {
  await page.setContent(css + scene(spec, opts));
  await page.evaluate(() => document.fonts.ready);
  const png = path.join(tmp, name + ".png");
  await page.screenshot({ path: png });
  pngs.push([png, path.join(imgDir, name + ".webp")]);
  return `/kids/stories/${name}.webp`;
}
for (const s of src.stories) {
  s.cover = await draw(s.coverArt, { cover: true, title: s.titleAr, subtitle: cats[s.cat].ar }, `${s.id}-0`);
  // The English book's cover: its own title, left to right.
  s.coverEn = await draw(s.coverArt, { cover: true, title: s.titleEn, subtitle: cats[s.cat].en, en: true }, `${s.id}-0-en`);
  delete s.coverArt;
  for (let i = 0; i < s.pages.length; i++) {
    s.pages[i].img = await draw(s.pages[i].art, {}, `${s.id}-${i + 1}`);
    delete s.pages[i].art;
  }
}
await browser.close();
// PNG → WebP (smaller), with Pillow.
fs.writeFileSync(path.join(tmp, "list.json"), JSON.stringify(pngs));
execFileSync("python3", ["-c", `
import json,sys
from PIL import Image
for a,b in json.load(open(sys.argv[1])): Image.open(a).convert("RGB").resize((1600,1067),Image.LANCZOS).save(b,"WEBP",quality=80,method=6)
`, path.join(tmp, "list.json")]);
fs.rmSync(tmp, { recursive: true, force: true });
src.version = 2;
// The illustrated books (v2). public/kids/stories.json stays as it was for app 1.1.5, which reads it.
fs.writeFileSync(path.join(pub, "books.json"), JSON.stringify(src));
const size = fs.readdirSync(imgDir).reduce((n, f) => n + fs.statSync(path.join(imgDir, f)).size, 0);
console.log(`${pngs.length} pictures, ${(size / 1e6).toFixed(1)} MB -> ${imgDir}`);

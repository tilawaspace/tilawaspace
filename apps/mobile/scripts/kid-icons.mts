// Renders the kids-mode icons (apps/web/src/pages/kids/kidIcons.ts) to PNGs for the app, so the website, the TV
// app and the phone app show the very same icons. Run: npx tsx apps/mobile/scripts/kid-icons.mts
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { KID_ICONS, kidIconSvg } from "../../web/src/pages/kids/kidIcons.ts";

const require = createRequire(import.meta.url);
const pw = (() => { try { return require.resolve("playwright"); } catch { return "/opt/node-tools/node_modules/playwright/index.js"; } })();
const { chromium } = require(pw);
const out = path.join(path.dirname(new URL(import.meta.url).pathname), "..", "shared", "src", "commonMain", "composeResources", "drawable");

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 96, height: 96 }, deviceScaleFactor: 2 });
for (const name of Object.keys(KID_ICONS)) {
  await p.setContent(`<body style="margin:0;background:transparent">${kidIconSvg(name, 96)}</body>`);
  await p.screenshot({ path: path.join(out, `kic_${name === name.toUpperCase() ? "g_" : ""}${name.toLowerCase()}.png`), omitBackground: true, clip: { x: 0, y: 0, width: 96, height: 96 } });
}
await b.close();
console.log(`${Object.keys(KID_ICONS).length} icons -> ${out}`);

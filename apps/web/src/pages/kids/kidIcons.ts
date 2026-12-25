/**
 * Kids-mode icons: one family of bright, rounded badges (a soft gradient tile, a shine on top, a simple bold
 * drawing) used instead of emoji on the website, the TV app and — rendered to PNG by
 * apps/mobile/scripts/kid-icons.ts — in the phone app. No faces anywhere.
 */
type Icon = { c: [string, string]; g: string };

const W = "#fffaf0", D = "#3d2c00";

export const KID_ICONS: Record<string, Icon> = {
  // features
  mushaf: { c: ["#2fb38a", "#0f6f52"], g: `<path d="M22 62L48 40l26 22" stroke="#8a5a34" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M48 34C40 28 30 27 20 29v26c10-2 20-1 28 5z" fill="${W}"/><path d="M48 34c8-6 18-7 28-5v26c-10-2-20-1-28 5z" fill="#f1e6c8"/><path d="M48 34v26" stroke="#e2b54e" stroke-width="3"/><path d="M26 38c6-1 12 0 17 3M26 45c6-1 12 0 17 3M53 41c5-3 11-4 17-3M53 48c5-3 11-4 17-3" stroke="#c9b48a" stroke-width="2.4" stroke-linecap="round"/>` },
  stories: { c: ["#a77ad8", "#6a3fb0"], g: `<rect x="22" y="56" width="52" height="11" rx="3" fill="#ef6b4a"/><rect x="26" y="45" width="46" height="11" rx="3" fill="#f0b43a"/><rect x="20" y="34" width="50" height="11" rx="3" fill="#3fae8a"/><path d="M27 56v11M31 45v11M26 34v11" stroke="${W}" stroke-width="2.5" opacity=".8"/><path d="M58 22l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#fff3b0"/>` },
  games: { c: ["#5b8def", "#2f5fc4"], g: `<path d="M30 30h12a6 6 0 1 1 12 0h12v12a6 6 0 1 0 0 12v12H54a6 6 0 1 0-12 0H30V54a6 6 0 1 1 0-12z" fill="${W}"/><path d="M30 30h12a6 6 0 1 1 12 0h12v12" fill="none" stroke="#c9d8f8" stroke-width="2"/>` },
  kid: { c: ["#f2a65a", "#d8743a"], g: `<path d="M30 76c0-16 8-26 18-26s18 10 18 26z" fill="${W}"/><circle cx="48" cy="38" r="15" fill="#f2cfa8"/><path d="M33 34c1-12 29-12 30 0-8-3-22-3-30 0z" fill="${W}"/>` },
  // games
  SURAH_ORDER: { c: ["#3fc59a", "#1f8a68"], g: `${[0, 1, 2].map((k) => `<rect x="${18 + k * 21}" y="${56 - k * 12}" width="19" height="${20 + k * 12}" rx="4" fill="${["#fff3b0", W, "#ffe0a8"][k]}"/><text x="${27.5 + k * 21}" y="${71 - k * 0}" font-size="14" font-weight="800" text-anchor="middle" fill="${D}" font-family="Arial">${k + 1}</text>`).join("")}` },
  AYAH_COUNT: { c: ["#f5b94a", "#d9862a"], g: `<path d="M24 28h34a6 6 0 0 1 6 6v36H30a6 6 0 0 1-6-6z" fill="${W}"/><path d="M30 70a6 6 0 0 1 0-12h34" fill="none" stroke="#c99a5a" stroke-width="3"/><circle cx="72" cy="30" r="12" fill="#ef6b4a"/><text x="72" y="35" font-size="14" font-weight="800" text-anchor="middle" fill="#fff" font-family="Arial">7</text><path d="M32 38h22M32 46h18" stroke="#d8c8a0" stroke-width="3" stroke-linecap="round"/>` },
  NEXT_SURAH: { c: ["#6fa0f5", "#3a6ad8"], g: `<rect x="18" y="30" width="30" height="38" rx="5" fill="${W}"/><path d="M24 40h18M24 48h14M24 56h16" stroke="#c9d8f8" stroke-width="3" stroke-linecap="round"/><path d="M52 49h22m-9-10 10 10-10 10" stroke="#fff3b0" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>` },
  MEMORY_MATCH: { c: ["#d17ce0", "#9a3fb8"], g: `<rect x="20" y="26" width="30" height="42" rx="6" transform="rotate(-10 35 47)" fill="${W}"/><rect x="46" y="28" width="30" height="42" rx="6" transform="rotate(10 61 49)" fill="#fff3b0"/><path d="M35 41l3 6 7 1-5 4 1 7-6-3-6 3 1-7-5-4 7-1z" fill="#e2b54e" transform="rotate(-10 35 47)"/><path d="M61 42l3 6 7 1-5 4 1 7-6-3-6 3 1-7-5-4 7-1z" fill="#e2b54e" transform="rotate(10 61 49)"/>` },
  LETTERS: { c: ["#f5866a", "#d8513a"], g: `<rect x="17" y="40" width="28" height="28" rx="6" fill="${W}"/><rect x="50" y="28" width="28" height="28" rx="6" fill="#fff3b0"/><text x="31" y="61" font-size="20" font-weight="800" text-anchor="middle" fill="#d8513a" font-family="Arial">أ</text><text x="64" y="49" font-size="20" font-weight="800" text-anchor="middle" fill="#2f5fc4" font-family="Arial">ب</text>` },
  COUNTING: { c: ["#4cc4b0", "#1f8f80"], g: `${[[32, 54], [52, 54], [42, 36], [62, 36]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="#ef4b4b"/><path d="M${x} ${y - 10}q2-6 6-7" stroke="#6a4128" stroke-width="2.5" fill="none"/><ellipse cx="${x - 3}" cy="${y - 3}" rx="3" ry="2" fill="#fff" opacity=".6"/>`).join("")}<rect x="24" y="68" width="48" height="8" rx="4" fill="${W}" opacity=".8"/>` },
  PATTERNS: { c: ["#9384f5", "#5a4ad8"], g: `<circle cx="27" cy="48" r="10" fill="#fff3b0"/><rect x="39" y="38" width="20" height="20" rx="4" fill="${W}"/><path d="M71 37l11 21H60z" fill="#ffb0c8"/><circle cx="27" cy="72" r="3" fill="${W}" opacity=".7"/><circle cx="48" cy="72" r="3" fill="${W}" opacity=".7"/><circle cx="69" cy="72" r="3" fill="${W}" opacity=".7"/>` },
  ODD_ONE_OUT: { c: ["#f0a84a", "#d07a1e"], g: `<circle cx="42" cy="42" r="17" fill="none" stroke="${W}" stroke-width="7"/><circle cx="42" cy="42" r="12" fill="#bfe6ff" opacity=".6"/><path d="M55 55l15 15" stroke="${W}" stroke-width="9" stroke-linecap="round"/><path d="M36 36a8 8 0 0 1 8-4" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/>` },
  SEQUENCE: { c: ["#e86f96", "#c23c6a"], g: `<path d="M18 70h18V56h16V42h16V28h10" stroke="${W}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round" fill="none"/><circle cx="76" cy="24" r="7" fill="#fff3b0"/>` },
  MANNERS: { c: ["#5aa8e8", "#2f74c0"], g: `<path d="M48 72C26 58 20 44 26 34c5-8 16-8 22 2 6-10 17-10 22-2 6 10 0 24-22 38z" fill="${W}"/><path d="M48 66C34 56 30 46 33 40" stroke="#ffb0c8" stroke-width="4" stroke-linecap="round" fill="none"/>` },
  // story categories
  learn: { c: ["#3a3a44", "#16161c"], g: `<path d="M24 34l24-8 24 8v34l-24 6-24-6z" fill="#1c1c22"/><path d="M24 34l24-8 24 8-24 6z" fill="#2e2e36"/><path d="M24 44l24 6 24-6v6l-24 6-24-6z" fill="#e2b54e"/><rect x="56" y="54" width="8" height="15" fill="#e2b54e"/>` },
  prophets: { c: ["#f5c24a", "#d9902a"], g: `<circle cx="48" cy="46" r="20" fill="#fff8d8"/><circle cx="48" cy="46" r="12" fill="#fff"/>${Array.from({ length: 8 }, (_, k) => { const a = (k * Math.PI) / 4; return `<path d="M${48 + Math.cos(a) * 24} ${46 + Math.sin(a) * 24}L${48 + Math.cos(a) * 32} ${46 + Math.sin(a) * 32}" stroke="#fff8d8" stroke-width="4" stroke-linecap="round"/>`; }).join("")}` },
  seerah: { c: ["#2fb38a", "#0f6f52"], g: `<path d="M26 70V52h44v18z" fill="${W}"/><path d="M32 52a16 16 0 0 1 32 0z" fill="#e2b54e"/><rect x="18" y="34" width="6" height="36" rx="2" fill="${W}"/><rect x="72" y="34" width="6" height="36" rx="2" fill="${W}"/><path d="M17 34h8l-4-8zM71 34h8l-4-8z" fill="#e2b54e"/><path d="M43 70V60a5 5 0 0 1 10 0v10z" fill="#0f6f52"/>` },
  hadith: { c: ["#c9965a", "#8a5a34"], g: `<rect x="26" y="28" width="44" height="40" fill="${W}"/><rect x="22" y="22" width="52" height="9" rx="4.5" fill="#e2b54e"/><rect x="22" y="65" width="52" height="9" rx="4.5" fill="#e2b54e"/><path d="M33 40h30M33 48h26M33 56h22" stroke="#c9b48a" stroke-width="3" stroke-linecap="round"/>` },
  manners: { c: ["#ef7a9a", "#c2456a"], g: `<path d="M48 72C26 58 20 44 26 34c5-8 16-8 22 2 6-10 17-10 22-2 6 10 0 24-22 38z" fill="${W}"/><path d="M40 47l6 6 12-12" stroke="#2fb38a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>` },
  // small ones
  mic: { c: ["#f5866a", "#d8513a"], g: `<rect x="38" y="20" width="20" height="34" rx="10" fill="${W}"/><path d="M30 46a18 18 0 0 0 36 0M48 64v10M38 74h20" stroke="${W}" stroke-width="5" stroke-linecap="round" fill="none"/>` },
  repeat: { c: ["#5aa8e8", "#2f74c0"], g: `<path d="M26 44a20 20 0 0 1 34-12l6 6M70 52a20 20 0 0 1-34 12l-6-6" stroke="${W}" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M68 28v12H56M28 68V56h12" stroke="${W}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>` },
  star: { c: ["#f5c24a", "#d9902a"], g: `<path d="M48 20l8 17 18 2-13 12 4 18-17-9-17 9 4-18-13-12 18-2z" fill="#fff8d8"/>` },
  sprout: { c: ["#5ac47a", "#2f8f52"], g: `<path d="M48 74V46" stroke="${W}" stroke-width="6" stroke-linecap="round"/><path d="M48 50C34 50 26 40 26 28c12 0 22 8 22 22zM48 46c0-12 8-20 22-20 0 12-8 20-22 20z" fill="${W}"/>` },
  listen: { c: ["#2fb38a", "#0f6f52"], g: `<path d="M24 56v-6a24 24 0 0 1 48 0v6" stroke="${W}" stroke-width="7" fill="none" stroke-linecap="round"/><rect x="18" y="52" width="14" height="22" rx="6" fill="${W}"/><rect x="64" y="52" width="14" height="22" rx="6" fill="${W}"/>` },
  sakina: { c: ["#1e2a4a", "#0c1428"], g: `<path d="M54 26a20 20 0 1 0 0 40 24 24 0 0 1 0-40z" fill="#f0e8c8"/><path d="M34 30l2 5 5 1-4 3 1 5-4-2-4 2 1-5-4-3 5-1z" fill="#fff8d8"/><path d="M28 54l1.5 3.5 4 .5-3 2.5 1 4-3.5-2-3.5 2 1-4-3-2.5 4-.5z" fill="#fff8d8"/><path d="M60 62l1 2.5 3 .3-2 2 .5 3-2.5-1.3-2.5 1.3.5-3-2-2 3-.3z" fill="#fff8d8"/>` },
};

/** The SVG markup of one icon (96×96). */
export function kidIconSvg(name: string, size = 96): string {
  const ic = KID_ICONS[name] ?? KID_ICONS.star;
  const id = `ki-${name}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="${size}" height="${size}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ic.c[0]}"/><stop offset="1" stop-color="${ic.c[1]}"/></linearGradient></defs><rect x="4" y="6" width="88" height="88" rx="26" fill="#000" opacity=".14"/><rect x="4" y="2" width="88" height="88" rx="26" fill="url(#${id})"/><path d="M14 22c4-10 14-14 34-14s30 4 34 14c-10-5-22-7-34-7S24 17 14 22z" fill="#fff" opacity=".28"/>${ic.g}</svg>`;
}

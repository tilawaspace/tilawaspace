/**
 * Turns a short text post into a designed square image card (same look as the site's reminder
 * cards): coloured background, gold double frame with corner stars, the text in Amiri.
 */
export const CARD_THEMES = {
  green: { bg: ["#157a5e", "#0a4536"], fg: "#fdf6e3", accent: "#e2c272", sub: "#cfe6dd" },
  cream: { bg: ["#f7f1e3", "#f7f1e3"], fg: "#0f5f4a", accent: "#c9a24a", sub: "#66736d" },
  mint: { bg: ["#e8f3ef", "#e8f3ef"], fg: "#0c4f3d", accent: "#c9a24a", sub: "#4d6b60" },
  white: { bg: ["#ffffff", "#ffffff"], fg: "#1d2723", accent: "#c9a24a", sub: "#66736d" },
} as const;
export type CardTheme = keyof typeof CARD_THEMES;

const SIZE = 1080;
const MAX_CHARS = 220;
const MAX_LINES = 6;

/** Short enough (and without media) to look good as a card. */
export const fitsCard = (text: string) => {
  const t = text.trim();
  return t.length >= 2 && t.length <= MAX_CHARS && t.split(/\n/).length <= MAX_LINES;
};

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  for (const para of text.trim().split(/\n+/)) {
    let line = "";
    for (const word of para.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > width) { lines.push(line); line = word; }
      else line = next;
    }
    if (line) lines.push(line);
  }
  return lines;
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, bg: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 2.4;
  for (const r of [0, Math.PI / 4]) { ctx.save(); ctx.rotate(r); ctx.strokeRect(-18, -18, 36, 36); ctx.restore(); }
  ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") return void ctx.roundRect(x, y, w, h, r);
  // Older Safari (before 16): draw the rounded rectangle by hand.
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function drawTextCard(canvas: HTMLCanvasElement, text: string, theme: CardTheme, brand: string) {
  const th = CARD_THEMES[theme];
  // Fonts are split by script (unicode-range): ask for the Arabic and Latin faces explicitly.
  await Promise.all([
    document.fonts.load("700 80px Amiri", "بسم الله"), document.fonts.load("700 80px Amiri", "Abc"),
    document.fonts.load('600 28px "IBM Plex Sans Arabic"', "abc"),
  ]).catch(() => {});
  canvas.width = SIZE; canvas.height = SIZE;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(SIZE / 2, SIZE * 0.35, 0, SIZE / 2, SIZE * 0.35, SIZE * 0.8);
  g.addColorStop(0, th.bg[0]); g.addColorStop(1, th.bg[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, SIZE, SIZE);

  ctx.strokeStyle = th.accent;
  ctx.lineWidth = 3; roundRect(ctx, 44, 44, SIZE - 88, SIZE - 88, 28); ctx.stroke();
  ctx.globalAlpha = 0.6; ctx.lineWidth = 1.2; roundRect(ctx, 58, 58, SIZE - 116, SIZE - 116, 20); ctx.stroke(); ctx.globalAlpha = 1;
  const starBg = theme === "green" ? "#0f5f4a" : th.bg[0];
  for (const [x, y] of [[54, 54], [SIZE - 54, 54], [54, SIZE - 54], [SIZE - 54, SIZE - 54]]) star(ctx, x, y, th.accent, starBg);

  const rtl = /[֐-ࣿ]/.test(text);
  ctx.direction = rtl ? "rtl" : "ltr";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = th.fg;
  const width = 820, maxHeight = 640;
  let size = 96, lines: string[] = [];
  for (; size >= 40; size -= 4) {
    ctx.font = `700 ${size}px Amiri, serif`;
    lines = wrap(ctx, text, width);
    if (lines.length * size * 1.75 <= maxHeight && lines.every((l) => ctx.measureText(l).width <= width)) break;
  }
  const lh = size * 1.75;
  const top = SIZE / 2 - ((lines.length - 1) * lh) / 2 - 10;
  lines.forEach((l, i) => ctx.fillText(l, SIZE / 2, top + i * lh));

  ctx.font = '600 26px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillStyle = th.sub;
  ctx.direction = "ltr";
  ctx.fillText(brand, SIZE / 2, SIZE - 104);
}

export async function textCardBlob(text: string, theme: CardTheme, brand: string): Promise<Blob> {
  const canvas = document.createElement("canvas");
  await drawTextCard(canvas, text, theme, brand);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("canvas"))), "image/jpeg", 0.9));
}

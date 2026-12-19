import { memo, useMemo } from "react";

/**
 * The teaching circle (حلقة) above the ayah: a sheikh in a white robe and turban facing the children, who sit
 * with their backs to us, each with a mushaf on its stand. It follows the sound: the sheikh glows and his voice
 * waves while he recites; the children glow and theirs wave when it's their turn to repeat. No faces anywhere.
 */
export type HalaqaMode = "idle" | "sheikh" | "kids";

const W = 1200, H = 600;
const waves = (x: number, y: number, s: number, cls: string) =>
  `<g class="hq-waves ${cls}" fill="none" stroke="#f0b43a" stroke-width="${6 * s}" stroke-linecap="round">${[1, 2, 3].map((k) =>
    `<path d="M${x + (60 + k * 26) * s} ${y - k * 22 * s}a${k * 30 * s} ${k * 30 * s} 0 0 1 0 ${k * 44 * s}"/><path d="M${x - (60 + k * 26) * s} ${y - k * 22 * s}a${k * 30 * s} ${k * 30 * s} 0 0 0 0 ${k * 44 * s}"/>`).join("")}</g>`;
const halo = (x: number, y: number, r: number, cls: string) => `<circle class="hq-glow ${cls}" cx="${x}" cy="${y}" r="${r}" fill="url(#hq-halo)"/>`;

function scene(): string {
  const arches = [150, 450, 750, 1050].map((x) => `<path d="M${x - 110} 400V170a110 110 0 0 1 220 0v230z" fill="#f2dfbd"/><path d="M${x - 80} 400V190a80 80 0 0 1 160 0v210z" fill="#e8f2ee" opacity=".7"/>`).join("");
  const lamp = (x: number) => `<line x1="${x}" y1="0" x2="${x}" y2="60" stroke="#b08a4a" stroke-width="3"/><path d="M${x - 22} 60h44l-8 32h-28z" fill="#c9a24a"/><circle cx="${x}" cy="86" r="34" fill="#ffe9a8" opacity=".35"/>`;
  const sx = 600, sy = 420;
  const sheikh = `${halo(sx, sy - 150, 220, "hq-s")}<g transform="translate(${sx} ${sy})"><ellipse cx="0" cy="8" rx="130" ry="22" fill="#0f5f4a"/><path d="M-118 0C-118-70-80-150-46-172h92C80-150 118-70 118 0z" fill="#f6efe0"/><path d="M-30-172L0-120 30-172" fill="none" stroke="#e2d4b4" stroke-width="6"/><path d="M-118 0h236" stroke="#e2d4b4" stroke-width="10"/><circle cx="0" cy="-210" r="44" fill="#d9b08c"/><path d="M-26-186C-20-160 20-160 26-186C14-176-14-176-26-186z" fill="#cfcac0"/><path d="M-50-220C-54-268 54-268 50-220C40-240-40-240-50-220z" fill="#fff"/><path d="M-50-222C-30-210 30-210 50-222" stroke="#e8e2d4" stroke-width="6" fill="none"/></g>${waves(sx, sy - 210, 1, "hq-s")}`;
  const stand = (x: number, y: number) => `<g transform="translate(${x} ${y})"><path d="M-40 0L0-34 40 0" stroke="#8a5a34" stroke-width="7" fill="none"/><path d="M-44-26L0-48 44-26 0-4z" fill="#f7efd8" stroke="#c9a24a" stroke-width="3"/><path d="M0-48V-4" stroke="#c9a24a" stroke-width="3"/></g>`;
  const kid = (x: number, y: number, girl: boolean, c: string) => `${stand(x + (sx - x) * 0.12, y - 120)}${halo(x, y - 90, 105, "hq-k")}<g transform="translate(${x} ${y})"><ellipse cx="0" cy="6" rx="70" ry="13" fill="#000" opacity=".14"/><path d="M-64 0C-66-44-46-88-22-100h44C46-88 66-44 64 0z" fill="${girl ? c : "#f4efe4"}"/>${girl
    ? `<path d="M-34-118C-36-166 36-166 34-118C34-96 22-88 0-86C-22-88-34-96-34-118z" fill="${c}"/><path d="M-30-104C-14-94 14-94 30-104" stroke="#000" stroke-opacity=".12" stroke-width="5" fill="none"/>`
    : `<circle cx="0" cy="-122" r="30" fill="#4a3426"/><path d="M-30-128C-28-158 28-158 30-128C16-136-16-136-30-128z" fill="#fbfbf6"/>`}</g>${waves(x, y - 130, 0.55, "hq-k")}`;
  return `<defs><radialGradient id="hq-halo"><stop offset="0" stop-color="#ffe08a" stop-opacity=".6"/><stop offset="1" stop-color="#ffe08a" stop-opacity="0"/></radialGradient><linearGradient id="hq-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf1df"/><stop offset="1" stop-color="#f4e2c2"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#hq-wall)"/>${arches}${lamp(300)}${lamp(900)}
  <rect y="400" width="${W}" height="200" fill="#9c2f35"/><g stroke="#c9a24a" stroke-width="4" opacity=".6"><path d="M0 418H1200M0 586H1200"/></g>
  <g fill="#b8434a" opacity=".6">${Array.from({ length: 12 }, (_, i) => `<path d="M${i * 100 + 50} 450l22 28-22 28-22-28z"/>`).join("")}</g>
  ${sheikh}${kid(190, 540, false, "#3f8fd0")}${kid(1010, 540, true, "#7a6ad0")}${kid(410, 590, true, "#e07a9a")}${kid(790, 590, false, "#3f8fd0")}
  <text x="1170" y="580" direction="ltr" text-anchor="end" font-weight="700" font-size="22" fill="#fff" opacity=".7">TilawaSpace · مجتمع تلاوة</text>`;
}

export const Halaqa = memo(function Halaqa({ mode }: { mode: HalaqaMode }) {
  const svg = useMemo(scene, []);
  return (
    <div className={`halaqa hq-${mode}`} aria-hidden>
      <svg viewBox={`0 0 ${W} ${H}`} dangerouslySetInnerHTML={{ __html: svg }} />
    </div>
  );
});

import { useId, type ReactNode } from "react";

/**
 * Child profile pictures: a consistent set of flat illustrations (no faces or living beings),
 * mostly Islamic, plus a few cheerful general ones. Each is drawn on a 64×64 canvas.
 */
const GREEN = "#1f8a65";
const DEEP = "#14634a";
const GOLD = "#d4ae52";
const CREAM = "#f6ead0";

type Art = { bg: string; draw: (id: string) => ReactNode };

const star5 = (cx: number, cy: number, r: number) => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(" ");
};

export const AVATAR_ART: Record<string, Art> = {
  mosque: {
    bg: "#e3f3ec",
    draw: () => (
      <>
        <rect x="8" y="50" width="48" height="4" rx="2" fill="#bfe0d2" />
        <rect x="10" y="26" width="5" height="25" fill={CREAM} />
        <path d="M9.5 26 12.5 19 15.5 26Z" fill={GREEN} />
        <rect x="49" y="26" width="5" height="25" fill={CREAM} />
        <path d="M48.5 26 51.5 19 54.5 26Z" fill={GREEN} />
        <rect x="18" y="34" width="28" height="17" rx="1.5" fill={CREAM} />
        <path d="M20 35c0-10 6-15 12-18 6 3 12 8 12 18Z" fill={GREEN} />
        <line x1="32" y1="17" x2="32" y2="11" stroke={GOLD} strokeWidth="1.6" />
        <circle cx="32" cy="10" r="1.8" fill={GOLD} />
        <path d="M28 51v-6a4 4 0 0 1 8 0v6Z" fill={DEEP} />
        <path d="M21 43v-3a2 2 0 0 1 4 0v3ZM39 43v-3a2 2 0 0 1 4 0v3Z" fill={GREEN} />
      </>
    ),
  },
  kaaba: {
    bg: "#fbf1da",
    draw: () => (
      <>
        <ellipse cx="34" cy="52" rx="22" ry="3" fill="#ecdcb4" />
        <path d="M17 21 23 16h28l-6 5Z" fill="#3b3e44" />
        <path d="M45 21l6-5v29l-6 5Z" fill="#2b2d31" />
        <rect x="17" y="21" width="28" height="29" fill="#1c1d20" />
        <rect x="17" y="27" width="28" height="4" fill={GOLD} />
        <path d="M45 27l6-5v4l-6 5Z" fill="#b8913f" />
        <rect x="33" y="37" width="7" height="11" rx="1" fill={GOLD} />
        <path d="M19 29h2M23 29h2M27 29h2M31 29h2M35 29h2M39 29h2" stroke="#1c1d20" strokeWidth=".6" />
      </>
    ),
  },
  aqsa: {
    bg: "#e6effa",
    draw: () => (
      <>
        <rect x="10" y="50" width="44" height="4" rx="2" fill="#c9d9ee" />
        <rect x="12" y="36" width="40" height="15" fill="#2f6db5" />
        <path d="M12 40h40M12 47h40" stroke="#5c8fd0" strokeWidth="1.2" />
        <path d="M16 46v-3a2 2 0 0 1 4 0v3ZM24 46v-3a2 2 0 0 1 4 0v3ZM36 46v-3a2 2 0 0 1 4 0v3ZM44 46v-3a2 2 0 0 1 4 0v3Z" fill="#f6ead0" />
        <rect x="21" y="30" width="22" height="6" fill="#255a96" />
        <path d="M20 31c0-10 6-15 12-16 6 1 12 6 12 16Z" fill="#e7b93c" />
        <path d="M24 26c1-4 4-7 8-8" stroke="#f6d986" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <line x1="32" y1="15" x2="32" y2="9" stroke={GOLD} strokeWidth="1.6" />
        <circle cx="32" cy="8.5" r="1.7" fill={GOLD} />
      </>
    ),
  },
  mushaf: {
    bg: "#e8f1fb",
    draw: () => (
      <>
        <path d="M19 54 45 32M45 54 19 32" stroke="#9a6b3f" strokeWidth="4" strokeLinecap="round" />
        <path d="M32 35c-5-4-11-5-17-4V17c6-1 12 0 17 4Z" fill="#fff" stroke={GREEN} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M32 35c5-4 11-5 17-4V17c-6-1-12 0-17 4Z" fill="#fff" stroke={GREEN} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M19 22c3-.5 6 0 9 1.5M19 26c3-.5 6 0 9 1.5M45 22c-3-.5-6 0-9 1.5M45 26c-3-.5-6 0-9 1.5" stroke={GOLD} strokeWidth="1.4" strokeLinecap="round" fill="none" />
        <line x1="32" y1="21" x2="32" y2="35" stroke={GREEN} strokeWidth="1.4" />
      </>
    ),
  },
  moon: {
    bg: "#1f3a5a",
    draw: (id) => (
      <>
        <defs>
          <mask id={`m${id}`}>
            <circle cx="29" cy="33" r="15" fill="#fff" />
            <circle cx="36" cy="27" r="13" fill="#000" />
          </mask>
        </defs>
        <circle cx="29" cy="33" r="15" fill="#f3d27a" mask={`url(#m${id})`} />
        <polygon points={star5(44, 22, 6)} fill="#f3d27a" />
        <circle cx="16" cy="16" r="1.2" fill="#fff" opacity=".8" />
        <circle cx="50" cy="44" r="1" fill="#fff" opacity=".7" />
        <circle cx="46" cy="10" r=".9" fill="#fff" opacity=".7" />
      </>
    ),
  },
  lantern: {
    bg: "#fff0dc",
    draw: () => (
      <>
        <circle cx="32" cy="9" r="3" fill="none" stroke="#b8862f" strokeWidth="1.8" />
        <path d="M23 20 32 12l9 8Z" fill="#c9a24a" />
        <path d="M23 20h18l4 12-4 14H23l-4-14Z" fill="#e9a93a" />
        <path d="M27 23h10l3 9-3 11H27l-3-11Z" fill="#ffe7a3" />
        <circle cx="32" cy="33" r="4" fill="#fff6d6" />
        <path d="M32 23v20M24 32h16" stroke="#c9862a" strokeWidth="1.2" />
        <path d="M25 46h14l-3 5h-8Z" fill="#c9a24a" />
        <circle cx="32" cy="54" r="1.6" fill="#c9a24a" />
      </>
    ),
  },
  minaret: {
    bg: "#e9f4ef",
    draw: () => (
      <>
        <rect x="14" y="51" width="36" height="4" rx="2" fill="#bfe0d2" />
        <rect x="26.5" y="24" width="11" height="28" fill={CREAM} />
        <rect x="23.5" y="31" width="17" height="3.4" rx="1.2" fill={GREEN} />
        <rect x="28.5" y="15" width="7" height="9" fill={CREAM} />
        <rect x="26.5" y="22.5" width="11" height="2.4" rx="1" fill={GREEN} />
        <path d="M27.5 15 32 7l4.5 8Z" fill={GREEN} />
        <circle cx="32" cy="6" r="1.5" fill={GOLD} />
        <path d="M30 44v-4a2 2 0 0 1 4 0v4ZM30 18.5v-1.5a2 2 0 0 1 4 0v1.5Z" fill={DEEP} />
      </>
    ),
  },
  tasbih: {
    bg: "#f3ecfb",
    draw: () => (
      <>
        {Array.from({ length: 18 }, (_, i) => {
          const a = Math.PI / 2 + (i * 2 * Math.PI) / 19 + Math.PI / 19;
          return <circle key={i} cx={32 + 14 * Math.cos(a)} cy={27 + 14 * Math.sin(a)} r="3.1" fill={i % 6 === 5 ? GOLD : "#7b4fb0"} />;
        })}
        <circle cx="32" cy="43" r="3.6" fill={GOLD} />
        <line x1="32" y1="46" x2="32" y2="50" stroke="#b8913f" strokeWidth="1.6" />
        <path d="M29 50h6l1.5 7h-9Z" fill={GOLD} />
      </>
    ),
  },
  prayermat: {
    bg: "#fbeceb",
    draw: () => (
      <>
        <rect x="17" y="9" width="30" height="45" rx="3" fill="#b4443b" />
        <rect x="20" y="12" width="24" height="39" rx="2" fill="none" stroke="#e9c46a" strokeWidth="1.4" />
        <path d="M24 47V29c0-6 4-10 8-12 4 2 8 6 8 12v18Z" fill="#8c2f29" stroke="#e9c46a" strokeWidth="1.3" />
        <polygon points={star5(32, 35, 3.2)} fill="#e9c46a" />
        <path d="M19 54v3M23 54v3M27 54v3M31 54v3M35 54v3M39 54v3M43 54v3" stroke="#e9c46a" strokeWidth="1.2" />
      </>
    ),
  },
  palm: {
    bg: "#fff4e2",
    draw: () => (
      <>
        <ellipse cx="32" cy="55" rx="14" ry="2.6" fill="#f0dcb0" />
        <path d="M31 55c-1-10-1-20 2-31" stroke="#9a6b3f" strokeWidth="4.2" strokeLinecap="round" fill="none" />
        <path d="M33 23c-6-6-14-6-20-2 7-1 13 1 20 2Z" fill="#2e9b5f" />
        <path d="M33 23c6-6 14-6 20-2-7-1-13 1-20 2Z" fill="#2e9b5f" />
        <path d="M33 23c-3-7-9-11-15-11 5 3 10 6 15 11Z" fill="#3cb371" />
        <path d="M33 23c3-7 9-11 15-11-5 3-10 6-15 11Z" fill="#3cb371" />
        <path d="M33 23c0-7 2-12 6-15-2 5-4 9-6 15Z" fill="#2e9b5f" />
        <circle cx="30" cy="27" r="1.9" fill="#8b4513" /><circle cx="33.5" cy="28" r="1.9" fill="#8b4513" /><circle cx="36.5" cy="26.5" r="1.9" fill="#8b4513" />
      </>
    ),
  },
  dates: {
    bg: "#fcefe3",
    draw: () => (
      <>
        <ellipse cx="25" cy="32" rx="5" ry="7.5" transform="rotate(-25 25 32)" fill="#7a3b14" />
        <ellipse cx="39" cy="32" rx="5" ry="7.5" transform="rotate(25 39 32)" fill="#8a4518" />
        <ellipse cx="32" cy="28" rx="5" ry="7.5" fill="#6d3410" />
        <path d="M30 24c.5-2 1.5-3 3-3.5M23.5 29c.8-1.6 2-2.6 3.4-3M37.5 29c.6-1.6 1.8-2.6 3.2-3" stroke="#c07a45" strokeWidth="1.2" strokeLinecap="round" fill="none" />
        <path d="M13 36h38c0 10-8 17-19 17S13 46 13 36Z" fill={GREEN} />
        <path d="M17 40h30" stroke={GOLD} strokeWidth="1.6" />
      </>
    ),
  },
  qalam: {
    bg: "#eceffb",
    draw: () => (
      <>
        <path d="M44 9c4 6 2 17-8 27l-6-2c5-11 8-19 14-25Z" fill="#fff" stroke="#5a6fc4" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M43 13c-3 7-7 14-11 20" stroke="#5a6fc4" strokeWidth="1.1" fill="none" />
        <path d="M30 34l-3 8 6-5Z" fill="#2b2d31" />
        <path d="M16 44h24v7a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4Z" fill="#2d3e7a" />
        <rect x="19" y="40" width="18" height="4" rx="1.5" fill="#3d52a0" />
        <path d="M20 49h16" stroke={GOLD} strokeWidth="1.4" />
      </>
    ),
  },
  star: {
    bg: "#fff7d6",
    draw: () => (
      <>
        <polygon points={star5(32, 33, 19)} fill="#f5c344" stroke="#e0a722" strokeWidth="1.6" strokeLinejoin="round" />
        <circle cx="26" cy="31" r="1.8" fill="#fff" opacity=".7" />
      </>
    ),
  },
  flower: {
    bg: "#fdeef3",
    draw: () => (
      <>
        <path d="M32 40v15" stroke="#3cb371" strokeWidth="3" strokeLinecap="round" />
        <path d="M32 50c-6-1-9-5-9-8 5 0 8 3 9 8Z" fill="#3cb371" />
        {Array.from({ length: 6 }, (_, i) => {
          const a = (i * Math.PI) / 3;
          return <circle key={i} cx={32 + 8 * Math.cos(a)} cy={27 + 8 * Math.sin(a)} r="6.5" fill="#f07fa6" />;
        })}
        <circle cx="32" cy="27" r="5.5" fill="#f5c344" />
      </>
    ),
  },
  sun: {
    bg: "#fff4dc",
    draw: () => (
      <>
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i * Math.PI) / 6;
          return <line key={i} x1={32 + 16 * Math.cos(a)} y1={32 + 16 * Math.sin(a)} x2={32 + 22 * Math.cos(a)} y2={32 + 22 * Math.sin(a)} stroke="#f2a33a" strokeWidth="3" strokeLinecap="round" />;
        })}
        <circle cx="32" cy="32" r="12" fill="#f8c444" />
      </>
    ),
  },
  tree: {
    bg: "#e9f6ec",
    draw: () => (
      <>
        <rect x="29.5" y="38" width="5" height="16" rx="2" fill="#9a6b3f" />
        <circle cx="32" cy="24" r="12" fill="#3cb371" />
        <circle cx="22" cy="32" r="9" fill="#2e9b5f" />
        <circle cx="42" cy="32" r="9" fill="#2e9b5f" />
        <circle cx="27" cy="21" r="2" fill="#7fd6a3" />
      </>
    ),
  },
  rainbow: {
    bg: "#eef6fd",
    draw: () => (
      <>
        {["#ef5b5b", "#f5a524", "#f5d33a", "#4cc27a", "#4a90e2"].map((c, i) => (
          <path key={c} d={`M${10 + i * 4} 44a${22 - i * 4} ${22 - i * 4} 0 0 1 ${44 - i * 8} 0`} fill="none" stroke={c} strokeWidth="4" />
        ))}
        <ellipse cx="14" cy="46" rx="8" ry="4.5" fill="#fff" />
        <ellipse cx="50" cy="46" rx="8" ry="4.5" fill="#fff" />
      </>
    ),
  },
  rocket: {
    bg: "#eaf0fb",
    draw: () => (
      <>
        <path d="M32 8c7 6 9 15 8 26H24c-1-11 1-20 8-26Z" fill="#fff" stroke="#c9d3e6" strokeWidth="1.2" />
        <path d="M32 8c3 2.5 5 5.5 6.3 9H25.7C27 13.5 29 10.5 32 8Z" fill="#ef5b5b" />
        <circle cx="32" cy="24" r="4" fill="#4a90e2" stroke="#2f6db5" strokeWidth="1.4" />
        <path d="M24 28l-6 9h7ZM40 28l6 9h-7Z" fill="#ef5b5b" />
        <path d="M27 34h10l-2 5h-6Z" fill="#9aa6bd" />
        <path d="M29 40c0 6 3 10 3 10s3-4 3-10Z" fill="#f5a524" />
      </>
    ),
  },
};

/** Shown in the picker: Islamic first, then a few general ones. */
export const AVATAR_CHOICES = [
  "mosque", "kaaba", "aqsa", "mushaf", "moon", "lantern",
  "minaret", "tasbih", "prayermat", "palm", "dates", "qalam",
  "star", "flower", "sun", "tree", "rainbow", "rocket",
] as const;

/** Older picture ids that are no longer offered still display. */
const LEGACY: Record<string, string> = { book: "mushaf", bird: "palm", fish: "dates", cat: "lantern" };

export function KidAvatarArt({ avatar, size = 56 }: { avatar: string; size?: number }) {
  const id = useId().replace(/:/g, "");
  const art = AVATAR_ART[avatar] ?? AVATAR_ART[LEGACY[avatar] ?? ""] ?? AVATAR_ART.star;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden className="kid-avatar-art">
      <circle cx="32" cy="32" r="32" fill={art.bg} />
      {art.draw(id)}
    </svg>
  );
}

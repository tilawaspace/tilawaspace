import { useId } from "react";

/**
 * TilawaSpace mark: a mihrab arch framing an open mushaf beneath a glowing crescent —
 * recitation, the Quran and the mosque in one modern line mark.
 */
export function LogoMark({ size = 36 }: { size?: number }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden className="logo-mark">
      <defs>
        <linearGradient id={`bg${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#14785c" />
          <stop offset="1" stopColor="#0a4434" />
        </linearGradient>
        <linearGradient id={`gd${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f1d58a" />
          <stop offset="1" stopColor="#c9a24a" />
        </linearGradient>
        <radialGradient id={`gl${id}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#f6e3a8" stopOpacity="0.55" />
          <stop offset="1" stopColor="#f6e3a8" stopOpacity="0" />
        </radialGradient>
        <mask id={`cr${id}`}>
          <circle cx="32" cy="26" r="6.4" fill="#fff" />
          <circle cx="35" cy="23.6" r="5.4" fill="#000" />
        </mask>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#bg${id})`} />
      <path d="M17 50V30.5C17 21.5 23.5 15.5 32 11c8.5 4.5 15 10.5 15 19.5V50" fill="none" stroke={`url(#gd${id})`} strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="32" cy="26" r="11" fill={`url(#gl${id})`} />
      <circle cx="32" cy="26" r="6.4" fill={`url(#gd${id})`} mask={`url(#cr${id})`} />
      <circle cx="37.2" cy="27.4" r="1.05" fill="#f6e3a8" />
      <path d="M32 47c-3.6-2.6-7.6-3.3-11.5-2.4v-9.2c3.9-.9 7.9-.2 11.5 2.4 3.6-2.6 7.6-3.3 11.5-2.4v9.2c-3.9-.9-7.9-.2-11.5 2.4z" fill="#fff" />
      <path d="M32 37.8V47" stroke="#0f5f4a" strokeWidth="1.2" />
    </svg>
  );
}

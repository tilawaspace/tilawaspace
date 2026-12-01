import { useId } from "react";

/**
 * TilawaSpace mark: a mihrab arch framing an open mushaf beneath the eight-pointed
 * Rub el Hizb star — recitation, the Quran and the mosque in one modern line mark.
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
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#bg${id})`} />
      <path d="M17 50V30.5C17 21.5 23.5 15.5 32 11c8.5 4.5 15 10.5 15 19.5V50" fill="none" stroke={`url(#gd${id})`} strokeWidth="2.6" strokeLinecap="round" />
      <g transform="translate(32 26)" fill={`url(#gd${id})`}>
        <rect x="-4.3" y="-4.3" width="8.6" height="8.6" />
        <rect x="-4.3" y="-4.3" width="8.6" height="8.6" transform="rotate(45)" />
      </g>
      <circle cx="32" cy="26" r="1.5" fill="#0f5f4a" />
      <path d="M32 47c-3.6-2.6-7.6-3.3-11.5-2.4v-9.2c3.9-.9 7.9-.2 11.5 2.4 3.6-2.6 7.6-3.3 11.5-2.4v9.2c-3.9-.9-7.9-.2-11.5 2.4z" fill="#fff" />
      <path d="M32 37.8V47" stroke="#0f5f4a" strokeWidth="1.2" />
    </svg>
  );
}

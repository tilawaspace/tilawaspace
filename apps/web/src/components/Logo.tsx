import { useId } from "react";

/**
 * TilawaSpace mark: an open mushaf drawn with sound-wave bars — the Quran and its recitation in one shape.
 * Same drawing as /favicon.svg and the app icons.
 */
export function LogoMark({ size = 36 }: { size?: number }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden className="logo-mark">
      <defs>
        <linearGradient id={`bg${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#13755a" />
          <stop offset="1" stopColor="#0b4a39" />
        </linearGradient>
        <linearGradient id={`gd${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3d991" />
          <stop offset="1" stopColor="#cda54c" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill={`url(#bg${id})`} />
      <g fill={`url(#gd${id})`}>
        <rect x="27.03" y="28.62" width="3.14" height="14.84" rx="1.57" />
        <rect x="22.91" y="22.31" width="3.14" height="22.74" rx="1.57" />
        <rect x="18.78" y="18.95" width="3.14" height="25.69" rx="1.57" />
        <rect x="14.66" y="20.05" width="3.14" height="20.80" rx="1.57" />
        <rect x="10.54" y="21.56" width="3.14" height="16.23" rx="1.57" />
        <rect x="33.84" y="28.62" width="3.14" height="14.84" rx="1.57" />
        <rect x="37.96" y="22.31" width="3.14" height="22.74" rx="1.57" />
        <rect x="42.08" y="18.95" width="3.14" height="25.69" rx="1.57" />
        <rect x="46.20" y="20.05" width="3.14" height="20.80" rx="1.57" />
        <rect x="50.32" y="21.56" width="3.14" height="16.23" rx="1.57" />
      </g>
    </svg>
  );
}

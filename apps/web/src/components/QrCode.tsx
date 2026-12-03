import { useMemo } from "react";
import qrcode from "qrcode-generator";

/** QR code drawn as an SVG path (works offline, no third-party service). */
export function QrCode({ value, size = 168, label }: { value: string; size?: number; label: string }) {
  const { n, d } = useMemo(() => {
    const qr = qrcode(0, "M");
    qr.addData(value);
    qr.make();
    const count = qr.getModuleCount();
    let path = "";
    for (let r = 0; r < count; r++) for (let c = 0; c < count; c++) if (qr.isDark(r, c)) path += `M${c} ${r}h1v1h-1z`;
    return { n: count, d: path };
  }, [value]);
  return (
    <svg className="qr" viewBox={`-2 -2 ${n + 4} ${n + 4}`} width={size} height={size} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect x="-2" y="-2" width={n + 4} height={n + 4} fill="#fff" />
      <path d={d} fill="#0f2a22" />
    </svg>
  );
}

/**
 * Modern QR: rounded dots, rounded finder "eyes" in brand green, and an optional logo in the
 * middle (high error correction keeps it scannable).
 */
export function BrandQr({ value, size = 168, label, logo }: { value: string; size?: number; label: string; logo?: string }) {
  const { n, dots } = useMemo(() => {
    const qr = qrcode(0, logo ? "H" : "M");
    qr.addData(value);
    qr.make();
    const count = qr.getModuleCount();
    const inEye = (r: number, c: number) => (r < 7 && c < 7) || (r < 7 && c >= count - 7) || (r >= count - 7 && c < 7);
    const hole = logo ? Math.ceil(count * 0.22) | 1 : 0;
    const lo = (count - hole) / 2, hi = lo + hole;
    const inLogo = (r: number, c: number) => hole > 0 && r >= lo - 1 && r < hi + 1 && c >= lo - 1 && c < hi + 1;
    const list: Array<[number, number]> = [];
    for (let r = 0; r < count; r++) for (let c = 0; c < count; c++) if (qr.isDark(r, c) && !inEye(r, c) && !inLogo(r, c)) list.push([c, r]);
    return { n: count, dots: list };
  }, [value, logo]);
  const eye = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x + 0.5} y={y + 0.5} width={6} height={6} rx={1.9} fill="none" stroke="#0f5f4a" strokeWidth={1} />
      <rect x={x + 2} y={y + 2} width={3} height={3} rx={0.9} fill="#0f5f4a" />
    </g>
  );
  const s = Math.ceil(n * 0.22);
  return (
    <svg className="qr qr-brand" viewBox={`-3 -3 ${n + 6} ${n + 6}`} width={size} height={size} role="img" aria-label={label}>
      <rect x="-3" y="-3" width={n + 6} height={n + 6} rx="4" fill="#fff" />
      <g fill="#14231d">{dots.map(([x, y]) => <rect key={`${x},${y}`} x={x + 0.04} y={y + 0.04} width={0.92} height={0.92} rx={0.3} />)}</g>
      {eye(0, 0)}{eye(n - 7, 0)}{eye(0, n - 7)}
      {logo && <image href={logo} x={(n - s) / 2} y={(n - s) / 2} width={s} height={s} />}
    </svg>
  );
}

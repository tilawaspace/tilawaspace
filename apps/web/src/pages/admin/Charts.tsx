import { useState } from "react";
import { useI18n } from "../../lib/i18n";

/**
 * Single-series column chart (one hue, no legend needed — the title names the series).
 * Thin columns with a 2px gap, rounded data-ends on the baseline, recessive grid,
 * and a hover/focus tooltip on every column.
 */
export function ColumnChart({ title, data, total }: { title: string; data: Array<{ label: string; value: number }>; total?: string }) {
  const { fmtNum, fmtDate } = useI18n();
  const [hover, setHover] = useState<number | null>(null);
  const W = 600, H = 170, padL = 30, padB = 22, padT = 8;
  const max = Math.max(1, ...data.map((d) => d.value));
  const nice = max <= 4 ? 4 : Math.ceil(max / 4) * 4;
  const step = (W - padL) / data.length;
  const bw = Math.max(2, step - 2);
  const y = (v: number) => padT + (H - padT - padB) * (1 - v / nice);
  const h = hover != null ? data[hover] : null;
  return (
    <figure className="chart card">
      <figcaption className="row between wrap gap-sm">
        <strong>{title}</strong>
        {total && <span className="muted small">{total}</span>}
      </figcaption>
      <div className="chart-box" onMouseLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} preserveAspectRatio="none">
          {[0, 0.5, 1].map((f) => (
            <g key={f}>
              <line x1={padL} x2={W} y1={y(nice * f)} y2={y(nice * f)} className="chart-grid" />
              <text x={padL - 6} y={y(nice * f) + 4} className="chart-axis" textAnchor="end">{fmtNum(Math.round(nice * f))}</text>
            </g>
          ))}
          {data.map((d, i) => {
            const x = padL + i * step + 1;
            const top = y(d.value);
            const base = H - padB;
            const hh = Math.max(0, base - top);
            const r = Math.min(4, bw / 2, hh);
            return (
              <g key={d.label} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0} aria-label={`${d.label}: ${d.value}`}>
                <rect x={x - 1} y={padT} width={step} height={H - padT - padB} fill="transparent" />
                {hh > 0 && (
                  <path
                    className={`chart-bar ${hover === i ? "active" : ""}`}
                    d={`M${x},${base} V${top + r} Q${x},${top} ${x + r},${top} H${x + bw - r} Q${x + bw},${top} ${x + bw},${top + r} V${base} Z`}
                  />
                )}
              </g>
            );
          })}
          <line x1={padL} x2={W} y1={H - padB} y2={H - padB} className="chart-baseline" />
          {data.map((d, i) => ((i % 7 === 0 && data.length - 1 - i >= 4) || i === data.length - 1 ? (
            <text key={d.label} x={padL + i * step + step / 2} y={H - 6} className="chart-axis" textAnchor="middle">{fmtDate(d.label, { day: "numeric", month: "short" })}</text>
          ) : null))}
        </svg>
        {h && hover != null && (
          <div className="chart-tip" style={{ insetInlineStart: `${((padL + hover * step + step / 2) / W) * 100}%` }}>
            <span className="muted">{fmtDate(h.label, { weekday: "short", day: "numeric", month: "short" })}</span>
            <strong>{fmtNum(h.value)}</strong>
          </div>
        )}
      </div>
    </figure>
  );
}

/** Horizontal bars for a category breakdown, with the value and share written next to each bar. */
export function BarList({ title, items }: { title: string; items: Array<{ label: string; value: number }> }) {
  const { fmtNum } = useI18n();
  const total = items.reduce((s, i) => s + i.value, 0);
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="card barlist">
      <strong>{title}</strong>
      <div className="stack-sm mt">
        {items.map((i, idx) => (
          <div key={`${idx}-${i.label}`} className="barlist-row" title={`${i.label}: ${i.value}`}>
            <span className="barlist-label">{i.label}</span>
            <span className="barlist-track"><span className="barlist-fill" style={{ width: `${(i.value / max) * 100}%` }} /></span>
            <span className="barlist-value">{fmtNum(i.value)}{total ? <span className="muted"> · {Math.round((i.value / total) * 100)}%</span> : null}</span>
          </div>
        ))}
        {!items.length && <span className="muted small">—</span>}
      </div>
    </div>
  );
}

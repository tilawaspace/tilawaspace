import { useQuery } from "@tanstack/react-query";
import { HardDrives, Database, Cpu, FolderSimple, DownloadSimple, ArrowClockwise } from "@phosphor-icons/react";
import { api } from "../../lib/api";
import { useI18n, type TKey } from "../../lib/i18n";
import { ErrorBox, Spinner } from "../../components/ui";

interface System {
  disk: { totalBytes: number; freeBytes: number; usedBytes: number } | null;
  uploads: { folderBytes: number; files: number; byKind: Partial<Record<"IMAGE" | "AUDIO" | "VIDEO", { count: number; bytes: number }>>; maxUploadMb: number };
  database: { bytes: number; tables: Array<{ name: string; bytes: number; rows: number }> };
  server: {
    node: string; platform: string; cpus: number; loadAvg: number[];
    memory: { processRss: number; heapUsed: number; systemTotal: number; systemFree: number };
    uptimeSec: number; systemUptimeSec: number; environment: string;
  };
  services: { mail: string[]; push: { fcm: boolean; hms: boolean } };
}

export const fmtBytes = (n: number) => {
  if (!Number.isFinite(n) || n <= 0) return "0 B";
  const u = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(u.length - 1, Math.floor(Math.log(n) / Math.log(1024)));
  return `${(n / 1024 ** i).toFixed(i >= 2 ? 1 : 0)} ${u[i]}`;
};

const BRAND_FILES = [
  { file: "tilawaspace-icon-1024.png", label: "brand.icon1024", size: "1024×1024 PNG" },
  { file: "tilawaspace-icon-512.png", label: "brand.icon512", size: "512×512 PNG" },
  { file: "tilawaspace-profile-1080.png", label: "brand.profile", size: "1080×1080 PNG" },
  { file: "tilawaspace-cover-1200x630.png", label: "brand.cover", size: "1200×630 PNG" },
  { file: "tilawaspace-logo.svg", label: "brand.svg", size: "SVG" },
] as const;

function Meter({ used, total, label }: { used: number; total: number; label: string }) {
  const pct = total ? Math.min(100, (used / total) * 100) : 0;
  return (
    <div className="meter">
      <div className="row between small"><span>{label}</span><strong dir="ltr">{fmtBytes(used)} / {fmtBytes(total)}</strong></div>
      <div className={`meter-bar ${pct > 85 ? "danger" : pct > 70 ? "warn" : ""}`} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
        <span style={{ width: `${pct}%` }} />
      </div>
      <span className="small muted">{Math.round(pct)}%</span>
    </div>
  );
}

export function SystemPanel() {
  const { t, fmtNum } = useI18n();
  const q = useQuery({ queryKey: ["admin", "system"], queryFn: () => api<System>("/admin/system"), refetchInterval: 60_000 });
  const dur = (s: number) => {
    const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
    return t("sys.duration", { d, h, m });
  };
  return (
    <div className="stack">
      {q.isLoading ? <Spinner /> : q.isError ? <ErrorBox error={q.error} /> : q.data && (() => {
        const s = q.data;
        const kinds = (["IMAGE", "AUDIO", "VIDEO"] as const).map((k) => ({ k, ...(s.uploads.byKind[k] ?? { count: 0, bytes: 0 }) }));
        return (
          <>
            <div className="row between wrap gap-sm">
              <p className="muted small">{t("sys.intro")}</p>
              <button className="btn btn-ghost btn-sm" onClick={() => q.refetch()} disabled={q.isFetching}><ArrowClockwise size={16} /> {t("sys.refresh")}</button>
            </div>
            <div className="grid-2">
              <section className="card stack-sm">
                <h3 className="row gap-sm"><HardDrives size={20} /> {t("sys.disk")}</h3>
                {s.disk ? <Meter used={s.disk.usedBytes} total={s.disk.totalBytes} label={t("sys.diskUsed")} /> : <p className="muted small">—</p>}
                {s.disk && <p className="small">{t("sys.free")}: <strong dir="ltr">{fmtBytes(s.disk.freeBytes)}</strong></p>}
              </section>
              <section className="card stack-sm">
                <h3 className="row gap-sm"><FolderSimple size={20} /> {t("sys.uploads")}</h3>
                <p className="small">{t("sys.uploadsTotal", { n: fmtNum(s.uploads.files) })} · <strong dir="ltr">{fmtBytes(s.uploads.folderBytes)}</strong></p>
                {kinds.map((k) => (
                  <div key={k.k} className="row between small">
                    <span>{t(`sys.kind.${k.k}` as TKey)} · {fmtNum(k.count)}</span>
                    <strong dir="ltr">{fmtBytes(k.bytes)}</strong>
                  </div>
                ))}
                <p className="small muted">{t("sys.uploadNote")}</p>
              </section>
              <section className="card stack-sm">
                <h3 className="row gap-sm"><Database size={20} /> {t("sys.database")}</h3>
                <p className="small">{t("sys.dbSize")}: <strong dir="ltr">{fmtBytes(s.database.bytes)}</strong></p>
                <div className="sys-table">
                  {s.database.tables.map((tb) => (
                    <div key={tb.name} className="row between small">
                      <span dir="ltr">{tb.name}</span>
                      <span className="muted" dir="ltr">{fmtNum(tb.rows)} · {fmtBytes(tb.bytes)}</span>
                    </div>
                  ))}
                </div>
              </section>
              <section className="card stack-sm">
                <h3 className="row gap-sm"><Cpu size={20} /> {t("sys.server")}</h3>
                <Meter used={s.server.memory.systemTotal - s.server.memory.systemFree} total={s.server.memory.systemTotal} label={t("sys.memory")} />
                <div className="row between small"><span>{t("sys.appMemory")}</span><strong dir="ltr">{fmtBytes(s.server.memory.processRss)}</strong></div>
                <div className="row between small"><span>{t("sys.cpu")}</span><strong dir="ltr">{s.server.cpus} × · {s.server.loadAvg.join(" / ")}</strong></div>
                <div className="row between small"><span>{t("sys.uptime")}</span><strong>{dur(s.server.uptimeSec)}</strong></div>
                <div className="row between small"><span>{t("sys.runtime")}</span><strong dir="ltr">Node {s.server.node} · {s.server.environment}</strong></div>
                <div className="row between small"><span>{t("sys.mail")}</span><strong dir="ltr">{s.services.mail.length ? s.services.mail.join(" → ") : "—"}</strong></div>
              </section>
            </div>
          </>
        );
      })()}

      <section className="card stack">
        <h3 className="row gap-sm"><DownloadSimple size={20} /> {t("brand.title")}</h3>
        <p className="small muted">{t("brand.text")}</p>
        <div className="brand-grid">
          {BRAND_FILES.map((f) => (
            <a key={f.file} className="brand-item" href={`/brand/${f.file}`} download={f.file}>
              <span className={`brand-thumb ${f.file.includes("cover") ? "wide" : ""}`} style={{ backgroundImage: `url(/brand/${f.file})` }} aria-hidden />
              <strong>{t(f.label)}</strong>
              <span className="small muted" dir="ltr">{f.size}</span>
              <span className="btn btn-ghost btn-sm"><DownloadSimple size={14} /> {t("brand.download")}</span>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}

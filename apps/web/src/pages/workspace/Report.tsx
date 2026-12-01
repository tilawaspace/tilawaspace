import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { useI18n, type TKey } from "../../lib/i18n";
import type { MonthlyReport } from "../../lib/types";
import { ErrorBox, ScoreBar, Spinner } from "../../components/ui";

const LABELS: Record<string, TKey> = {
  memorization: "eval.memorization",
  recitation: "ws.recitation",
  tajweed: "eval.tajweed",
  revision: "ws.revision",
  commitment: "ws.commitment",
};

/** Printable monthly student report — used by teachers (workspace) and students/parents (learning). */
export function ReportPage() {
  const { scope, id, month } = useParams();
  const { t, tx, fmtDate, fmtNum, lang, back } = useI18n();
  const [childId, kidEnrollment] = (id ?? "").split("~");
  const base =
    scope === "workspace" ? `/workspace/students/${id}`
    : scope === "kids" ? `/kids/children/${childId}/enrollments/${kidEnrollment}`
    : `/learning/enrollments/${id}`;
  const q = useQuery({ queryKey: ["report", scope, id, month], queryFn: () => api<{ report: MonthlyReport }>(`${base}/reports/${month}`) });
  if (q.isLoading) return <Spinner />;
  if (q.isError) return <div className="narrow"><ErrorBox error={q.error} /></div>;
  const r = q.data!.report;
  const [y, m] = r.month.split("-").map(Number);
  const monthLabel = new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en-GB", { month: "long", year: "numeric" }).format(new Date(y, m - 1, 1));
  return (
    <div className="report-page">
      <div className="cert-toolbar no-print">
        <Link to={scope === "workspace" ? `/workspace/students/${id}` : scope === "kids" ? `/kids/${childId}` : `/learning/${id}`} className="btn btn-ghost">{back} {t("common.back")}</Link>
        <button className="btn btn-primary" onClick={() => window.print()}>{t("common.print")}</button>
      </div>
      <article className="report card">
        <header className="report-head">
          <div>
            <div className="muted small">{t("appName")} · {t("ws.monthlyReport")}</div>
            <h1>{r.student.name} {r.studentOfMonth && "🌟"}</h1>
            <div className="muted">{monthLabel}{r.student.group && ` · ${r.student.group}`}</div>
          </div>
          <div className="report-teacher">
            <span className="muted small">{t("cert.issuedBy")}</span>
            <strong>{r.teacher.displayName}</strong>
          </div>
        </header>
        {r.student.target && <p><strong>{t("ws.target")}:</strong> {r.student.target}</p>}
        <div className="stat-grid">
          <div className="stat"><span className="stat-value">{fmtNum(r.memorization.newAyahs)}</span><span className="small muted">{t("ws.newAyahs")}</span></div>
          <div className="stat"><span className="stat-value">{fmtNum(r.memorization.revisedAyahs)}</span><span className="small muted">{t("ws.revisedAyahs")}</span></div>
          <div className="stat"><span className="stat-value">{r.attendance.rate == null ? "—" : `${fmtNum(r.attendance.rate)}%`}</span><span className="small muted">{t("ws.attendance")}</span></div>
          <div className="stat"><span className="stat-value">{fmtNum(r.assessments.count)}</span><span className="small muted">{t("ws.assessments")}</span></div>
        </div>
        <section>
          <h3>{t("ws.progress")}</h3>
          {r.memorization.entries.length ? (
            <ul>
              {r.memorization.entries.map((e) => (
                <li key={e.id}>
                  {tx("ws.kind", e.kind)}: <strong>{lang === "ar" ? `سورة ${e.surahName}` : e.surahNameEn}</strong> {t("post.ayahs", { from: e.ayahFrom, to: e.ayahTo })} <span className="muted small">· {fmtDate(e.date)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="muted">{t("common.empty")}</p>}
        </section>
        <section>
          <h3>{t("ws.averages")}</h3>
          <div className="stack-sm">
            {Object.entries(r.assessments.averages).map(([k, v]) => <ScoreBar key={k} label={t(LABELS[k])} value={v} max={10} />)}
          </div>
        </section>
        <section>
          <h3>{t("ws.attendance")}</h3>
          <p>
            {(["PRESENT", "LATE", "ABSENT", "EXCUSED"] as const).map((s) => `${tx("ws.att", s)}: ${fmtNum(r.attendance[s])}`).join(" · ")}
          </p>
        </section>
        {!!r.assessments.comments.length && (
          <section>
            <h3>{t("ws.teacherComments")}</h3>
            <ul>{r.assessments.comments.map((c, i) => <li key={i}>{c.comment} <span className="muted small">· {fmtDate(c.date)}</span></li>)}</ul>
          </section>
        )}
        {!!r.recommendations.length && (
          <section>
            <h3>{t("ws.recommendations")}</h3>
            <ul>{r.recommendations.map((k) => <li key={k}>{tx("rec", k)}</li>)}</ul>
          </section>
        )}
      </article>
    </div>
  );
}

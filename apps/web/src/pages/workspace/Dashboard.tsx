import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { useI18n } from "../../lib/i18n";
import type { Assessment, Enrollment, Lesson } from "../../lib/types";
import { ErrorBox, Spinner } from "../../components/ui";
import { Select } from "../../components/Select";

interface Dash {
  students: { total: number; active: number; pending: number };
  groups: number;
  upcomingLessons: Lesson[];
  attendanceThisMonth: { rate: number | null; total: number };
  recentAssessments: Array<Assessment & { enrollment: { id: string; studentName: string } }>;
  studentOfMonth: { reason: string | null; enrollment: { id: string; studentName: string } } | null;
}

function StudentOfMonthPicker() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const students = useQuery({ queryKey: ["ws", "students", "ACTIVE"], queryFn: () => api<{ students: Enrollment[] }>("/workspace/students?status=ACTIVE") });
  const [id, setId] = useState("");
  const [reason, setReason] = useState("");
  const m = useMutation({
    mutationFn: () => api(`/workspace/student-of-month/${new Date().toISOString().slice(0, 7)}`, { method: "PUT", body: { enrollmentId: id, reason: reason || undefined } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ws", "dashboard"] }),
  });
  return (
    <form className="stack-sm" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
      <Select required value={id} onChange={(e) => setId(e.target.value)}>
        <option value="">{t("ws.chooseSom")}</option>
        {students.data?.students.map((s) => <option key={s.id} value={s.id}>{s.studentName}</option>)}
      </Select>
      <input placeholder={t("common.notes")} value={reason} onChange={(e) => setReason(e.target.value)} />
      <ErrorBox error={m.error} />
      <button className="btn btn-primary" disabled={!id || m.isPending}>{t("common.save")}</button>
    </form>
  );
}

export function WorkspaceDashboard() {
  const { t, fmtNum, fmtDate, fwd } = useI18n();
  const q = useQuery({ queryKey: ["ws", "dashboard"], queryFn: () => api<Dash>("/workspace/dashboard") });
  if (q.isLoading) return <Spinner />;
  if (q.isError) return <ErrorBox error={q.error} />;
  const d = q.data!;
  const stats = [
    { label: t("ws.totalStudents"), value: fmtNum(d.students.total) },
    { label: t("ws.activeStudents"), value: fmtNum(d.students.active) },
    { label: t("ws.pending"), value: fmtNum(d.students.pending) },
    { label: t("ws.attendanceRate"), value: d.attendanceThisMonth.rate == null ? "—" : `${fmtNum(d.attendanceThisMonth.rate)}%` },
  ];
  return (
    <div className="stack">
      <div className="stat-grid">
        {stats.map((s) => (
          <div key={s.label} className="card stat">
            <span className="stat-value">{s.value}</span>
            <span className="muted small">{s.label}</span>
          </div>
        ))}
      </div>
      <div className="grid-2">
        <section className="card">
          <div className="row between"><h3>{t("ws.upcoming")}</h3><Link className="btn-link small" to="/workspace/lessons">{t("ws.lessons")} {fwd}</Link></div>
          {d.upcomingLessons.length ? (
            <div className="stack-sm mt">
              {d.upcomingLessons.map((l) => (
                <div key={l.id} className="list-row">
                  <strong>{l.title}</strong>
                  <div className="muted small">{fmtDate(l.startsAt, { dateStyle: "medium", timeStyle: "short" })} · {l.group?.name ?? l.enrollment?.studentName ?? t("ws.everyone")}</div>
                </div>
              ))}
            </div>
          ) : <p className="muted">{t("ws.noLessons")}</p>}
        </section>
        <section className="card">
          <h3>🌟 {t("ws.studentOfMonth")}</h3>
          {d.studentOfMonth ? (
            <p className="mt"><Link to={`/workspace/students/${d.studentOfMonth.enrollment.id}`}><strong>{d.studentOfMonth.enrollment.studentName}</strong></Link>{d.studentOfMonth.reason && <> — {d.studentOfMonth.reason}</>}</p>
          ) : null}
          <StudentOfMonthPicker />
        </section>
      </div>
      <section className="card">
        <h3>{t("ws.recentAssessments")}</h3>
        <div className="stack-sm mt">
          {d.recentAssessments.map((a) => (
            <Link key={a.id} to={`/workspace/students/${a.enrollment.id}`} className="list-row row between">
              <span><strong>{a.enrollment.studentName}</strong> <span className="muted small">· {fmtDate(a.date)}</span></span>
              <span className="small muted">
                {[a.memorization, a.recitation, a.tajweed, a.revision, a.commitment].map((v) => (v == null ? "–" : fmtNum(v))).join(" / ")}
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

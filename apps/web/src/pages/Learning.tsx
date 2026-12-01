import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useI18n } from "../lib/i18n";
import type { Assessment, Certificate, Enrollment, Lesson, Progress, UserSummary } from "../lib/types";
import { Empty, ErrorBox, PageHeader, Spinner, UserLink } from "../components/ui";
import { AssessmentTable, ProgressList } from "./workspace/StudentDetail";

export function LearningPage() {
  const { t, fwd } = useI18n();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["learning"], queryFn: () => api<{ enrollments: Enrollment[] }>("/learning/enrollments") });
  const certs = useQuery({ queryKey: ["my-certs"], queryFn: () => api<{ certificates: Array<Certificate & { issuer: UserSummary }> }>("/learning/certificates") });
  const respond = useMutation({
    mutationFn: ({ id, accept }: { id: string; accept: boolean }) => api(`/learning/enrollments/${id}/respond`, { body: { accept } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["learning"] }),
  });
  if (q.isLoading) return <Spinner />;
  const invites = q.data?.enrollments.filter((e) => e.status === "INVITED") ?? [];
  const active = q.data?.enrollments.filter((e) => e.status === "ACTIVE") ?? [];
  return (
    <div className="narrow stack">
      <PageHeader title={t("learn.title")} />
      {!!invites.length && (
        <section className="card">
          <h3>{t("learn.invitations")}</h3>
          {invites.map((e) => (
            <div key={e.id} className="row between wrap gap-sm mt">
              <UserLink user={e.teacher!} sub={e.group?.name} />
              <div className="row gap-sm">
                <button className="btn btn-primary" onClick={() => respond.mutate({ id: e.id, accept: true })}>{t("learn.accept")}</button>
                <button className="btn btn-ghost" onClick={() => respond.mutate({ id: e.id, accept: false })}>{t("learn.decline")}</button>
              </div>
            </div>
          ))}
          <ErrorBox error={respond.error} />
        </section>
      )}
      <section className="card">
        <h3>{t("learn.teachers")}</h3>
        {active.length ? (
          <div className="stack-sm mt">
            {active.map((e) => (
              <div key={e.id} className="row between list-row">
                <UserLink user={e.teacher!} sub={e.group?.name} />
                <Link to={`/learning/${e.id}`} className="btn btn-ghost">{fwd}</Link>
              </div>
            ))}
          </div>
        ) : (
          <Empty>{t("learn.none")} <Link to="/teachers">{t("learn.findTeacher")}</Link></Empty>
        )}
      </section>
      {!!certs.data?.certificates.length && (
        <section className="card">
          <h3>{t("learn.myCertificates")}</h3>
          <div className="stack-sm mt">
            {certs.data.certificates.map((c) => (
              <Link key={c.id} to={`/certificates/${c.refNumber}`} className="list-row">
                🏅 <strong>{c.title}</strong> <span className="muted small">— {c.issuer.displayName}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export function EnrollmentPage() {
  const { id } = useParams();
  const { t, fmtDate, back } = useI18n();
  const q = useQuery({
    queryKey: ["learning", id],
    queryFn: () =>
      api<{
        enrollment: Enrollment & { assessments: Assessment[]; progress: Progress[]; certificates: Certificate[]; attendance: Array<{ id: string; status: string; lesson: { title: string; startsAt: string } }> };
        upcomingLessons: Lesson[];
      }>(`/learning/enrollments/${id}`),
  });
  if (q.isLoading) return <Spinner />;
  if (q.isError) return <ErrorBox error={q.error} />;
  const { enrollment: e, upcomingLessons } = q.data!;
  const month = new Date().toISOString().slice(0, 7);
  return (
    <div className="narrow stack">
      <Link to="/learning" className="btn-link small">{back} {t("learn.title")}</Link>
      <div className="card row between wrap gap">
        <UserLink user={e.teacher!} sub={e.group?.name} avatar={56} />
        <Link className="btn btn-ghost" to={`/report/learning/${e.id}/${month}`}>{t("ws.monthlyReport")}</Link>
      </div>
      {e.memorizationTarget && <div className="card"><strong>{t("ws.target")}:</strong> {e.memorizationTarget}</div>}
      <section className="card">
        <h3>{t("ws.upcoming")}</h3>
        {upcomingLessons.length ? (
          <div className="stack-sm mt">
            {upcomingLessons.map((l) => (
              <div key={l.id} className="list-row">
                <strong>{l.title}</strong> · {fmtDate(l.startsAt, { dateStyle: "full", timeStyle: "short" })}
                {l.onlineUrl && <> · <a href={l.onlineUrl} target="_blank" rel="noreferrer noopener">{t("ws.onlineUrl")}</a></>}
                {l.location && <> · 📍 {l.location}</>}
              </div>
            ))}
          </div>
        ) : <p className="muted">{t("ws.noLessons")}</p>}
      </section>
      <section className="card"><h3>{t("ws.progress")}</h3><ProgressList items={e.progress} /></section>
      <section className="card"><h3>{t("ws.assessments")}</h3><AssessmentTable items={e.assessments} /></section>
    </div>
  );
}

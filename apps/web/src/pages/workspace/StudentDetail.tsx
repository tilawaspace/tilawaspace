import { askConfirm } from "../../components/ConfirmDialog";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { useI18n, type TKey } from "../../lib/i18n";
import { useSurahName } from "../../lib/quran";
import type { Assessment, Certificate, Enrollment, Progress } from "../../lib/types";
import { Avatar, ErrorBox, Field, Modal, Spinner } from "../../components/ui";
import { SurahPicker, type Ref } from "../../components/SurahPicker";
import { useGroups } from "./Students";
import { CertificateForm } from "./Certificates";
import { Select } from "../../components/Select";

const SCORE_KEYS = ["memorization", "recitation", "tajweed", "revision", "commitment"] as const;
const SCORE_LABEL: Record<(typeof SCORE_KEYS)[number], TKey> = {
  memorization: "eval.memorization",
  recitation: "ws.recitation",
  tajweed: "eval.tajweed",
  revision: "ws.revision",
  commitment: "ws.commitment",
};

export function ProgressList({ items, onDelete }: { items: Progress[]; onDelete?: (id: string) => void }) {
  const { t, tx, fmtDate } = useI18n();
  const surahName = useSurahName();
  if (!items.length) return <p className="muted">{t("common.empty")}</p>;
  return (
    <div className="stack-sm mt">
      {items.map((p) => (
        <div key={p.id} className="list-row row between">
          <span>
            <span className={`tag kind-${p.kind.toLowerCase()}`}>{tx("ws.kind", p.kind)}</span> <strong>{surahName(p.surahNumber)}</strong>{" "}
            {t("post.ayahs", { from: p.ayahFrom, to: p.ayahTo })}
            {p.note && <span className="muted small"> — {p.note}</span>}
          </span>
          <span className="row gap-sm small muted">
            {fmtDate(p.date)}
            {onDelete && <button className="btn-link small danger" onClick={() => onDelete(p.id)}>✕</button>}
          </span>
        </div>
      ))}
    </div>
  );
}

export function AssessmentTable({ items, onDelete }: { items: Assessment[]; onDelete?: (id: string) => void }) {
  const { t, fmtDate, fmtNum, tx } = useI18n();
  if (!items.length) return <p className="muted">{t("common.empty")}</p>;
  return (
    <div className="table-wrap mt">
      <table className="table">
        <thead>
          <tr>
            <th>{t("common.date")}</th>
            {SCORE_KEYS.map((k) => <th key={k}>{t(SCORE_LABEL[k])}</th>)}
            <th>{t("common.notes")}</th>
            {onDelete && <th />}
          </tr>
        </thead>
        <tbody>
          {items.map((a) => (
            <tr key={a.id}>
              <td>{fmtDate(a.date)}<div className="muted small">{tx("assessType", a.type)}</div></td>
              {SCORE_KEYS.map((k) => <td key={k}>{a[k] == null ? "–" : fmtNum(a[k]!)}</td>)}
              <td className="small">{a.comment}</td>
              {onDelete && <td><button className="btn-link small danger" onClick={() => onDelete(a.id)}>✕</button></td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ProgressForm({ id, onDone }: { id: string; onDone: () => void }) {
  const { t, tx } = useI18n();
  const qc = useQueryClient();
  const [ref, setRef] = useState<Ref>({ surahNumber: null, ayahFrom: null, ayahTo: null });
  const [kind, setKind] = useState<"NEW" | "REVISION">("NEW");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const m = useMutation({
    mutationFn: () => api(`/workspace/students/${id}/progress`, { body: { ...ref, kind, note: note || undefined, date } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["ws", "student", id] }); onDone(); },
  });
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
      <div className="row gap-sm">
        {(["NEW", "REVISION"] as const).map((k) => (
          <button type="button" key={k} className={`pill ${kind === k ? "active" : ""}`} onClick={() => setKind(k)}>{tx("ws.kind", k)}</button>
        ))}
      </div>
      <SurahPicker value={ref} onChange={setRef} required />
      <Field label={t("common.date")}><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      <Field label={t("common.notes")}><input value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      <ErrorBox error={m.error} />
      <button className="btn btn-primary" disabled={!ref.surahNumber || !ref.ayahFrom || !ref.ayahTo || m.isPending}>{t("common.save")}</button>
    </form>
  );
}

function AssessmentForm({ id, onDone }: { id: string; onDone: () => void }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [type, setType] = useState("DAILY");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [scores, setScores] = useState<Record<string, string>>({});
  const [comment, setComment] = useState("");
  const m = useMutation({
    mutationFn: () =>
      api(`/workspace/students/${id}/assessments`, {
        body: { type, date, comment: comment || undefined, ...Object.fromEntries(SCORE_KEYS.map((k) => [k, scores[k] ? Number(scores[k]) : null])) },
      }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["ws", "student", id] }); onDone(); },
  });
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
      <div className="grid-2">
        <Field label={t("opps.type")}>
          <Select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="DAILY">{t("assessType.DAILY")}</option>
            <option value="WEEKLY">{t("assessType.WEEKLY")}</option>
            <option value="MONTHLY">{t("assessType.MONTHLY")}</option>
          </Select>
        </Field>
        <Field label={t("common.date")}><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      </div>
      <p className="muted small">{t("ws.score")}</p>
      <div className="grid-3">
        {SCORE_KEYS.map((k) => (
          <Field key={k} label={t(SCORE_LABEL[k])}>
            <input type="number" min={0} max={10} value={scores[k] ?? ""} onChange={(e) => setScores({ ...scores, [k]: e.target.value })} />
          </Field>
        ))}
      </div>
      <Field label={t("common.notes")}><textarea rows={2} value={comment} onChange={(e) => setComment(e.target.value)} /></Field>
      <ErrorBox error={m.error} />
      <button className="btn btn-primary" disabled={m.isPending}>{t("common.save")}</button>
    </form>
  );
}

function EditStudent({ s, onDone }: { s: Enrollment; onDone: () => void }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const groups = useGroups();
  const [f, setF] = useState({
    studentName: s.studentName, guardianName: s.guardianName ?? "", guardianContact: s.guardianContact ?? "", groupId: s.groupId ?? "",
    memorizationTarget: s.memorizationTarget ?? "", privateNotes: s.privateNotes ?? "",
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const m = useMutation({
    mutationFn: () => api(`/workspace/students/${s.id}`, { method: "PATCH", body: Object.fromEntries(Object.entries(f).map(([k, v]) => [k, k === "studentName" ? v : v || null])) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["ws"] }); onDone(); },
  });
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
      <Field label={t("ws.studentName")}><input required value={f.studentName} onChange={set("studentName")} /></Field>
      <div className="grid-2">
        <Field label={t("ws.guardian")}><input value={f.guardianName} onChange={set("guardianName")} /></Field>
        <Field label={t("ws.guardianContact")}><input value={f.guardianContact} onChange={set("guardianContact")} /></Field>
      </div>
      <Field label={t("ws.groups")}>
        <Select value={f.groupId} onChange={set("groupId")}>
          <option value="">{t("ws.noGroup")}</option>
          {groups.data?.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </Select>
      </Field>
      <Field label={t("ws.target")}><input value={f.memorizationTarget} onChange={set("memorizationTarget")} /></Field>
      <Field label={t("ws.privateNotes")}><textarea rows={3} value={f.privateNotes} onChange={set("privateNotes")} /></Field>
      <ErrorBox error={m.error} />
      <button className="btn btn-primary" disabled={m.isPending}>{t("common.save")}</button>
    </form>
  );
}

/** Parent / guardian following this student from their Kids section. */
function GuardianCard({ s }: { s: Enrollment }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [username, setUsername] = useState("");
  const invite = useMutation({
    mutationFn: () => api(`/workspace/students/${s.id}/guardian`, { body: { username } }),
    onSuccess: () => { setUsername(""); qc.invalidateQueries({ queryKey: ["ws"] }); },
  });
  const remove = useMutation({
    mutationFn: () => api(`/workspace/students/${s.id}/guardian`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ws"] }),
  });
  const status = s.guardianStatus ?? "NONE";
  return (
    <section className="card stack-sm">
      <h3>👨‍👩‍👧 {t("kids.guardianTitle")}</h3>
      {status === "LINKED" && s.guardianUser ? (
        <div className="row between wrap gap-sm">
          <span className="row gap-sm"><Avatar user={s.guardianUser} size={36} /> <span><strong>{s.guardianUser.displayName}</strong> <span className="muted small"><bdi dir="ltr">@{s.guardianUser.username}</bdi> · {t("kids.linked")}</span></span></span>
          <button className="btn-link small danger" onClick={() => void askConfirm({ message: t("kids.confirmRemoveGuardian"), danger: true }).then((ok) => ok && remove.mutate())}>{t("common.delete")}</button>
        </div>
      ) : status === "INVITED" && s.guardianUser ? (
        <div className="row between wrap gap-sm">
          <span className="small">⏳ {t("kids.guardianPending", { user: `@${s.guardianUser.username}` })}</span>
          <button className="btn-link small danger" onClick={() => remove.mutate()}>{t("common.cancel")}</button>
        </div>
      ) : (
        <form className="row wrap gap-sm" onSubmit={(e) => { e.preventDefault(); invite.mutate(); }}>
          <p className="small muted" style={{ flexBasis: "100%" }}>{status === "DECLINED" ? t("kids.guardianDeclined") : t("kids.guardianHelp")}</p>
          <input className="grow" dir="ltr" required placeholder={t("kids.parentUsername")} value={username} onChange={(e) => setUsername(e.target.value)} />
          <button className="btn btn-ghost btn-sm" disabled={invite.isPending}>{t("kids.inviteParent")}</button>
        </form>
      )}
      <ErrorBox error={invite.error || remove.error} />
    </section>
  );
}

type Detail = Enrollment & {
  assessments: Assessment[];
  progress: Progress[];
  certificates: Certificate[];
  attendance: Array<{ id: string; status: string; lesson: { id: string; title: string; startsAt: string } }>;
  studentOfMonth: Array<{ id: string; month: string }>;
};

export function StudentDetailPage() {
  const { id } = useParams();
  const { t, tx, fmtDate, back, fwd } = useI18n();
  const nav = useNavigate();
  const qc = useQueryClient();
  const [modal, setModal] = useState<null | "progress" | "assessment" | "edit" | "cert">(null);
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const q = useQuery({ queryKey: ["ws", "student", id], queryFn: () => api<{ student: Detail }>(`/workspace/students/${id}`) });
  const del = useMutation({
    mutationFn: (path: string) => api(`/workspace/students/${id}/${path}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ws", "student", id] }),
  });
  const remove = useMutation({
    mutationFn: () => api(`/workspace/students/${id}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["ws"] }); nav("/workspace/students"); },
  });
  if (q.isLoading) return <Spinner />;
  if (q.isError) return <ErrorBox error={q.error} />;
  const s = q.data!.student;
  const close = () => setModal(null);
  return (
    <div className="stack">
      <Link to="/workspace/students" className="btn-link small">{back} {t("ws.students")}</Link>
      <div className="card row gap wrap entity-head">
        <Avatar user={s.student ?? { displayName: s.studentName, avatarUrl: null, accountType: "PERSONAL" }} size={64} />
        <div className="grow">
          <h2>{s.studentName} {s.studentOfMonth.length > 0 && <span title={t("ws.studentOfMonth")}>🌟</span>}</h2>
          <div className="muted small">
            {s.student ? <Link to={`/u/${s.student.username}`}><bdi dir="ltr">@{s.student.username}</bdi></Link> : t("ws.offlineStudent")}
            {s.group && ` · ${s.group.name}`} · <span className={`tag status-${s.status.toLowerCase()}`}>{tx("ws.status", s.status)}</span>
          </div>
          {s.memorizationTarget && <div className="mt-sm"><strong>{t("ws.target")}:</strong> {s.memorizationTarget}</div>}
          {(s.guardianName || s.guardianContact) && <div className="small"><strong>{t("ws.guardian")}:</strong> {[s.guardianName, s.guardianContact].filter(Boolean).join(" · ")}</div>}
          {s.privateNotes && <div className="small muted pre">🔒 {s.privateNotes}</div>}
        </div>
        <div className="stack-sm entity-actions">
          <button className="btn btn-ghost btn-sm" onClick={() => setModal("edit")}>{t("common.edit")}</button>
          <button className="btn btn-ghost btn-sm" onClick={() => setModal("cert")}>🏅 {t("ws.issueCertificate")}</button>
          <button className="btn-link small danger" onClick={() => void askConfirm({ message: t("common.confirmDelete"), danger: true }).then((ok) => ok && remove.mutate())}>{t("ws.remove")}</button>
        </div>
      </div>

      {s.status !== "REMOVED" && <GuardianCard s={s} />}

      <section className="card">
        <div className="row between wrap gap-sm">
          <h3>{t("ws.monthlyReport")}</h3>
          <div className="row gap-sm wrap report-pick">
            <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
            <Link className="btn btn-primary nowrap" to={`/report/workspace/${s.id}/${month}`}>{t("ws.monthlyReport")} {fwd}</Link>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="row between gap-sm"><h3>{t("ws.progress")}</h3><button className="btn btn-ghost btn-sm nowrap" onClick={() => setModal("progress")}>+ {t("ws.addProgress")}</button></div>
        <ProgressList items={s.progress} onDelete={(pid) => del.mutate(`progress/${pid}`)} />
      </section>

      <section className="card">
        <div className="row between"><h3>{t("ws.assessments")}</h3><button className="btn btn-ghost" onClick={() => setModal("assessment")}>+ {t("ws.addAssessment")}</button></div>
        <AssessmentTable items={s.assessments} onDelete={(aid) => del.mutate(`assessments/${aid}`)} />
      </section>

      <section className="card">
        <h3>{t("ws.attendance")}</h3>
        {s.attendance.length ? (
          <div className="stack-sm mt">
            {s.attendance.map((a) => (
              <div key={a.id} className="list-row row between">
                <span>{a.lesson.title} <span className="muted small">· {fmtDate(a.lesson.startsAt, { dateStyle: "medium", timeStyle: "short" })}</span></span>
                <span className={`tag att-${a.status.toLowerCase()}`}>{tx("ws.att", a.status)}</span>
              </div>
            ))}
          </div>
        ) : <p className="muted">{t("common.empty")}</p>}
      </section>

      {!!s.certificates.length && (
        <section className="card">
          <h3>{t("ws.certificates")}</h3>
          <div className="stack-sm mt">
            {s.certificates.map((c) => (
              <Link key={c.id} to={`/certificates/${c.refNumber}`} className="list-row">🏅 {c.title} <span className="muted small">· {c.refNumber}{c.revoked && ` · ${t("ws.revoked")}`}</span></Link>
            ))}
          </div>
        </section>
      )}

      <Modal open={modal === "progress"} onClose={close} title={t("ws.addProgress")}><ProgressForm id={s.id} onDone={close} /></Modal>
      <Modal open={modal === "assessment"} onClose={close} title={t("ws.addAssessment")}><AssessmentForm id={s.id} onDone={close} /></Modal>
      <Modal open={modal === "edit"} onClose={close} title={t("common.edit")}><EditStudent s={s} onDone={close} /></Modal>
      <Modal open={modal === "cert"} onClose={close} title={t("ws.issueCertificate")}><CertificateForm enrollmentId={s.id} onDone={close} /></Modal>
    </div>
  );
}

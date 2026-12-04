import { askConfirm } from "../../components/ConfirmDialog";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { useI18n } from "../../lib/i18n";
import type { Enrollment, Lesson } from "../../lib/types";
import { Empty, ErrorBox, Field, Modal, Spinner, Tabs, useToast } from "../../components/ui";
import { useGroups } from "./Students";
import { Select } from "../../components/Select";

function LessonForm({ onDone }: { onDone: () => void }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const groups = useGroups();
  const students = useQuery({ queryKey: ["ws", "students", "ACTIVE"], queryFn: () => api<{ students: Enrollment[] }>("/workspace/students?status=ACTIVE") });
  const [assign, setAssign] = useState<"all" | "group" | "student">("group");
  const [f, setF] = useState({ title: "", description: "", startsAt: "", durationMin: "60", weekly: false, occurrences: "4", location: "", onlineUrl: "", groupId: "", enrollmentId: "" });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF({ ...f, [k]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value });
  const m = useMutation({
    mutationFn: () =>
      api("/workspace/lessons", {
        body: {
          title: f.title,
          description: f.description || undefined,
          startsAt: new Date(f.startsAt).toISOString(),
          durationMin: Number(f.durationMin),
          recurrence: f.weekly ? "WEEKLY" : "NONE",
          occurrences: f.weekly ? Number(f.occurrences) : 1,
          location: f.location || undefined,
          onlineUrl: f.onlineUrl || undefined,
          groupId: assign === "group" ? f.groupId || undefined : undefined,
          enrollmentId: assign === "student" ? f.enrollmentId || undefined : undefined,
        },
      }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["ws"] }); onDone(); },
  });
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
      <Field label={t("ws.lessonTitle")}><input required maxLength={160} value={f.title} onChange={set("title")} /></Field>
      <div className="grid-2">
        <Field label={t("ws.startsAt")}><input required type="datetime-local" value={f.startsAt} onChange={set("startsAt")} /></Field>
        <Field label={t("ws.duration")}><input type="number" min={5} max={600} value={f.durationMin} onChange={set("durationMin")} /></Field>
      </div>
      <label className="row gap-sm"><input type="checkbox" checked={f.weekly} onChange={set("weekly")} /> {t("ws.weekly")}</label>
      {f.weekly && <Field label={t("ws.occurrences")}><input type="number" min={1} max={52} value={f.occurrences} onChange={set("occurrences")} /></Field>}
      <Field label={t("ws.assignTo")}>
        <Tabs value={assign} onChange={setAssign} items={[{ value: "group", label: t("ws.assignGroup") }, { value: "student", label: t("ws.assignStudent") }, { value: "all", label: t("ws.everyone") }]} />
      </Field>
      {assign === "group" && (
        <Select required value={f.groupId} onChange={set("groupId")}>
          <option value="">—</option>
          {groups.data?.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </Select>
      )}
      {assign === "student" && (
        <Select required value={f.enrollmentId} onChange={set("enrollmentId")}>
          <option value="">—</option>
          {students.data?.students.map((s) => <option key={s.id} value={s.id}>{s.studentName}</option>)}
        </Select>
      )}
      <div className="grid-2">
        <Field label={t("ws.location")}><input value={f.location} onChange={set("location")} /></Field>
        <Field label={t("ws.onlineUrl")}><input dir="ltr" value={f.onlineUrl} onChange={set("onlineUrl")} /></Field>
      </div>
      <Field label={t("opps.description")}><textarea rows={2} value={f.description} onChange={set("description")} /></Field>
      <ErrorBox error={m.error} />
      <button className="btn btn-primary" disabled={m.isPending}>{t("ws.newLesson")}</button>
    </form>
  );
}

function AttendanceForm({ lesson, onDone }: { lesson: Lesson; onDone: () => void }) {
  const { t, tx } = useI18n();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["ws", "lesson", lesson.id],
    queryFn: () => api<{ lesson: Lesson & { attendance: Array<{ enrollmentId: string; status: string }> }; students: Array<{ id: string; studentName: string }> }>(`/workspace/lessons/${lesson.id}`),
  });
  const [marks, setMarks] = useState<Record<string, string>>({});
  const m = useMutation({
    mutationFn: () => api(`/workspace/lessons/${lesson.id}/attendance`, { method: "PUT", body: { records: Object.entries(marks).map(([enrollmentId, status]) => ({ enrollmentId, status })) } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["ws"] }); onDone(); },
  });
  if (q.isLoading) return <Spinner />;
  const existing = Object.fromEntries(q.data!.lesson.attendance.map((a) => [a.enrollmentId, a.status]));
  const value = (id: string) => marks[id] ?? existing[id] ?? "";
  if (!q.data!.students.length) return <Empty>{t("ws.noStudents")}</Empty>;
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
      <button type="button" className="btn-link small" onClick={() => setMarks(Object.fromEntries(q.data!.students.map((s) => [s.id, "PRESENT"])))}>✓ {t("ws.att.PRESENT")} — {t("common.all")}</button>
      {q.data!.students.map((s) => (
        <div key={s.id} className="row between wrap gap-sm list-row">
          <strong>{s.studentName}</strong>
          <div className="row gap-sm">
            {(["PRESENT", "ABSENT", "LATE", "EXCUSED"] as const).map((st) => (
              <button type="button" key={st} className={`pill att-${st.toLowerCase()} ${value(s.id) === st ? "active" : ""}`} onClick={() => setMarks({ ...marks, [s.id]: st })}>
                {tx("ws.att", st)}
              </button>
            ))}
          </div>
        </div>
      ))}
      <ErrorBox error={m.error} />
      <button className="btn btn-primary" disabled={!Object.keys(marks).length || m.isPending}>{t("ws.saveAttendance")}</button>
    </form>
  );
}

export function LessonsPage() {
  const { t, tx, fmtDate } = useI18n();
  const qc = useQueryClient();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [attLesson, setAttLesson] = useState<Lesson | null>(null);
  const [view, setView] = useState<"upcoming" | "past">("upcoming");
  const now = new Date();
  const from = view === "upcoming" ? new Date(now.getTime() - 3 * 3600_000) : new Date(now.getTime() - 90 * 86400_000);
  const to = view === "upcoming" ? undefined : now;
  const q = useQuery({
    queryKey: ["ws", "lessons", view],
    queryFn: () => api<{ lessons: Lesson[] }>(`/workspace/lessons?from=${from.toISOString()}${to ? `&to=${to.toISOString()}` : ""}`),
  });
  const update = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => api(`/workspace/lessons/${id}`, { method: "PATCH", body: { status } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ws"] }),
  });
  const remind = useMutation({
    mutationFn: (id: string) => api<{ sent: number }>(`/workspace/lessons/${id}/remind`, { body: {} }),
    onSuccess: (r) => toast.show(t("ws.reminded", { n: r.sent })),
  });
  const lessons = view === "past" ? [...(q.data?.lessons ?? [])].reverse() : q.data?.lessons ?? [];
  return (
    <div className="stack">
      <div className="row between wrap gap-sm">
        <Tabs value={view} onChange={setView} items={[{ value: "upcoming", label: t("ws.upcoming") }, { value: "past", label: t("explore.recent") }]} />
        <button className="btn btn-primary" onClick={() => setOpen(true)}>+ {t("ws.newLesson")}</button>
      </div>
      {q.isLoading ? <Spinner /> : !lessons.length ? <Empty>{t("ws.noLessons")}</Empty> : (
        <div className="stack-sm">
          {lessons.map((l) => (
            <div key={l.id} className={`card lesson status-${l.status.toLowerCase()}`}>
              <div className="row between wrap gap-sm">
                <div>
                  <strong>{l.title}</strong> <span className="tag">{tx("ws.lessonStatus", l.status)}</span>
                  {l.recurrence === "WEEKLY" && <span className="tag">↻</span>}
                  <div className="muted small">
                    {fmtDate(l.startsAt, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })} · {l.durationMin}′ ·{" "}
                    {l.group?.name ?? l.enrollment?.studentName ?? t("ws.everyone")}
                    {l.location && ` · 📍 ${l.location}`}
                  </div>
                  {l.onlineUrl && <a className="small" href={l.onlineUrl} target="_blank" rel="noreferrer noopener" dir="ltr">{l.onlineUrl}</a>}
                </div>
                <div className="row gap-sm wrap">
                  {l.status !== "CANCELLED" && <button className="btn btn-ghost" onClick={() => setAttLesson(l)}>{t("ws.takeAttendance")}</button>}
                  {l.status === "SCHEDULED" && new Date(l.startsAt) > now && (
                    <>
                      <button className="btn btn-ghost" onClick={() => remind.mutate(l.id)}>🔔 {t("ws.remind")}</button>
                      <button className="btn-link small danger" onClick={() => void askConfirm({ message: `${t("ws.cancelLesson")}?`, danger: true }).then((ok) => ok && update.mutate({ id: l.id, status: "CANCELLED" }))}>{t("ws.cancelLesson")}</button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title={t("ws.newLesson")}><LessonForm onDone={() => setOpen(false)} /></Modal>
      <Modal open={!!attLesson} onClose={() => setAttLesson(null)} title={`${t("ws.takeAttendance")} — ${attLesson?.title ?? ""}`}>
        {attLesson && <AttendanceForm lesson={attLesson} onDone={() => setAttLesson(null)} />}
      </Modal>
      {toast.node}
    </div>
  );
}

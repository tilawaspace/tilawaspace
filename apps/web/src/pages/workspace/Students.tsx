import { askConfirm } from "../../components/ConfirmDialog";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, qs } from "../../lib/api";
import { useI18n } from "../../lib/i18n";
import type { Enrollment, Group } from "../../lib/types";
import { Avatar, Empty, ErrorBox, Field, Modal, Spinner, Tabs } from "../../components/ui";
import { Select } from "../../components/Select";

export function useGroups() {
  return useQuery({ queryKey: ["ws", "groups"], queryFn: () => api<{ groups: Group[] }>("/workspace/groups") });
}

function AddStudent({ onDone }: { onDone: () => void }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const groups = useGroups();
  const [mode, setMode] = useState<"member" | "offline">("member");
  const [f, setF] = useState({ username: "", studentName: "", guardianName: "", guardianContact: "", groupId: "", memorizationTarget: "", privateNotes: "", guardianUsername: "" });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const m = useMutation({
    mutationFn: () => {
      const clean = Object.fromEntries(Object.entries(f).filter(([, v]) => v));
      if (mode === "member") { delete clean.studentName; delete clean.guardianUsername; }
      else delete clean.username;
      return api("/workspace/students", { body: clean });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ws"] });
      onDone();
    },
  });
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
      <Tabs value={mode} onChange={setMode} items={[{ value: "member", label: t("ws.inviteMember") }, { value: "offline", label: t("ws.offlineStudent") }]} />
      {mode === "member" ? (
        <Field label={t("ws.memberUsername")}><input required dir="ltr" value={f.username} onChange={set("username")} placeholder="username" /></Field>
      ) : (
        <>
          <Field label={t("ws.studentName")}><input required value={f.studentName} onChange={set("studentName")} /></Field>
          <Field label={`${t("kids.parentUsername")} (${t("common.optional")})`} hint={t("kids.parentUsernameHint")}>
            <input dir="ltr" value={f.guardianUsername} onChange={set("guardianUsername")} placeholder="username" />
          </Field>
        </>
      )}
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
      <Field label={t("ws.privateNotes")}><textarea rows={2} value={f.privateNotes} onChange={set("privateNotes")} /></Field>
      <ErrorBox error={m.error} />
      <button className="btn btn-primary" disabled={m.isPending}>{t("common.add")}</button>
    </form>
  );
}

function GroupsPanel({ active, onSelect }: { active: string; onSelect: (id: string) => void }) {
  const { t, fmtNum } = useI18n();
  const qc = useQueryClient();
  const groups = useGroups();
  const [name, setName] = useState("");
  const add = useMutation({
    mutationFn: () => api("/workspace/groups", { body: { name } }),
    onSuccess: () => { setName(""); qc.invalidateQueries({ queryKey: ["ws", "groups"] }); },
  });
  const del = useMutation({
    mutationFn: (id: string) => api(`/workspace/groups/${id}`, { method: "DELETE" }),
    onSuccess: () => { onSelect(""); qc.invalidateQueries({ queryKey: ["ws"] }); },
  });
  return (
    <div className="card">
      <h3>{t("ws.groups")}</h3>
      <div className="stack-sm mt">
        <button className={`pill ${!active ? "active" : ""}`} onClick={() => onSelect("")}>{t("common.all")}</button>
        {groups.data?.groups.map((g) => (
          <div key={g.id} className="row between">
            <button className={`pill ${active === g.id ? "active" : ""}`} onClick={() => onSelect(g.id)}>
              {g.name} <span className="muted small">({fmtNum(g._count?.enrollments ?? 0)})</span>
            </button>
            <button className="btn-link small danger" onClick={() => void askConfirm({ message: t("common.confirmDelete"), danger: true }).then((ok) => ok && del.mutate(g.id))}>✕</button>
          </div>
        ))}
      </div>
      <form className="row gap-sm mt" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
        <input required placeholder={t("ws.newGroup")} value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn btn-ghost" disabled={add.isPending}>+</button>
      </form>
    </div>
  );
}

export function StudentsPage() {
  const { t, tx } = useI18n();
  const [open, setOpen] = useState(false);
  const [groupId, setGroupId] = useState("");
  const [query, setQuery] = useState("");
  const q = useQuery({
    queryKey: ["ws", "students", groupId, query],
    queryFn: () => api<{ students: Enrollment[] }>(`/workspace/students${qs({ groupId, q: query })}`),
  });
  return (
    <div className="twocol">
      <div className="twocol-main stack">
        <div className="row between gap-sm">
          <input type="search" className="grow" placeholder={t("common.search")} value={query} onChange={(e) => setQuery(e.target.value)} />
          <button className="btn btn-primary" onClick={() => setOpen(true)}>+ {t("ws.addStudent")}</button>
        </div>
        {q.isLoading ? <Spinner /> : !q.data?.students.length ? <Empty>{t("ws.noStudents")}</Empty> : (
          <div className="card list">
            {q.data.students.map((s) => (
              <Link key={s.id} to={`/workspace/students/${s.id}`} className="list-row row gap">
                <Avatar user={s.student ?? { displayName: s.studentName, avatarUrl: null, accountType: "PERSONAL" }} size={40} />
                <span className="grow">
                  <strong>{s.studentName}</strong>
                  <span className="muted small d-block">
                    {s.student ? `@${s.student.username}` : t("ws.offlineStudent")}
                    {s.group && ` · ${s.group.name}`}
                    {s.memorizationTarget && ` · ${s.memorizationTarget}`}
                    {s.guardianStatus === "LINKED" && ` · 👨‍👩‍👧 ${s.guardianUser?.displayName ?? ""}`}
                  </span>
                </span>
                <span className={`tag status-${s.status.toLowerCase()}`}>{tx("ws.status", s.status)}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
      <aside className="twocol-aside"><GroupsPanel active={groupId} onSelect={setGroupId} /></aside>
      <Modal open={open} onClose={() => setOpen(false)} title={t("ws.addStudent")}>
        <AddStudent onDone={() => setOpen(false)} />
      </Modal>
    </div>
  );
}

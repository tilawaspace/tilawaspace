import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { useI18n, useTimeAgo } from "../../lib/i18n";
import { useAuth } from "../../lib/auth";
import type { Page, UserSummary } from "../../lib/types";
import { Badges, Empty, ErrorBox, PageHeader, Spinner, Tabs, UserLink } from "../../components/ui";

interface ReportRow {
  id: string;
  targetType: string;
  targetId: string;
  reason: string;
  details: string | null;
  createdAt: string;
  reporter: UserSummary;
  target: { content?: string; title?: string; comment?: string; username?: string; displayName?: string; author?: UserSummary; postId?: string } | null;
}

function Stats() {
  const { fmtNum } = useI18n();
  const q = useQuery({ queryKey: ["admin", "stats"], queryFn: () => api<Record<string, number>>("/admin/stats") });
  if (!q.data) return <Spinner />;
  return (
    <div className="stat-grid">
      {Object.entries(q.data).map(([k, v]) => (
        <div key={k} className="card stat"><span className="stat-value">{fmtNum(v)}</span><span className="muted small">{k}</span></div>
      ))}
    </div>
  );
}

function Reports() {
  const { t, tx } = useI18n();
  const timeAgo = useTimeAgo();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin", "reports"], queryFn: () => api<Page<ReportRow>>("/admin/reports?limit=50") });
  const resolve = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "HIDE" | "DISMISS" }) => api(`/admin/reports/${id}/resolve`, { body: { action } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin"] }),
  });
  if (q.isLoading) return <Spinner />;
  if (!q.data?.data.length) return <Empty>{t("admin.noReports")}</Empty>;
  const link = (r: ReportRow) =>
    r.targetType === "POST" ? `/p/${r.targetId}` : r.targetType === "COMMENT" && r.target?.postId ? `/p/${r.target.postId}` : r.targetType === "USER" && r.target?.username ? `/u/${r.target.username}` : r.targetType === "OPPORTUNITY" ? `/opportunities/${r.targetId}` : null;
  return (
    <div className="stack">
      {q.data.data.map((r) => {
        const href = link(r);
        return (
          <div key={r.id} className="card">
            <div className="row between wrap gap-sm">
              <span><span className="tag">{r.targetType}</span> <strong>{tx("report", r.reason)}</strong> <span className="muted small">· {timeAgo(r.createdAt)}</span></span>
              <span className="small muted">{t("common.report")}: @{r.reporter.username}</span>
            </div>
            {r.details && <p className="small">{r.details}</p>}
            <blockquote className="quote">
              {r.target?.author && <div className="small muted">@{r.target.author.username}</div>}
              {r.target?.content ?? r.target?.title ?? r.target?.comment ?? r.target?.displayName ?? "—"}
            </blockquote>
            <div className="row gap-sm">
              {href && <Link className="btn btn-ghost" to={href}>↗</Link>}
              <button className="btn btn-danger" onClick={() => resolve.mutate({ id: r.id, action: "HIDE" })}>{r.targetType === "USER" ? t("admin.ban") : t("admin.hide")}</button>
              <button className="btn btn-ghost" onClick={() => resolve.mutate({ id: r.id, action: "DISMISS" })}>{t("admin.dismiss")}</button>
            </div>
          </div>
        );
      })}
      <ErrorBox error={resolve.error} />
    </div>
  );
}

interface ContactMsg { id: string; name: string; email: string; subject: string; message: string; handled: boolean; createdAt: string }

function Messages() {
  const { t, tx } = useI18n();
  const timeAgo = useTimeAgo();
  const qc = useQueryClient();
  const [handled, setHandled] = useState(false);
  const q = useQuery({ queryKey: ["admin", "messages", handled], queryFn: () => api<Page<ContactMsg>>(`/admin/messages?limit=50&handled=${handled}`) });
  const mark = useMutation({
    mutationFn: ({ id, value }: { id: string; value: boolean }) => api(`/admin/messages/${id}`, { method: "PATCH", body: { handled: value } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "messages"] }),
  });
  return (
    <div className="stack">
      <label className="row gap-sm small"><input type="checkbox" checked={handled} onChange={(e) => setHandled(e.target.checked)} /> {t("admin.markHandled")}</label>
      {q.isLoading ? <Spinner /> : !q.data?.data.length ? <Empty>{t("admin.noMessages")}</Empty> : q.data.data.map((m) => (
        <div key={m.id} className="card">
          <div className="row between wrap gap-sm">
            <span><span className="tag">{tx("contact.subj", m.subject)}</span> <strong>{m.name}</strong> <a href={`mailto:${m.email}`} dir="ltr" className="small">{m.email}</a></span>
            <span className="muted small">{timeAgo(m.createdAt)}</span>
          </div>
          <p className="pre" dir="auto">{m.message}</p>
          <button className="btn btn-ghost btn-sm" onClick={() => mark.mutate({ id: m.id, value: !m.handled })}>{m.handled ? t("admin.reopen") : `✓ ${t("admin.markHandled")}`}</button>
        </div>
      ))}
    </div>
  );
}

type AdminUser = UserSummary & { email: string; role: string; isBanned: boolean; teacherProfile: { isVerified: boolean } | null };

function Users() {
  const { t } = useI18n();
  const { user: me } = useAuth();
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const list = useQuery({ queryKey: ["admin", "users", q], queryFn: () => api<Page<AdminUser>>(`/admin/users?limit=50${q ? `&q=${encodeURIComponent(q)}` : ""}`) });
  const patch = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) => api(`/admin/users/${id}`, { method: "PATCH", body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "users"] }),
  });
  return (
    <div className="stack">
      <input placeholder={t("common.search")} value={q} onChange={(e) => setQ(e.target.value)} />
      {list.isLoading ? <Spinner /> : (
        <div className="card list">
          {list.data?.data.map((u) => (
            <div key={u.id} className="list-row row between wrap gap-sm">
              <span>
                <UserLink user={u} avatar={32} sub={<span dir="ltr">{u.email}</span>} />
                <span className="small muted"> {u.role !== "USER" && <span className="tag">{u.role}</span>} {u.isBanned && <span className="tag status-removed">banned</span>}</span>
              </span>
              <span className="row gap-sm wrap">
                <Badges user={u} />
                <button className="btn btn-ghost" onClick={() => patch.mutate({ id: u.id, body: { isVerified: !u.isVerified } })}>{u.isVerified ? t("admin.unverify") : t("admin.verify")}</button>
                {(u.isTeacher || u.accountType === "INSTITUTION") && (
                  <button className="btn btn-ghost" onClick={() => patch.mutate({ id: u.id, body: { teacherVerified: !u.teacherProfile?.isVerified } })}>
                    {u.teacherProfile?.isVerified ? "✓ " : ""}{t("admin.verifyTeacher")}
                  </button>
                )}
                {u.id !== me?.id && (
                  <button className={`btn ${u.isBanned ? "btn-ghost" : "btn-danger"}`} onClick={() => patch.mutate({ id: u.id, body: { isBanned: !u.isBanned } })}>
                    {u.isBanned ? t("admin.unban") : t("admin.ban")}
                  </button>
                )}
              </span>
            </div>
          ))}
        </div>
      )}
      <ErrorBox error={patch.error} />
    </div>
  );
}

export function AdminPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const [tab, setTab] = useState<"stats" | "reports" | "users" | "messages">("reports");
  if (!user || user.role === "USER") return <Empty>403</Empty>;
  return (
    <div>
      <PageHeader title={t("admin.title")} />
      <Tabs value={tab} onChange={setTab} items={[{ value: "reports", label: t("admin.reports") }, { value: "messages", label: t("admin.messages") }, { value: "users", label: t("admin.users") }, { value: "stats", label: t("admin.stats") }]} />
      {tab === "stats" && <Stats />}
      {tab === "reports" && <Reports />}
      {tab === "users" && <Users />}
      {tab === "messages" && <Messages />}
    </div>
  );
}

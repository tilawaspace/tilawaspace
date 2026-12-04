import { askConfirm } from "../../components/ConfirmDialog";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChartLineUp, Flag, SealCheck, Users as UsersIcon, Article, EnvelopeSimple, ClockCounterClockwise, LinkSimple,
  Eye, UserPlus, Pulse, Prohibit, ArrowCounterClockwise, Trash, EyeSlash, BellRinging, HardDrives,
} from "@phosphor-icons/react";
import { api, mediaUrl, qs } from "../../lib/api";
import { useI18n, useTimeAgo } from "../../lib/i18n";
import { useAuth } from "../../lib/auth";
import { useCountryName } from "../../lib/geo";
import type { Page, UserSummary } from "../../lib/types";
import type { SiteLinks } from "../../lib/site";
import { Avatar, Badges, Empty, ErrorBox, Field, InfiniteList, Modal, PageHeader, Spinner, UserLink, useToast } from "../../components/ui";
import { BarList, ColumnChart } from "./Charts";
import { PushConsole } from "./PushConsole";
import { SystemPanel } from "./SystemPanel";
import { AudioPlayer } from "../../components/AudioPlayer";
import { Select } from "../../components/Select";

// ───────────── Overview ─────────────

interface Stats {
  visitors: { today: number; last7: number; last30: number; pageViewsToday: number; pageViews30: number };
  users: {
    total: number; personal: number; institutions: number; teachers: number; verifiedTeachers: number; verified: number; banned: number;
    unverifiedEmail: number; admins: number; moderators: number; newToday: number; new7: number; new30: number; active7: number; active30: number;
    byCountry: Array<{ country: string; count: number }>; byGender: Array<{ gender: string; count: number }>;
  };
  content: { posts: number; hiddenPosts: number; comments: number; evaluations: number; reviews: number; opportunities: number; postsByType: Record<string, number> };
  teaching: { students: number; lessons: number; certificates: number };
  queues: { openReports: number; pendingVerifications: number; unreadMessages: number };
  series: Array<{ day: string; visitors: number; pageViews: number; signups: number; posts: number }>;
}

const useStats = () => useQuery({ queryKey: ["admin", "stats"], queryFn: () => api<Stats>("/admin/stats"), refetchInterval: 60_000 });

function Kpi({ icon, label, value, sub, to }: { icon: ReactNode; label: string; value: string; sub?: string; to?: () => void }) {
  return (
    <button type="button" className={`card kpi ${to ? "clickable" : ""}`} onClick={to} disabled={!to}>
      <span className="kpi-ico">{icon}</span>
      <span className="kpi-value">{value}</span>
      <span className="kpi-label">{label}</span>
      {sub && <span className="kpi-sub muted small">{sub}</span>}
    </button>
  );
}

function Overview({ go }: { go: (tab: Tab, extra?: Record<string, string>) => void }) {
  const { t, tx, fmtNum } = useI18n();
  const countryName = useCountryName();
  const q = useStats();
  if (q.isLoading) return <Spinner />;
  if (q.isError) return <ErrorBox error={q.error} />;
  const s = q.data!;
  const n = fmtNum;
  return (
    <div className="stack">
      {(s.queues.openReports > 0 || s.queues.pendingVerifications > 0 || s.queues.unreadMessages > 0) && (
        <div className="queue-strip">
          {s.queues.openReports > 0 && <button className="queue-chip danger-chip" onClick={() => go("reports")}><Flag size={16} weight="fill" /> {t("adm.openReports", { n: s.queues.openReports })}</button>}
          {s.queues.pendingVerifications > 0 && <button className="queue-chip" onClick={() => go("verifications")}><SealCheck size={16} weight="fill" /> {t("adm.pendingVerifications", { n: s.queues.pendingVerifications })}</button>}
          {s.queues.unreadMessages > 0 && <button className="queue-chip" onClick={() => go("messages")}><EnvelopeSimple size={16} weight="fill" /> {t("adm.unreadMessages", { n: s.queues.unreadMessages })}</button>}
        </div>
      )}
      <h3 className="section-title">{t("adm.traffic")}</h3>
      <div className="kpi-grid">
        <Kpi icon={<Eye size={20} />} label={t("adm.visitorsToday")} value={n(s.visitors.today)} sub={`${n(s.visitors.pageViewsToday)} ${t("adm.pageViews")}`} />
        <Kpi icon={<Eye size={20} />} label={t("adm.visitors7")} value={n(s.visitors.last7)} />
        <Kpi icon={<Eye size={20} />} label={t("adm.visitors30")} value={n(s.visitors.last30)} sub={`${n(s.visitors.pageViews30)} ${t("adm.pageViews")}`} />
        <Kpi icon={<Pulse size={20} />} label={t("adm.active7")} value={n(s.users.active7)} sub={`${n(s.users.active30)} · ${t("adm.days30")}`} />
      </div>
      <div className="grid-2">
        <ColumnChart title={t("adm.chartVisitors")} total={`${n(s.visitors.last30)} · ${t("adm.days30")}`} data={s.series.map((d) => ({ label: d.day, value: d.visitors }))} />
        <ColumnChart title={t("adm.chartSignups")} total={`${n(s.users.new30)} · ${t("adm.days30")}`} data={s.series.map((d) => ({ label: d.day, value: d.signups }))} />
      </div>

      <h3 className="section-title">{t("adm.usersTitle")}</h3>
      <div className="kpi-grid">
        <Kpi icon={<UsersIcon size={20} />} label={t("adm.totalUsers")} value={n(s.users.total)} sub={`+${n(s.users.newToday)} ${t("adm.today")} · +${n(s.users.new7)} ${t("adm.days7")}`} to={() => go("users")} />
        <Kpi icon={<UserPlus size={20} />} label={t("adm.cat.TEACHER")} value={n(s.users.teachers)} sub={`${n(s.users.verifiedTeachers)} ${t("common.verified")}`} to={() => go("users", { category: "TEACHER" })} />
        <Kpi icon={<SealCheck size={20} />} label={t("adm.cat.VERIFIED")} value={n(s.users.verified)} to={() => go("users", { category: "VERIFIED" })} />
        <Kpi icon={<Prohibit size={20} />} label={t("adm.cat.BANNED")} value={n(s.users.banned)} to={() => go("users", { category: "BANNED" })} />
      </div>
      <div className="grid-3-auto">
        <BarList
          title={t("adm.byCategory")}
          items={[
            { label: t("adm.cat.PERSONAL"), value: s.users.personal - s.users.teachers >= 0 ? s.users.personal - s.users.teachers : s.users.personal },
            { label: t("adm.cat.TEACHER"), value: s.users.teachers },
            { label: t("adm.cat.INSTITUTION"), value: s.users.institutions },
          ]}
        />
        <BarList title={t("adm.byCountry")} items={s.users.byCountry.map((c) => ({ label: countryName(c.country), value: c.count }))} />
        <BarList
          title={t("adm.byStatus")}
          items={[
            { label: t("adm.cat.VERIFIED"), value: s.users.verified },
            { label: t("adm.cat.UNVERIFIED_EMAIL"), value: s.users.unverifiedEmail },
            { label: t("adm.cat.BANNED"), value: s.users.banned },
            { label: t("adm.cat.STAFF"), value: s.users.admins + s.users.moderators },
          ]}
        />
      </div>
      <BarList title={t("adm.byGender")} items={s.users.byGender.map((g) => ({ label: g.gender === "MALE" ? t("auth.male") : g.gender === "FEMALE" ? t("auth.female") : t("adm.unspecified"), value: g.count }))} />

      <h3 className="section-title">{t("adm.contentTitle")}</h3>
      <div className="kpi-grid">
        <Kpi icon={<Article size={20} />} label={t("profile.posts")} value={n(s.content.posts)} sub={`${n(s.content.hiddenPosts)} ${t("adm.hidden")}`} to={() => go("content")} />
        <Kpi icon={<Article size={20} />} label={t("post.evaluations")} value={n(s.content.evaluations)} />
        <Kpi icon={<Article size={20} />} label={t("post.comments")} value={n(s.content.comments)} />
        <Kpi icon={<Article size={20} />} label={t("nav.opportunities")} value={n(s.content.opportunities)} />
      </div>
      <div className="grid-2">
        <BarList title={t("adm.postsByType")} items={Object.entries(s.content.postsByType).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ label: tx("postType", k), value: v }))} />
        <BarList
          title={t("adm.teaching")}
          items={[
            { label: t("ws.activeStudents"), value: s.teaching.students },
            { label: t("ws.lessons"), value: s.teaching.lessons },
            { label: t("ws.certificates"), value: s.teaching.certificates },
          ]}
        />
      </div>
      <p className="muted small">{t("adm.privacyNote")}</p>
    </div>
  );
}

// ───────────── Ban dialog ─────────────

const BAN_REASONS = ["SPAM", "HARASSMENT", "INAPPROPRIATE", "FAKE_ACCOUNT", "FRAUD", "MISINFORMATION", "CHILD_SAFETY"] as const;

function BanDialog({ user, onClose }: { user: { id: string; displayName: string; username: string } | null; onClose: () => void }) {
  const { t, tx } = useI18n();
  const qc = useQueryClient();
  const [preset, setPreset] = useState<string>("SPAM");
  const [details, setDetails] = useState("");
  useEffect(() => { setPreset("SPAM"); setDetails(""); }, [user?.id]);
  const m = useMutation({
    mutationFn: () => api(`/admin/users/${user!.id}/ban`, { body: { reason: [tx("report", preset), details.trim()].filter(Boolean).join(" — ") } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin"] }); onClose(); },
  });
  return (
    <Modal open={!!user} onClose={onClose} title={`${t("admin.ban")} @${user?.username ?? ""}`}>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
        <p className="alert alert-error small">{t("adm.banWarning")}</p>
        <Field label={t("ban.reason")}>
          <div className="row wrap gap-sm">
            {BAN_REASONS.map((r) => (
              <button type="button" key={r} className={`pill ${preset === r ? "active" : ""}`} onClick={() => setPreset(r)}>{tx("report", r)}</button>
            ))}
          </div>
        </Field>
        <Field label={`${t("common.notes")} (${t("adm.shownToUser")})`}><textarea rows={3} maxLength={400} value={details} onChange={(e) => setDetails(e.target.value)} /></Field>
        <ErrorBox error={m.error} />
        <div className="row gap-sm">
          <button className="btn btn-danger" disabled={m.isPending}><Prohibit size={18} /> {t("admin.ban")}</button>
          <button type="button" className="btn btn-ghost" onClick={onClose}>{t("common.cancel")}</button>
        </div>
      </form>
    </Modal>
  );
}

// ───────────── Reports ─────────────

interface ReportRow {
  id: string; targetType: string; targetId: string; reason: string; details: string | null; createdAt: string; reporter: UserSummary;
  target: { id?: string; content?: string; title?: string; comment?: string; username?: string; displayName?: string; role?: string; author?: UserSummary; postId?: string; mediaUrl?: string | null; mediaKind?: string | null } | null;
}

function Reports() {
  const { t, tx } = useI18n();
  const timeAgo = useTimeAgo();
  const qc = useQueryClient();
  const [banUser, setBanUser] = useState<{ id: string; displayName: string; username: string } | null>(null);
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
        const author = r.targetType === "USER" ? (r.target as UserSummary | null) : r.target?.author;
        return (
          <div key={r.id} className="card report-card">
            <div className="row between wrap gap-sm">
              <span className="row gap-sm wrap"><span className="tag">{tx("adm.target", r.targetType)}</span> <strong>{tx("report", r.reason)}</strong> <span className="muted small">· {timeAgo(r.createdAt)}</span></span>
              <span className="small muted">{t("adm.reportedBy")} <bdi dir="ltr">@{r.reporter.username}</bdi></span>
            </div>
            {r.details && <p className="small" dir="auto">“{r.details}”</p>}
            {r.target ? (
              <blockquote className="quote" dir="auto">
                {author && <div className="small muted"><bdi dir="ltr">@{author.username}</bdi></div>}
                {r.target.content ?? r.target.title ?? r.target.comment ?? r.target.displayName ?? "—"}
                {r.target.mediaUrl && r.target.mediaKind === "IMAGE" && <img src={mediaUrl(r.target.mediaUrl)} alt="" className="report-media" />}
                {r.target.mediaUrl && r.target.mediaKind === "AUDIO" && <AudioPlayer src={mediaUrl(r.target.mediaUrl)} />}
                {r.target.mediaUrl && r.target.mediaKind === "VIDEO" && <video controls preload="none" src={mediaUrl(r.target.mediaUrl)} className="report-media" />}
              </blockquote>
            ) : <p className="muted small">{t("adm.targetGone")}</p>}
            <div className="row wrap gap-sm">
              {href && <Link className="btn btn-ghost btn-sm" to={href}>{t("adm.open")}</Link>}
              {r.targetType !== "USER" && r.target && <button className="btn btn-danger btn-sm" onClick={() => resolve.mutate({ id: r.id, action: "HIDE" })}><EyeSlash size={16} /> {t("admin.hide")}</button>}
              {author && author.id && (
                <button className="btn btn-danger btn-sm" onClick={() => setBanUser({ id: author.id, displayName: author.displayName, username: author.username })}><Prohibit size={16} /> {t("adm.banAuthor")}</button>
              )}
              <button className="btn btn-ghost btn-sm" onClick={() => resolve.mutate({ id: r.id, action: "DISMISS" })}>{t("admin.dismiss")}</button>
            </div>
          </div>
        );
      })}
      <ErrorBox error={resolve.error} />
      <BanDialog user={banUser} onClose={() => { setBanUser(null); }} />
    </div>
  );
}

// ───────────── Verification requests ─────────────

interface VReq {
  id: string; kind: string; details: string; links: string | null; documentUrl: string | null; status: string; reviewNote: string | null; createdAt: string;
  user: UserSummary & { city: string | null; bio: string | null; createdAt: string; isBanned: boolean; teacherProfile: { headline: string | null; qualifications: string | null; experienceYears: number | null } | null; institutionProfile: { address: string | null; website: string | null } | null; _count: { posts: number; followers: number } };
}

function Verifications() {
  const { t, tx, fmtDate } = useI18n();
  const qc = useQueryClient();
  const [status, setStatus] = useState<"PENDING" | "APPROVED" | "REJECTED">("PENDING");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const q = useQuery({ queryKey: ["admin", "verifications", status], queryFn: () => api<Page<VReq>>(`/admin/verifications?status=${status}&limit=50`) });
  const review = useMutation({
    mutationFn: ({ id, approve }: { id: string; approve: boolean }) => api(`/admin/verifications/${id}/review`, { body: { approve, note: notes[id] || undefined } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin"] }),
  });
  return (
    <div className="stack">
      <div className="row wrap gap-sm">
        {(["PENDING", "APPROVED", "REJECTED"] as const).map((s) => (
          <button key={s} className={`pill ${status === s ? "active" : ""}`} onClick={() => setStatus(s)}>{tx("vr.status", s)}</button>
        ))}
      </div>
      {q.isLoading ? <Spinner kind="row" /> : !q.data?.data.length ? <Empty>{t("adm.noVerifications")}</Empty> : q.data.data.map((r) => (
        <div key={r.id} className="card stack-sm">
          <div className="row between wrap gap-sm">
            <UserLink user={r.user} sub={`${tx("vr.kind", r.kind)} · ${fmtDate(r.createdAt)}`} />
            <span className="small muted">{t("adm.memberSince")} {fmtDate(r.user.createdAt)} · {r.user._count.posts} {t("profile.posts")} · {r.user._count.followers} {t("profile.followers")}</span>
          </div>
          <p className="pre" dir="auto">{r.details}</p>
          {r.user.teacherProfile && (r.user.teacherProfile.headline || r.user.teacherProfile.qualifications) && (
            <p className="small muted" dir="auto">{r.user.teacherProfile.headline} {r.user.teacherProfile.qualifications && `· ${r.user.teacherProfile.qualifications}`}</p>
          )}
          {r.user.institutionProfile?.website && <p className="small">🌐 <a href={r.user.institutionProfile.website} target="_blank" rel="noreferrer noopener">{r.user.institutionProfile.website}</a></p>}
          {r.links && <p className="small" dir="ltr">🔗 {r.links}</p>}
          {r.documentUrl && <a href={mediaUrl(r.documentUrl)} target="_blank" rel="noreferrer"><img className="vr-doc" src={mediaUrl(r.documentUrl)} alt={t("vr.document")} /></a>}
          {r.status === "PENDING" ? (
            <>
              <input placeholder={t("adm.reviewNote")} value={notes[r.id] ?? ""} onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })} />
              <div className="row wrap gap-sm">
                <button className="btn btn-primary btn-sm" disabled={review.isPending || r.user.isBanned} onClick={() => review.mutate({ id: r.id, approve: true })}><SealCheck size={16} weight="fill" /> {t("adm.approve")}</button>
                <button className="btn btn-danger btn-sm" disabled={review.isPending || !notes[r.id]?.trim()} title={t("adm.rejectNeedsNote")} onClick={() => review.mutate({ id: r.id, approve: false })}>{t("adm.reject")}</button>
              </div>
            </>
          ) : r.reviewNote && <p className="small muted">{t("vr.note")}: {r.reviewNote}</p>}
        </div>
      ))}
      <ErrorBox error={review.error} />
    </div>
  );
}

// ───────────── Users ─────────────

type AdminUser = UserSummary & {
  email: string; role: "USER" | "MODERATOR" | "ADMIN"; isBanned: boolean; banReason: string | null; bannedAt: string | null; createdAt: string;
  lastSeenAt: string | null; emailVerifiedAt: string | null; city: string | null;
  teacherProfile: { isVerified: boolean } | null; institutionProfile: { isVerified: boolean } | null; _count: { posts: number; followers: number };
};
const CATEGORIES = ["ALL", "PERSONAL", "TEACHER", "INSTITUTION", "VERIFIED", "BANNED", "UNVERIFIED_EMAIL", "STAFF"] as const;

function Users({ initialCategory }: { initialCategory?: string }) {
  const { t, tx, fmtDate } = useI18n();
  const timeAgo = useTimeAgo();
  const countryName = useCountryName();
  const { user: me } = useAuth();
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [category, setCategory] = useState<string>(initialCategory ?? "ALL");
  const [banTarget, setBanTarget] = useState<AdminUser | null>(null);
  useEffect(() => { const id = setTimeout(() => setDebounced(q), 300); return () => clearTimeout(id); }, [q]);
  const patch = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) => api(`/admin/users/${id}`, { method: "PATCH", body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin"] }),
  });
  const unban = useMutation({
    mutationFn: (id: string) => api(`/admin/users/${id}/unban`, { body: {} }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin"] }),
  });
  const rank = { USER: 0, MODERATOR: 1, ADMIN: 2 } as const;
  const canModerate = (u: AdminUser) => !!me && u.id !== me.id && rank[u.role] < rank[me.role];
  return (
    <div className="stack">
      <input type="search" placeholder={`${t("common.search")} — ${t("adm.searchUsers")}`} value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="row wrap gap-sm">
        {CATEGORIES.map((c) => <button key={c} className={`pill ${category === c ? "active" : ""}`} onClick={() => setCategory(c)}>{tx("adm.cat", c)}</button>)}
      </div>
      <InfiniteList<AdminUser>
        queryKey={["admin", "users", category, debounced]}
        path={`/admin/users${qs({ category, q: debounced, limit: 30 })}`}
        className="stack-sm"
        render={(u) => (
          <div className={`card user-row ${u.isBanned ? "is-banned" : ""}`}>
            <div className="row gap wrap">
              <Avatar user={u} size={44} />
              <div className="grow">
                <div className="row gap-sm wrap">
                  <Link to={`/u/${u.username}`}><strong>{u.displayName}</strong></Link> <Badges user={u} />
                  {u.role !== "USER" && <span className="tag">{tx("adm.role", u.role)}</span>}
                  {u.isBanned && <span className="tag status-removed">{t("adm.cat.BANNED")}</span>}
                  {!u.emailVerifiedAt && <span className="tag">{t("adm.cat.UNVERIFIED_EMAIL")}</span>}
                </div>
                <div className="muted small">
                  <bdi dir="ltr">@{u.username}</bdi> · <span dir="ltr">{u.email}</span>{(u.city || u.country) && ` · ${[u.city, countryName(u.country)].filter(Boolean).join("، ")}`}
                </div>
                <div className="muted small">
                  {t("adm.joined")} {fmtDate(u.createdAt)} · {t("adm.lastSeen")} {u.lastSeenAt ? timeAgo(u.lastSeenAt) : "—"} · {u._count.posts} {t("profile.posts")} · {u._count.followers} {t("profile.followers")}
                </div>
                {u.isBanned && u.banReason && <div className="small danger">{t("ban.reason")}: {u.banReason}</div>}
              </div>
            </div>
            <div className="row wrap gap-sm mt-sm">
              {(u.role === "USER" || me?.role === "ADMIN") && u.id !== me?.id && (
                <>
                  <button className="btn btn-ghost btn-sm" onClick={() => patch.mutate({ id: u.id, body: { isVerified: !u.isVerified } })}>{u.isVerified ? t("admin.unverify") : t("admin.verify")}</button>
                  {(u.isTeacher || u.accountType === "INSTITUTION") && (
                    <button className="btn btn-ghost btn-sm" onClick={() => patch.mutate({ id: u.id, body: { teacherVerified: !(u.teacherProfile?.isVerified || u.institutionProfile?.isVerified) } })}>
                      {u.teacherProfile?.isVerified || u.institutionProfile?.isVerified ? `✓ ${t("adm.teacherVerified")}` : t("admin.verifyTeacher")}
                    </button>
                  )}
                </>
              )}
              {me?.role === "ADMIN" && u.id !== me.id && !u.isBanned && (
                <Select className="select-sm" value={u.role} onChange={(e) => void askConfirm({ message: t("adm.confirmRole") }).then((ok) => ok && patch.mutate({ id: u.id, body: { role: e.target.value } }))} aria-label={t("adm.roleLabel")}>
                  {(["USER", "MODERATOR", "ADMIN"] as const).map((r) => <option key={r} value={r}>{tx("adm.role", r)}</option>)}
                </Select>
              )}
              {canModerate(u) && (u.isBanned ? (
                <button className="btn btn-ghost btn-sm" onClick={() => void askConfirm({ message: t("adm.confirmUnban") }).then((ok) => ok && unban.mutate(u.id))}><ArrowCounterClockwise size={16} /> {t("admin.unban")}</button>
              ) : (
                <button className="btn btn-danger btn-sm" onClick={() => setBanTarget(u)}><Prohibit size={16} /> {t("admin.ban")}</button>
              ))}
            </div>
          </div>
        )}
      />
      <ErrorBox error={patch.error || unban.error} />
      <BanDialog user={banTarget} onClose={() => setBanTarget(null)} />
    </div>
  );
}

// ───────────── Content ─────────────

interface AdminPost { id: string; type: string; content: string; mediaUrl: string | null; mediaKind: string | null; isHidden: boolean; createdAt: string; likeCount: number; commentCount: number; author: UserSummary & { isBanned: boolean } }

function Content() {
  const { t, tx } = useI18n();
  const timeAgo = useTimeAgo();
  const qc = useQueryClient();
  const toast = useToast();
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [hidden, setHidden] = useState<"" | "true" | "false">("");
  useEffect(() => { const id = setTimeout(() => setDebounced(q), 300); return () => clearTimeout(id); }, [q]);
  const vis = useMutation({
    mutationFn: ({ id, hide }: { id: string; hide: boolean }) => api(`/admin/content/post/${id}/visibility`, { body: { hidden: hide } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin"] }),
  });
  const del = useMutation({
    mutationFn: (id: string) => api(`/admin/posts/${id}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin"] }); qc.invalidateQueries({ queryKey: ["posts"] }); toast.show(t("adm.deleted")); },
  });
  return (
    <div className="stack">
      <div className="row wrap gap-sm">
        <input type="search" className="grow" placeholder={t("common.search")} value={q} onChange={(e) => setQ(e.target.value)} />
        <Select value={hidden} onChange={(e) => setHidden(e.target.value as typeof hidden)}>
          <option value="">{t("common.all")}</option>
          <option value="false">{t("adm.visible")}</option>
          <option value="true">{t("adm.hidden")}</option>
        </Select>
      </div>
      <InfiniteList<AdminPost>
        queryKey={["admin", "posts", debounced, hidden]}
        path={`/admin/posts${qs({ q: debounced, hidden, limit: 30 })}`}
        className="stack-sm"
        render={(p) => (
          <div className={`card ${p.isHidden ? "is-hidden-post" : ""}`}>
            <div className="row between wrap gap-sm">
              <UserLink user={p.author} avatar={32} sub={timeAgo(p.createdAt)} />
              <span className="row gap-sm"><span className="type-tag">{tx("postType", p.type)}</span>{p.isHidden && <span className="tag status-removed">{t("adm.hidden")}</span>}</span>
            </div>
            {p.content && <p className="clamp-3" dir="auto">{p.content}</p>}
            {p.mediaUrl && p.mediaKind === "IMAGE" && <img src={mediaUrl(p.mediaUrl)} alt="" className="report-media" />}
            {p.mediaUrl && p.mediaKind === "AUDIO" && <AudioPlayer src={mediaUrl(p.mediaUrl)} />}
            {p.mediaUrl && p.mediaKind === "VIDEO" && <video controls preload="none" src={mediaUrl(p.mediaUrl)} className="report-media" />}
            <div className="row wrap gap-sm mt-sm">
              <Link className="btn btn-ghost btn-sm" to={`/p/${p.id}`}>{t("adm.open")}</Link>
              <button className="btn btn-ghost btn-sm" onClick={() => vis.mutate({ id: p.id, hide: !p.isHidden })}>
                {p.isHidden ? <><Eye size={16} /> {t("adm.restore")}</> : <><EyeSlash size={16} /> {t("admin.hide")}</>}
              </button>
              <button className="btn btn-danger btn-sm" onClick={() => void askConfirm({ message: t("adm.confirmDelete"), danger: true }).then((ok) => ok && del.mutate(p.id))}><Trash size={16} /> {t("common.delete")}</button>
            </div>
          </div>
        )}
      />
      <ErrorBox error={vis.error || del.error} />
      {toast.node}
    </div>
  );
}

// ───────────── Messages ─────────────

interface ContactMsg { id: string; name: string; email: string; subject: string; message: string; handled: boolean; createdAt: string }

function Messages() {
  const { t, tx } = useI18n();
  const timeAgo = useTimeAgo();
  const qc = useQueryClient();
  const [handled, setHandled] = useState(false);
  const q = useQuery({ queryKey: ["admin", "messages", handled], queryFn: () => api<Page<ContactMsg>>(`/admin/messages?limit=50&handled=${handled}`) });
  const mark = useMutation({
    mutationFn: ({ id, value }: { id: string; value: boolean }) => api(`/admin/messages/${id}`, { method: "PATCH", body: { handled: value } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin"] }),
  });
  return (
    <div className="stack">
      <div className="row gap-sm">
        <button className={`pill ${!handled ? "active" : ""}`} onClick={() => setHandled(false)}>{t("adm.inbox")}</button>
        <button className={`pill ${handled ? "active" : ""}`} onClick={() => setHandled(true)}>{t("adm.handled")}</button>
      </div>
      {q.isLoading ? <Spinner kind="row" /> : !q.data?.data.length ? <Empty>{t("admin.noMessages")}</Empty> : q.data.data.map((m) => (
        <div key={m.id} className="card">
          <div className="row between wrap gap-sm">
            <span><span className="tag">{tx("contact.subj", m.subject)}</span> <strong>{m.name}</strong> <a href={`mailto:${m.email}`} dir="ltr" className="small">{m.email}</a></span>
            <span className="muted small">{timeAgo(m.createdAt)}</span>
          </div>
          <p className="pre" dir="auto">{m.message}</p>
          <div className="row gap-sm">
            <a className="btn btn-primary btn-sm" href={`mailto:${m.email}?subject=${encodeURIComponent("TilawaSpace")}`}>{t("adm.reply")}</a>
            <button className="btn btn-ghost btn-sm" onClick={() => mark.mutate({ id: m.id, value: !m.handled })}>{m.handled ? t("admin.reopen") : `✓ ${t("admin.markHandled")}`}</button>
          </div>
        </div>
      ))}
    </div>
  );
}

// ───────────── Activity (audit log) ─────────────

interface AuditRow { id: string; action: string; targetType: string; targetId: string; details: string | null; createdAt: string; actor: UserSummary | null; targetUser: { username: string; displayName: string } | null }

function Activity() {
  const { t, tx } = useI18n();
  const timeAgo = useTimeAgo();
  return (
    <InfiniteList<AuditRow>
      queryKey={["admin", "audit"]}
      path="/admin/audit?limit=50"
      className="card list"
      empty={t("common.empty")}
      render={(a) => (
        <div className="list-row audit-row">
          <span className="small muted">{timeAgo(a.createdAt)}</span>
          <span>
            <strong>{a.actor ? `@${a.actor.username}` : "—"}</strong> · {tx("adm.action", a.action)}{" "}
            {a.targetUser ? <Link to={`/u/${a.targetUser.username}`}><bdi dir="ltr">@{a.targetUser.username}</bdi></Link> : a.targetType === "POST" ? <span className="muted small">#{a.targetId.slice(-6)}</span> : null}
            {a.details && <span className="muted small" dir="auto"> — {a.details}</span>}
          </span>
        </div>
      )}
    />
  );
}

// ───────────── Links settings ─────────────

const SOCIAL_KEYS = ["x", "facebook", "instagram", "youtube", "tiktok", "telegram", "whatsapp"] as const;
const APP_KEYS = ["android", "ios", "huawei", "apk"] as const;

function LinksSettings() {
  const { t, tx } = useI18n();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["site-settings"], queryFn: () => api<{ links: SiteLinks }>("/settings/public") });
  const [form, setForm] = useState<SiteLinks | null>(null);
  useEffect(() => { if (q.data && !form) setForm(q.data.links); }, [q.data, form]);
  const save = useMutation({
    mutationFn: () => api("/admin/settings/links", { method: "PUT", body: form }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["site-settings"] }),
  });
  if (!form) return <Spinner />;
  const set = (group: "social" | "apps" | "media", key: string, v: string) => setForm({ ...form, [group]: { ...(form[group] ?? {}), [key]: v.trim() } });
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <p className="alert alert-info small">{t("adm.linksHelp")}</p>
      <div className="card stack">
        <h3>{t("store.title")}</h3>
        {APP_KEYS.map((k) => (
          <Field key={k} label={tx("adm.app", k)}>
            <input dir="ltr" type="url" placeholder="https://…" value={form.apps[k] ?? ""} onChange={(e) => set("apps", k, e.target.value)} />
          </Field>
        ))}
      </div>
      <div className="card stack">
        <h3>{t("adm.adhanTitle")}</h3>
        <Field label={t("adm.adhanUrl")} hint={t("adm.adhanHint")}>
          <input dir="ltr" type="url" placeholder="https://…/adhan.mp3" value={form.media?.adhan ?? ""} onChange={(e) => set("media", "adhan", e.target.value)} />
        </Field>
      </div>
      <div className="card stack">
        <h3>{t("footer.follow")}</h3>
        {SOCIAL_KEYS.map((k) => (
          <Field key={k} label={tx("adm.social", k)}>
            <input dir="ltr" type="url" placeholder="https://…" value={form.social[k]} onChange={(e) => set("social", k, e.target.value)} />
          </Field>
        ))}
      </div>
      <ErrorBox error={save.error} />
      <div className="row gap-sm">
        <button className="btn btn-primary" disabled={save.isPending}>{t("common.save")}</button>
        {save.isSuccess && <span className="muted small">✓ {t("common.saved")}</span>}
      </div>
    </form>
  );
}

// ───────────── Page ─────────────

type Tab = "overview" | "reports" | "verifications" | "users" | "content" | "messages" | "push" | "system" | "activity" | "links";

export function AdminPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = (params.get("tab") as Tab) || "overview";
  const stats = useStats();
  if (!user || user.role === "USER") return <Empty>403</Empty>;
  const go = (next: Tab, extra: Record<string, string> = {}) => setParams({ tab: next, ...extra });
  const qd = stats.data?.queues;
  const tabs: Array<{ value: Tab; label: string; icon: ReactNode; count?: number; adminOnly?: boolean }> = [
    { value: "overview", label: t("admin.stats"), icon: <ChartLineUp size={18} /> },
    { value: "reports", label: t("admin.reports"), icon: <Flag size={18} />, count: qd?.openReports },
    { value: "verifications", label: t("adm.verifications"), icon: <SealCheck size={18} />, count: qd?.pendingVerifications },
    { value: "users", label: t("admin.users"), icon: <UsersIcon size={18} /> },
    { value: "content", label: t("adm.content"), icon: <Article size={18} /> },
    { value: "messages", label: t("admin.messages"), icon: <EnvelopeSimple size={18} />, count: qd?.unreadMessages },
    { value: "push", label: t("pc.tab"), icon: <BellRinging size={18} />, adminOnly: true },
    { value: "system", label: t("sys.tab"), icon: <HardDrives size={18} />, adminOnly: true },
    { value: "activity", label: t("adm.activity"), icon: <ClockCounterClockwise size={18} /> },
    { value: "links", label: t("adm.links"), icon: <LinkSimple size={18} />, adminOnly: true },
  ];
  return (
    <div className="admin">
      <PageHeader title={t("admin.title")} subtitle={user.role === "ADMIN" ? t("adm.role.ADMIN") : t("adm.role.MODERATOR")} />
      <nav className="tabs admin-tabs" role="tablist">
        {tabs.filter((x) => !x.adminOnly || user.role === "ADMIN").map((x) => (
          <button key={x.value} role="tab" aria-selected={tab === x.value} className={`tab ${tab === x.value ? "active" : ""}`} onClick={() => go(x.value)}>
            {x.icon} {x.label} {!!x.count && <span className="tab-count">{x.count}</span>}
          </button>
        ))}
      </nav>
      {tab === "overview" && <Overview go={go} />}
      {tab === "reports" && <Reports />}
      {tab === "verifications" && <Verifications />}
      {tab === "users" && <Users key={params.get("category") ?? "ALL"} initialCategory={params.get("category") ?? undefined} />}
      {tab === "content" && <Content />}
      {tab === "messages" && <Messages />}
      {tab === "push" && user.role === "ADMIN" && <PushConsole />}
      {tab === "system" && user.role === "ADMIN" && <SystemPanel />}
      {tab === "activity" && <Activity />}
      {tab === "links" && user.role === "ADMIN" && <LinksSettings />}
    </div>
  );
}

import { askConfirm } from "../../components/ConfirmDialog";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChatCircleText, Star, Fire, BookOpenText, Play, CalendarBlank, Certificate, LinkBreak, Lock, LockOpen } from "@phosphor-icons/react";
import { api } from "../../lib/api";
import { useI18n, type TKey } from "../../lib/i18n";
import { useSurahs } from "../../lib/quran";
import type { Assessment, Certificate as Cert, Lesson, Progress, UserSummary } from "../../lib/types";
import { Empty, ErrorBox, Field, Modal, Spinner, Tabs, UserLink } from "../../components/ui";
import { Select } from "../../components/Select";
import { AssessmentTable, ProgressList } from "../workspace/StudentDetail";
import { useStartConversation } from "../Messages";
import { BADGE_ICONS, ChildAvatar, inRange, kidsMode, orderForBoard, RangePicker, SURAH_RANGES, type Child, type RangeId, type Rewards } from "./shared";
import { ChildForm } from "./KidsHome";

interface KidEnrollment {
  id: string; studentName: string; status: string; memorizationTarget: string | null;
  teacher: UserSummary; group: { name: string } | null;
  assessments: Assessment[]; progress: Progress[]; certificates: Cert[]; upcomingLessons: Lesson[];
  studentOfMonth: Array<{ month: string }>;
  attendanceThisMonth: { PRESENT: number; ABSENT: number; LATE: number; EXCUSED: number; total: number; rate: number | null };
}

function TeachersTab({ child, enrollments }: { child: Child; enrollments: KidEnrollment[] }) {
  const { t, tx, fmtDate, fmtNum } = useI18n();
  const qc = useQueryClient();
  const chat = useStartConversation();
  const unlink = useMutation({
    mutationFn: (eid: string) => api(`/kids/children/${child.id}/enrollments/${eid}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["kids"] }),
  });
  const month = new Date().toISOString().slice(0, 7);
  if (!enrollments.length)
    return (
      <Empty>
        {t("kids.noTeachers", { name: child.name })}<br />
        <span className="small">{t("kids.noTeachersHint")}</span><br />
        <Link to="/teachers" className="btn btn-ghost btn-sm mt">{t("learn.findTeacher")}</Link>
      </Empty>
    );
  return (
    <div className="stack">
      {enrollments.map((e) => (
        <section key={e.id} className="card stack-sm">
          <div className="row between wrap gap-sm">
            <UserLink user={e.teacher} sub={e.group?.name} />
            <span className={`tag status-${e.status.toLowerCase()}`}>{tx("ws.status", e.status)}</span>
          </div>
          {e.memorizationTarget && <p className="small"><strong>{t("ws.target")}:</strong> {e.memorizationTarget}</p>}
          {e.studentOfMonth.length > 0 && <p className="small">🌟 {t("ws.studentOfMonth")} · {e.studentOfMonth.map((s) => s.month).join("، ")}</p>}
          <div className="kpi-grid">
            <div className="card kpi"><span className="kpi-value">{e.attendanceThisMonth.rate == null ? "—" : `${fmtNum(e.attendanceThisMonth.rate)}%`}</span><span className="kpi-label">{t("ws.attendanceRate")}</span></div>
            <div className="card kpi"><span className="kpi-value">{fmtNum(e.progress.length)}</span><span className="kpi-label">{t("ws.progress")}</span></div>
            <div className="card kpi"><span className="kpi-value">{e.assessments[0]?.memorization ?? "—"}</span><span className="kpi-label">{t("kids.lastScore")}</span></div>
          </div>
          {!!e.upcomingLessons.length && (
            <div>
              <strong className="small"><CalendarBlank size={16} /> {t("ws.upcoming")}</strong>
              {e.upcomingLessons.map((l) => <div key={l.id} className="small list-row">{l.title} · {fmtDate(l.startsAt, { weekday: "long", hour: "2-digit", minute: "2-digit" })}</div>)}
            </div>
          )}
          <details><summary>{t("ws.progress")}</summary><ProgressList items={e.progress} /></details>
          <details><summary>{t("ws.assessments")}</summary><AssessmentTable items={e.assessments} /></details>
          {!!e.certificates.length && (
            <div className="row wrap gap-sm">
              {e.certificates.map((c) => <Link key={c.id} to={`/certificates/${c.refNumber}`} className="chip"><Certificate size={14} /> {c.title}</Link>)}
            </div>
          )}
          <div className="row wrap gap-sm">
            <Link to={`/report/kids/${child.id}~${e.id}/${month}`} className="btn btn-ghost btn-sm">{t("ws.monthlyReport")}</Link>
            <button className="btn btn-ghost btn-sm" onClick={() => chat.mutate(e.teacher.id)}><ChatCircleText size={16} /> {t("kids.messageTeacher")}</button>
            <button className="btn-link small danger" onClick={() => void askConfirm({ message: t("kids.confirmUnlink"), danger: true }).then((ok) => ok && unlink.mutate(e.id))}><LinkBreak size={14} /> {t("kids.unlink")}</button>
          </div>
        </section>
      ))}
      <ErrorBox error={unlink.error || chat.error} />
    </div>
  );
}

/** All 114 surahs, grouped by part of the Quran (from Juz ʿAmma, where most children start). */
function SurahsTab({ child }: { child: Child }) {
  const { t, lang, fmtNum } = useI18n();
  const qc = useQueryClient();
  const { data: surahs } = useSurahs();
  const [range, setRange] = useState<RangeId | null>(null);
  const q = useQuery({ queryKey: ["kids", "surahs", child.id], queryFn: () => api<{ surahs: Array<{ surahNumber: number; status: "LEARNING" | "MEMORIZED" }> }>(`/kids/children/${child.id}/surahs`) });
  const status = new Map(q.data?.surahs.map((s) => [s.surahNumber, s.status]));
  const m = useMutation({
    mutationFn: ({ n, s }: { n: number; s: "LEARNING" | "MEMORIZED" | null }) => api(`/kids/children/${child.id}/surahs/${n}`, { method: "PUT", body: { status: s } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["kids"] }),
  });
  const next = (cur?: string) => (cur === undefined ? "LEARNING" : cur === "LEARNING" ? "MEMORIZED" : null);
  const memorized = [...status.values()].filter((s) => s === "MEMORIZED").length;
  const working = SURAH_RANGES.find((r) => [...status.keys()].some((n) => n >= r.from && n <= r.to))?.id ?? "j30";
  const shown: RangeId = range ?? working;
  const list = orderForBoard(inRange(surahs ?? [], shown), shown);
  const doneIn = (from: number, to: number) => [...status.entries()].filter(([n, st]) => st === "MEMORIZED" && n >= from && n <= to).length;
  const options = [
    ...SURAH_RANGES.map((r) => ({ id: r.id as RangeId, label: lang === "ar" ? r.ar : r.en, sub: `${fmtNum(doneIn(r.from, r.to))}/${fmtNum(r.to - r.from + 1)}` })),
    { id: "all" as RangeId, label: t("kids.rangeAll"), sub: `${fmtNum(memorized)}/${fmtNum(114)}` },
  ];
  return (
    <div className="stack">
      <p className="muted small">{t("kids.surahsHelp")}</p>
      <div className="row between wrap gap-sm">
        <strong>{t("kids.memorizedCount", { n: memorized })}</strong>
        <span className="small muted">{t("kids.memorizedOf", { n: fmtNum(memorized), total: fmtNum(114) })}</span>
      </div>
      <div className="progress-bar" aria-hidden><span style={{ width: `${(memorized / 114) * 100}%` }} /></div>
      <RangePicker value={shown} onChange={setRange} options={options} />
      <div className="surah-board">
        {list.map((s) => {
          const st = status.get(s.number);
          return (
            <button key={s.number} className={`surah-sticker ${st?.toLowerCase() ?? ""}`} onClick={() => m.mutate({ n: s.number, s: next(st) })} disabled={m.isPending}
              title={st ? t(`kids.st.${st}` as TKey) : t("kids.st.NONE")}>
              <span className="sticker-icon">{st === "MEMORIZED" ? "⭐" : st === "LEARNING" ? "🌱" : "○"}</span>
              <span className="arabic">{s.nameAr}</span>
              {lang === "en" && <span className="small muted">{s.nameTranslit}</span>}
            </button>
          );
        })}
      </div>
      <p className="small muted">○ {t("kids.st.NONE")} · 🌱 {t("kids.st.LEARNING")} · ⭐ {t("kids.st.MEMORIZED")}</p>
      <ErrorBox error={m.error} />
    </div>
  );
}

function RewardsTab({ rewards }: { rewards: Rewards }) {
  const { t, tx, fmtNum } = useI18n();
  return (
    <div className="stack">
      <div className="kpi-grid">
        <div className="card kpi"><Star size={24} weight="fill" className="gold" /><span className="kpi-value">{fmtNum(rewards.totalStars)}</span><span className="kpi-label">{t("kids.stars")}</span></div>
        <div className="card kpi"><Fire size={24} weight="fill" className="flame" /><span className="kpi-value">{fmtNum(rewards.streak)}</span><span className="kpi-label">{t("kids.streak")}</span></div>
        <div className="card kpi"><BookOpenText size={24} weight="fill" className="brand" /><span className="kpi-value">{fmtNum(rewards.memorized)}</span><span className="kpi-label">{t("kids.memorized")}</span></div>
        <div className="card kpi"><Play size={24} weight="fill" /><span className="kpi-value">{fmtNum(rewards.gamesPlayed)}</span><span className="kpi-label">{t("kids.gamesPlayed")}</span></div>
      </div>
      <div className="badge-grid">
        {rewards.badges.map((b) => (
          <div key={b.id} className={`kid-badge ${b.earned ? "earned" : ""}`}>
            <span className="kid-badge-icon">{BADGE_ICONS[b.id]}</span>
            <strong className="small">{tx("kids.badge", b.id)}</strong>
            <span className="small muted">{tx("kids.badgeHint", b.id)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const PARENT_CERT_TYPES = ["MEMORIZATION", "ACHIEVEMENT", "COMMITMENT", "LEVEL_COMPLETION"] as const;

const JUZ_AMMA_MILESTONES = [
  { id: "j30_3", from: 112, to: 114, count: 3 },
  { id: "j30_10", from: 105, to: 114, count: 10 },
  { id: "j30", from: 78, to: 114, count: 37 },
] as const;

function completedRanges(memorized: Set<number>) {
  return SURAH_RANGES.filter((r) => {
    for (let n = r.from; n <= r.to; n++) if (!memorized.has(n)) return false;
    return true;
  });
}

function completedMilestones(memorized: Set<number>) {
  return JUZ_AMMA_MILESTONES.filter((m) => {
    for (let n = m.from; n <= m.to; n++) if (!memorized.has(n)) return false;
    return true;
  });
}

function certLockHint(type: string, milestones: typeof JUZ_AMMA_MILESTONES[number][], ranges: ReturnType<typeof completedRanges>, memorizedCount: number, lang: string) {
  if (type === "MEMORIZATION") return lang === "ar" ? "أكمل حفظ جزء عمّ كاملاً أو أحد المراحل لفتح هذه الشهادة" : "Complete Juz ʿAmma or a milestone to unlock";
  if (type === "LEVEL_COMPLETION") return lang === "ar" ? "أكمل حفظ نطاق كامل من السور لفتح هذه الشهادة" : "Complete a full surah range to unlock";
  if (type === "ACHIEVEMENT") return lang === "ar" ? `أكمل حفظ أول ٣ سور على الأقل (${memorizedCount}/٣)` : `Memorize at least 3 surahs first (${memorizedCount}/3)`;
  if (type === "COMMITMENT") return lang === "ar" ? `يحتاج تقدم في الحفظ أولًا (${memorizedCount} سورة محفوظة)` : `Needs some memorization progress (${memorizedCount} memorized)`;
  return "";
}

function CertificatesTab({ child }: { child: Child }) {
  const { t, tx, lang, fmtDate, fmtNum } = useI18n();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const surahQ = useQuery({ queryKey: ["kids", "surahs", child.id], queryFn: () => api<{ surahs: Array<{ surahNumber: number; status: "LEARNING" | "MEMORIZED" }> }>(`/kids/children/${child.id}/surahs`) });
  const certQ = useQuery({ queryKey: ["kids", "certs", child.id], queryFn: () => api<{ certificates: Cert[] }>(`/kids/${child.id}/certificates`) });
  const memorized = new Set((surahQ.data?.surahs ?? []).filter((s) => s.status === "MEMORIZED").map((s) => s.surahNumber));
  const memorizedCount = memorized.size;
  const done = completedRanges(memorized);
  const milestones = completedMilestones(memorized);
  const canIssue = (type: string) => {
    if (type === "MEMORIZATION") return milestones.length > 0;
    if (type === "LEVEL_COMPLETION") return done.length > 0 || milestones.length > 0;
    if (type === "ACHIEVEMENT") return milestones.length > 0 || memorizedCount >= 3;
    if (type === "COMMITMENT") return memorizedCount >= 1;
    return false;
  };

  const defaultDesc = (type: string) => {
    if (type === "MEMORIZATION" && milestones.length > 0) {
      const best = milestones[milestones.length - 1];
      return lang === "ar"
        ? best.count === 37 ? "إتمام حفظ جزء عمّ كاملاً" : best.count === 10 ? "حفظ أول ١٠ سور من جزء عمّ" : "حفظ أول ٣ سور من جزء عمّ"
        : best.count === 37 ? "Completed memorization of Juz ʿAmma" : best.count === 10 ? "Memorized first 10 surahs of Juz ʿAmma" : "Memorized first 3 surahs of Juz ʿAmma";
    }
    if (type === "LEVEL_COMPLETION" && done.length > 0) {
      const r = done[done.length - 1];
      return lang === "ar" ? `إتمام حفظ ${r.ar}` : `Completed ${r.en}`;
    }
    return "";
  };

  const [f, setF] = useState({ type: "" as string, title: "", description: "" });
  const openModal = () => {
    const first = PARENT_CERT_TYPES.find(canIssue) ?? "ACHIEVEMENT";
    setF({ type: first, title: tx("cert", first), description: defaultDesc(first) });
    setOpen(true);
  };
  const issue = useMutation({
    mutationFn: () => api<{ certificate: Cert }>(`/kids/${child.id}/certificates`, { body: f }),
    onSuccess: ({ certificate }) => {
      qc.invalidateQueries({ queryKey: ["kids"] });
      setOpen(false);
      window.open(`/certificates/${certificate.refNumber}`, "_blank");
    },
  });

  const milestoneLabel = (m: typeof JUZ_AMMA_MILESTONES[number]) => lang === "ar"
    ? m.count === 3 ? "أول ٣ سور من جزء عمّ" : m.count === 10 ? "أول ١٠ سور من جزء عمّ" : "جزء عمّ كاملاً"
    : m.count === 3 ? "First 3 surahs of Juz ʿAmma" : m.count === 10 ? "First 10 surahs of Juz ʿAmma" : "Complete Juz ʿAmma";
  return (
    <div className="stack">
      <div className="row between"><span /><button className="btn btn-primary" onClick={openModal} disabled={!PARENT_CERT_TYPES.some(canIssue)}><Certificate size={18} /> {t("kids.issueCertificate")}</button></div>
      <h4 style={{ margin: "0.5em 0 0" }}>{lang === "ar" ? "مراحل حفظ جزء عمّ" : "Juz ʿAmma Milestones"}</h4>
      <div className="stack-sm">
        {JUZ_AMMA_MILESTONES.map((m) => {
          const doneCount = [...memorized].filter((n) => n >= m.from && n <= m.to).length;
          const reached = doneCount === m.count;
          return (
            <div key={m.id} className={`card row gap-sm ${reached ? "" : "muted"}`} style={{ opacity: reached ? 1 : 0.6 }}>
              {reached ? <LockOpen size={20} className="brand" /> : <Lock size={20} />}
              <div className="grow">
                <strong className="small">{milestoneLabel(m)}</strong>
                <div className="small muted" style={{ margin: 0 }}>
                  {reached
                    ? (lang === "ar" ? "مكتملة ✓" : "Completed ✓")
                    : (lang === "ar" ? `${fmtNum(doneCount)} / ${fmtNum(m.count)} سورة محفوظة` : `${fmtNum(doneCount)} / ${fmtNum(m.count)} surahs memorized`)}
                </div>
                {!reached && <div style={{ background: "#e5e7eb", borderRadius: 4, height: 6, marginTop: 4 }}><div style={{ background: "var(--brand)", borderRadius: 4, height: 6, width: `${(doneCount / m.count) * 100}%` }} /></div>}
              </div>
            </div>
          );
        })}
      </div>
      <h4 style={{ margin: "0.5em 0 0" }}>{lang === "ar" ? "أنواع الشهادات" : "Certificate Types"}</h4>
      <div className="stack-sm">
        {PARENT_CERT_TYPES.map((type) => {
          const unlocked = canIssue(type);
          return (
            <div key={type} className={`card row gap-sm ${unlocked ? "" : "muted"}`} style={{ opacity: unlocked ? 1 : 0.6 }}>
              {unlocked ? <LockOpen size={20} className="brand" /> : <Lock size={20} />}
              <div className="grow">
                <strong className="small">{tx("cert", type)}</strong>
                <p className="small muted" style={{ margin: 0 }}>
                  {unlocked
                    ? (lang === "ar" ? "مفتوحة — يمكنك إصدار شهادة" : "Unlocked — you can issue a certificate")
                    : certLockHint(type, milestones, done, memorizedCount, lang)}
                </p>
              </div>
            </div>
          );
        })}
      </div>
      {certQ.isLoading ? <Spinner /> : !certQ.data?.certificates.length ? <Empty>{t("kids.noCertificates")}</Empty> : (
        <div className="card list">
          {certQ.data.certificates.map((c) => (
            <div key={c.id} className="list-row row between wrap gap-sm">
              <Link to={`/certificates/${c.refNumber}`}>
                <strong>{c.title}</strong>
                <span className="muted small d-block">{tx("cert", c.type)} · {fmtDate(c.issuedAt)} · <span dir="ltr">{c.refNumber}</span></span>
              </Link>
            </div>
          ))}
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title={t("kids.issueCertificate")}>
        <form className="stack" onSubmit={(e) => { e.preventDefault(); issue.mutate(); }}>
          <Field label={t("ws.certType")}>
            <Select value={f.type} onChange={(e) => { const v = e.target.value; setF({ ...f, type: v, title: tx("cert", v), description: defaultDesc(v) }); }}>
              {PARENT_CERT_TYPES.filter(canIssue).map((x) => <option key={x} value={x}>{tx("cert", x)}</option>)}
            </Select>
          </Field>
          <Field label={t("ws.certTitle")}><input required maxLength={160} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
          <Field label={t("ws.certDescription")}><textarea required rows={3} maxLength={1000} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} placeholder={lang === "ar" ? "وصف الإنجاز..." : "Describe the achievement..."} /></Field>
          <p className="muted small">{t("cert.disclaimer")}</p>
          <ErrorBox error={issue.error} />
          <button className="btn btn-primary" disabled={issue.isPending}>{t("ws.issueCertificate")}</button>
        </form>
      </Modal>
    </div>
  );
}

type Tab = "teachers" | "surahs" | "rewards" | "certificates" | "settings";

export function ChildPage() {
  const { childId } = useParams();
  const { t, fmtNum } = useI18n();
  const nav = useNavigate();
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>("teachers");
  const q = useQuery({
    queryKey: ["kids", "overview", childId],
    queryFn: () => api<{ child: Child; enrollments: KidEnrollment[]; rewards: Rewards }>(`/kids/children/${childId}/overview`),
  });
  const del = useMutation({
    mutationFn: () => api(`/kids/children/${childId}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["kids"] }); nav("/kids"); },
  });
  if (q.isLoading) return <Spinner kind="child" />;
  if (q.isError) return <ErrorBox error={q.error} />;
  const { child, enrollments, rewards } = q.data!;
  return (
    <div className="stack">
      <Link to="/kids" className="btn-link small">{t("kids.title")}</Link>
      <div className="card child-hero">
        <ChildAvatar child={child} size={84} />
        <div className="grow">
          <h1>{child.name}</h1>
          <p className="muted">{child.age != null ? t("kids.ageYears", { n: child.age }) : ""}{child.goal ? ` · 🎯 ${child.goal}` : ""}</p>
          <div className="child-stats">
            <span><Star size={18} weight="fill" className="gold" /> {fmtNum(rewards.totalStars)} {t("kids.stars")}</span>
            <span><Fire size={18} weight="fill" className="flame" /> {fmtNum(rewards.streak)} {t("kids.streakDays")}</span>
          </div>
        </div>
        <button className="btn btn-primary kids-play-btn" onClick={() => { kidsMode.enter(child.id); nav(`/kids/play/${child.id}`); }}><Play size={18} weight="fill" /> {t("kids.kidsMode")}</button>
      </div>
      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        items={[
          { value: "teachers", label: t("kids.tabTeachers") },
          { value: "surahs", label: t("kids.tabSurahs") },
          { value: "rewards", label: t("kids.tabRewards") },
          { value: "certificates", label: t("kids.tabCertificates") },
          { value: "settings", label: t("nav.settings") },
        ]}
      />
      {tab === "teachers" && <TeachersTab child={child} enrollments={enrollments} />}
      {tab === "surahs" && <SurahsTab child={child} />}
      {tab === "rewards" && <RewardsTab rewards={rewards} />}
      {tab === "certificates" && <CertificatesTab child={child} />}
      {tab === "settings" && (
        <div className="stack">
          <div className="card"><ChildForm initial={child} onDone={() => setTab("teachers")} /></div>
          <div className="card stack-sm">
            <strong className="danger">{t("kids.deleteChild")}</strong>
            <p className="small muted">{t("kids.deleteHint")}</p>
            <div><button className="btn btn-danger btn-sm" onClick={() => void askConfirm({ message: t("kids.confirmDeleteChild", { name: child.name }), danger: true }).then((ok) => ok && del.mutate())}>{t("common.delete")}</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

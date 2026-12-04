import { askConfirm } from "../../components/ConfirmDialog";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChatCircleText, Star, Fire, BookOpenText, Play, CalendarBlank, Certificate, LinkBreak } from "@phosphor-icons/react";
import { api } from "../../lib/api";
import { useI18n, type TKey } from "../../lib/i18n";
import { useSurahs } from "../../lib/quran";
import type { Assessment, Certificate as Cert, Lesson, Progress, UserSummary } from "../../lib/types";
import { Empty, ErrorBox, Spinner, Tabs, UserLink } from "../../components/ui";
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

type Tab = "teachers" | "surahs" | "rewards" | "settings";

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
          { value: "settings", label: t("nav.settings") },
        ]}
      />
      {tab === "teachers" && <TeachersTab child={child} enrollments={enrollments} />}
      {tab === "surahs" && <SurahsTab child={child} />}
      {tab === "rewards" && <RewardsTab rewards={rewards} />}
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

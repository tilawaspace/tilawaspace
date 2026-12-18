import { useBackClose } from "../lib/useBackClose";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle, Gear, Plus, Trash, ArrowCounterClockwise } from "@phosphor-icons/react";
import { useI18n } from "../lib/i18n";
import { api } from "../lib/api";
import { prayerParams, savedCity, savedCoords, savedMadhab, useNow, usePrayerTimes } from "../lib/prayer";
import { LAST_READ_KEY, quranUrl } from "../lib/quran";
import { PageHeader, Spinner } from "../components/ui";
import {
  SUGGESTED, addCustom, addDays, counts, forDay, isOn, isoDay, ratio, removeCustom, setCount, setOn, streak, tap, target,
  tomorrowNote, useTasksVersion, nextTask, ordered, timeState, windowOf, type DayTask, type TaskGroup,
} from "../lib/dailyTasks";

const DAYS_AR = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const DAYS_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function Ring({ value, size, stroke, children, gold }: { value: number; size: number; stroke: number; children?: React.ReactNode; gold?: boolean }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="tk-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" className={gold ? "tk-ring-track-light" : "tk-ring-track"} strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round"
          className={gold ? "tk-ring-gold" : "tk-ring-bar"}
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, value))}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="tk-ring-label">{children}</div>
    </div>
  );
}

/** The Muslim's daily tasks: obligatory prayers (fixed), sunnah & adhkar, today's special tasks and own tasks. */
export function DailyTasksPage() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const L = (a: string, e: string) => (ar ? a : e);
  const nav = useNavigate();
  const v = useTasksVersion();
  const today = useMemo(() => new Date(), []);
  const [day, setDay] = useState(today);
  const [customize, setCustomize] = useState(false);
  useBackClose(customize, () => setCustomize(false));
  const [newTask, setNewTask] = useState("");
  const times = usePrayerTimes(prayerParams({ city: savedCity(), coords: savedCoords(), madhab: savedMadhab(), lang }));
  const isToday = isoDay(day) === isoDay(today);
  const now = useNow();
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(null), 3500); return () => clearTimeout(id); }, [toast]);
  const tdata = isToday ? times.data : undefined;
  const hhmm = (ms: number) => new Date(ms).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const list = useMemo(() => forDay(day), [v, isoDay(day)]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const m = useMemo(() => counts(day), [v, isoDay(day)]);
  const done = list.filter((t) => (m[t.id] ?? 0) >= target(t)).length;
  const r = list.length ? done / list.length : 0;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const st = useMemo(() => streak(today), [v]);
  const note = isToday ? tomorrowNote(today, ar) : null;
  const hijriText = (() => {
    try { return new Intl.DateTimeFormat(ar ? "ar-SA-u-ca-islamic-umalqura-nu-latn" : "en-US-u-ca-islamic-umalqura", { day: "numeric", month: "long", year: "numeric" }).format(day); } catch { return isoDay(day); }
  })();

  const open = (t: DayTask) => {
    if (t.link === "azkar") nav("/azkar");
    else if (t.link === "kahf") nav(quranUrl(18));
    else if (t.link === "mulk") nav(quranUrl(67));
    else if (t.link === "quran") {
      let last: { s: number; a: number } | null = null;
      try { last = JSON.parse(localStorage.getItem(LAST_READ_KEY) ?? "null"); } catch { /* none */ }
      nav(last ? quranUrl(last.s, last.a) : quranUrl(1));
    }
  };

  const groups: [TaskGroup, string][] = [
    ["FARD", L("الفروض", "Obligatory prayers")],
    ["TODAY", L("مهام اليوم", "Today's special")],
    ["SUNNAH", L("السنن والأذكار", "Sunnah & adhkar")],
    ["MINE", L("مهامي الخاصة", "My tasks")],
  ];

  return (
    <div className="page tasks-page">
      <PageHeader
        title={L("مهامي اليومية", "Daily tasks")}
        subtitle={L("الفروض والسنن والأذكار والورد — يوميًا", "Prayers, sunnah, adhkar and Quran — every day")}
        actions={<button className="btn btn-ghost" onClick={() => setCustomize(true)}><Gear size={18} /> {L("تخصيص", "Customize")}</button>}
      />

      <div className="tk-hero">
        <div className="tk-hero-text">
          <h2>{(isToday ? L("اليوم · ", "Today · ") : "") + (ar ? DAYS_AR : DAYS_EN)[day.getDay()]}</h2>
          <div className="tk-hero-date">{hijriText}</div>
          <p>
            {list.length > 0 && done === list.length ? L("ما شاء الله! أتممت مهام اليوم 🌿", "MashaAllah! All done today 🌿")
              : r >= 0.5 ? L("أحسنت، واصل — بقي القليل", "Well done — keep going")
              : done > 0 ? L("بداية مباركة، استمر", "A blessed start, keep going")
              : L("«أحبّ الأعمال إلى الله أدومها وإن قلّ»", "\"The most beloved deeds to Allah are the most consistent, even if small\"")}
          </p>
          {st > 0 && (
            <span className="tk-streak">🔥 {ar ? "الصلوات الخمس: " + (st === 1 ? "يوم واحد" : st === 2 ? "يومان متتاليان" : st <= 10 ? `${st} أيام متتالية` : `${st} يومًا متتاليًا`) : `${st}-day five-prayer streak`}</span>
          )}
        </div>
        <Ring value={r} size={104} stroke={10} gold>
          <strong>{Math.round(r * 100)}%</strong>
          <span>{done}/{list.length}</span>
        </Ring>
      </div>

      <div className="tk-week">
        {Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((d) => {
          const rr = ratio(d);
          const sel = isoDay(d) === isoDay(day);
          return (
            <button key={isoDay(d)} className={`tk-day ${sel ? "sel" : ""}`} onClick={() => setDay(d)}>
              <span className="tk-day-name">{(ar ? DAYS_AR : DAYS_EN)[d.getDay()].replace(/^ال/, "").slice(0, 3)}</span>
              <Ring value={rr} size={34} stroke={3.5}><span className={rr >= 1 ? "tk-full" : ""}>{d.getDate()}</span></Ring>
            </button>
          );
        })}
      </div>

      {note && <div className="tk-note">🔔 {note}</div>}

      {groups.map(([g, title]) => {
        const rows = ordered(list.filter((t) => t.group === g), m, tdata, day, now);
        if (!rows.length && g !== "MINE") return null;
        const gDone = rows.filter((t) => (m[t.id] ?? 0) >= target(t)).length;
        return (
          <section key={g} className="tk-group">
            <div className="tk-group-head">
              <h3>{title}</h3>
              {rows.length > 0 && <span className={gDone === rows.length ? "tk-count ok" : "tk-count"}>{gDone}/{rows.length}</span>}
            </div>
            {rows.map((t) => {
              const c = m[t.id] ?? 0;
              const isDone = c >= target(t);
              const time = t.prayer ? times.data?.times[t.prayer as keyof NonNullable<typeof times.data>["times"]]?.local : undefined;
              const hint = ar ? t.hintAr : t.hintEn;
              const st = timeState(t, tdata, day, now);
              const locked = st === "locked" && !isDone;
              const passed = st === "passed" && !isDone;
              const startAt = locked ? hhmm(windowOf(t, tdata, day)![0]) : null;
              const status = locked ? `🔒 ${L("يبدأ", "Starts")} ${startAt}` : passed && t.group !== "FARD" ? L("فات وقتها اليوم", "Its time has passed today") : null;
              return (
                <div key={t.id} className={`tk-row ${isDone ? "done" : ""} ${t.group === "TODAY" ? "today" : ""} ${locked || passed ? "dim" : ""}`}>
                  <button className="tk-main" aria-pressed={isDone} aria-disabled={locked} onClick={() => {
                    if (locked) setToast(ar ? `لم يحن وقت «${t.ar}» بعد — يبدأ ${startAt}` : `It's not time for ${t.en} yet — starts at ${startAt}`);
                    else tap(day, t);
                  }}>
                    <span className="tk-check">{isDone && <CheckCircle weight="fill" size={30} />}</span>
                    <span className="tk-emoji" aria-hidden>{t.emoji}</span>
                    <span className="tk-body">
                      <span className="tk-title">
                        <span className={isDone && target(t) <= 1 ? "strike" : ""}>{ar ? t.ar : t.en}</span>
                        {t.id === "sunrise" || (t.group === "SUNNAH" && t.prayer) ? <span className="tk-badge gold">{L("سنة", "Sunnah")}</span> : t.fixed ? <span className="tk-badge">{L("فرض", "Fard")}</span> : null}
                      </span>
                      {(hint || time || status) && <span className="tk-hint">{[status, locked ? null : time, hint].filter(Boolean).join(" · ")}</span>}
                      {target(t) > 1 && (
                        <span className="tk-progress">
                          <span className="tk-bar"><span style={{ width: `${(c / target(t)) * 100}%` }} /></span>
                          <b>{c} / {target(t)}</b>
                        </span>
                      )}
                    </span>
                  </button>
                  <span className="tk-actions">
                    {t.link && <button className="btn-link small" onClick={() => open(t)}>{L("افتح", "Open")}</button>}
                    {target(t) > 1 && c > 0 && <button className="icon-btn" title={L("تصفير", "Reset")} onClick={() => setCount(day, t, 0)}><ArrowCounterClockwise size={16} /></button>}
                    {t.group === "MINE" && <button className="icon-btn" title={L("حذف", "Delete")} onClick={() => { if (confirm(L("حذف هذه المهمة؟", "Delete this task?"))) removeCustom(t.id); }}><Trash size={16} /></button>}
                    {t.group === "SUNNAH" && <button className="icon-btn" title={L("إزالة من القائمة", "Remove from the list")} onClick={() => setOn(t.id, false)}>×</button>}
                  </span>
                </div>
              );
            })}
            {g === "MINE" && (
              <form className="tk-add" onSubmit={(e) => { e.preventDefault(); addCustom(newTask); setNewTask(""); }}>
                <input value={newTask} maxLength={80} onChange={(e) => setNewTask(e.target.value)} placeholder={L("أضف مهمة خاصة… مثال: حفظ ٥ آيات", "Add your own task… e.g. memorise 5 ayahs")} />
                <button className="btn" disabled={!newTask.trim()}><Plus size={16} /> {L("إضافة", "Add")}</button>
              </form>
            )}
          </section>
        );
      })}

      {toast && <div className="tk-toast" role="status">{toast}</div>}
      <p className="small muted center mt">{L("الفروض ثابتة لا تُحذف · تُحفظ مهامك في هذا المتصفح", "Obligatory prayers are fixed · your tasks are saved in this browser")}</p>

      {customize && (
        <div className="modal-backdrop" onClick={() => setCustomize(false)}>
          <div className="modal card tk-modal" onClick={(e) => e.stopPropagation()}>
            <h3>{L("تخصيص المهام", "Customize tasks")}</h3>
            <p className="small muted">{L("الصلوات الخمس فروض أساسية ولا يمكن إزالتها. اختر ما يناسبك من السنن والأذكار:", "The five obligatory prayers are fixed. Choose the sunnah and adhkar you want:")}</p>
            <div className="tk-switches">
              {SUGGESTED.map((s) => (
                <label key={s.id} className="tk-switch">
                  <span className="tk-emoji">{s.emoji}</span>
                  <span className="tk-body"><b>{ar ? s.ar : s.en}</b><span className="tk-hint">{ar ? s.hintAr : s.hintEn}</span></span>
                  <input type="checkbox" checked={isOn(s.id)} onChange={(e) => setOn(s.id, e.target.checked)} />
                </label>
              ))}
            </div>
            <div className="row end mt"><button className="btn" onClick={() => setCustomize(false)}>{L("تم", "Done")}</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Compact card for the home sidebar. */
export function DailyTasksCard() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const v = useTasksVersion();
  const today = useMemo(() => new Date(), []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const list = useMemo(() => forDay(today), [v]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const m = useMemo(() => counts(today), [v]);
  const done = list.filter((t) => (m[t.id] ?? 0) >= target(t)).length;
  const times = usePrayerTimes(prayerParams({ city: savedCity(), coords: savedCoords(), madhab: savedMadhab(), lang }));
  const now = useNow();
  const next = nextTask(list, m, times.data, now);
  return (
    <Link to="/tasks" className="card tk-card">
      <Ring value={list.length ? done / list.length : 0} size={52} stroke={5}><b>{done}/{list.length}</b></Ring>
      <div>
        <h3>✅ {ar ? "مهامي اليومية" : "Daily tasks"}</h3>
        <p className="small">{next ? (ar ? "التالي: " : "Next: ") + (ar ? next.task.ar : next.task.en) + (next.time ? ` · ${next.time}` : "") : ar ? "أتممت مهام اليوم، ما شاء الله 🌿" : "All done today, MashaAllah 🌿"}</p>
      </div>
    </Link>
  );
}

interface Zikr { id: number; ar: string; en: string; count: number }

/** All the daily remembrances, with a tap counter. */
export function AzkarPage() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const q = useQuery({ queryKey: ["daily"], queryFn: () => api<{ zikr: Zikr; azkar: Zikr[] }>("/utilities/daily"), staleTime: 60 * 60_000 });
  const [done, setDone] = useState<Record<number, number>>({});
  return (
    <div className="page">
      <PageHeader title={ar ? "الأذكار والأدعية" : "Adhkar & supplications"} subtitle={ar ? "من القرآن والسنة الصحيحة (حصن المسلم) — اضغط للعدّ" : "From the Quran and authentic Sunnah (Hisn al-Muslim) — tap to count"} />
      {q.isLoading && <Spinner />}
      <div className="stack">
        {q.data?.azkar.map((z) => {
          const c = done[z.id] ?? 0;
          const full = c >= z.count;
          return (
            <button key={z.id} className={`card azkar-item ${full ? "done" : ""}`} onClick={() => setDone((d) => ({ ...d, [z.id]: Math.min(z.count, c + 1) }))}>
              <p className="quran-font azkar-ar" dir="rtl" lang="ar">{z.ar}</p>
              {!ar && <p className="small muted">{z.en}</p>}
              <span className="row between">
                <span className="small muted">{ar ? `${z.count} مرة` : `${z.count}×`}</span>
                <span className={`tk-badge ${full ? "" : "gold"}`}>{full ? "✓" : `${c} / ${z.count}`}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * The Muslim's daily tasks (same list and rules as the app): the five obligatory prayers + the sunrise prayer
 * (fixed), sunnah & adhkar suggestions the member switches on/off, tasks of the day (Friday's Al-Kahf, fasting
 * days, Ramadan…) and the member's own tasks. Kept in this browser.
 */
import { useSyncExternalStore } from "react";

export type TaskGroup = "FARD" | "SUNNAH" | "TODAY" | "MINE";
export type TaskLink = "azkar" | "quran" | "kahf" | "mulk" | null;

export interface DayTask {
  id: string; ar: string; en: string; group: TaskGroup; emoji: string;
  hintAr?: string; hintEn?: string; target?: number; fixed?: boolean; defaultOn?: boolean; link?: TaskLink; prayer?: string;
  /** When it belongs in the day (none = any time): from a prayer time (+ minutes) until another ("eod" = midnight). */
  window?: { from: string; fromMin?: number; to: string };
}

export type TimeState = "anytime" | "locked" | "open" | "passed";

export const FARD: DayTask[] = [
  { id: "fajr", ar: "صلاة الفجر", en: "Fajr prayer", group: "FARD", emoji: "🌅", hintAr: "ركعتان", hintEn: "2 rak'ahs", fixed: true, prayer: "fajr", window: { from: "fajr", to: "sunrise" } },
  { id: "dhuhr", ar: "صلاة الظهر", en: "Dhuhr prayer", group: "FARD", emoji: "🕛", hintAr: "أربع ركعات", hintEn: "4 rak'ahs", fixed: true, prayer: "dhuhr", window: { from: "dhuhr", to: "asr" } },
  { id: "asr", ar: "صلاة العصر", en: "Asr prayer", group: "FARD", emoji: "🌤️", hintAr: "أربع ركعات", hintEn: "4 rak'ahs", fixed: true, prayer: "asr", window: { from: "asr", to: "maghrib" } },
  { id: "maghrib", ar: "صلاة المغرب", en: "Maghrib prayer", group: "FARD", emoji: "🌇", hintAr: "ثلاث ركعات", hintEn: "3 rak'ahs", fixed: true, prayer: "maghrib", window: { from: "maghrib", to: "isha" } },
  { id: "isha", ar: "صلاة العشاء", en: "Isha prayer", group: "FARD", emoji: "🌙", hintAr: "أربع ركعات", hintEn: "4 rak'ahs", fixed: true, prayer: "isha", window: { from: "isha", to: "eod" } },
];
export const FIVE = ["fajr", "dhuhr", "asr", "maghrib", "isha"];

export const SUGGESTED: DayTask[] = [
  { id: "sunrise", ar: "صلاة الشروق (الضحى)", en: "Sunrise (Duha) prayer", group: "SUNNAH", emoji: "☀️", hintAr: "بعد الشروق بربع ساعة · ركعتان أو أكثر", hintEn: "15 min after sunrise · 2+ rak'ahs", prayer: "sunrise", window: { from: "sunrise", fromMin: 15, to: "dhuhr" } },
  { id: "morning", ar: "أذكار الصباح", en: "Morning adhkar", group: "SUNNAH", emoji: "🌄", hintAr: "بعد الفجر — وأفضلها قبل الشروق", hintEn: "After Fajr — best before sunrise", link: "azkar", window: { from: "fajr", to: "dhuhr" } },
  { id: "evening", ar: "أذكار المساء", en: "Evening adhkar", group: "SUNNAH", emoji: "🌆", hintAr: "بعد العصر — وأفضلها قبل المغرب", hintEn: "After Asr — best before Maghrib", link: "azkar", window: { from: "asr", to: "isha" } },
  { id: "istighfar", ar: "الاستغفار ١٠٠ مرة", en: "Istighfar ×100", group: "SUNNAH", emoji: "🤲", hintAr: "«أستغفر الله وأتوب إليه»", hintEn: "\"Astaghfirullah wa atubu ilayh\"", target: 100 },
  { id: "wird", ar: "الورد القرآني", en: "Daily Quran wird", group: "SUNNAH", emoji: "📖", hintAr: "ولو صفحة واحدة كل يوم", hintEn: "Even one page a day", link: "quran" },
  { id: "parents", ar: "برّ الوالدين", en: "Honour your parents", group: "SUNNAH", emoji: "🤍", hintAr: "إن كانا حيّين فبرّهما وصِلهما، وإن توفّاهما الله فادعُ لهما بالرحمة", hintEn: "If alive, be good to them; if Allah has taken them, pray for His mercy on them" },
  { id: "rawatib", ar: "السنن الرواتب", en: "Sunnah prayers (rawatib)", group: "SUNNAH", emoji: "🕌", hintAr: "١٢ ركعة: ٢ قبل الفجر، ٤ قبل الظهر و٢ بعده، ٢ بعد المغرب، ٢ بعد العشاء", hintEn: "12 rak'ahs: 2 before Fajr, 4 before & 2 after Dhuhr, 2 after Maghrib, 2 after Isha" },
  { id: "tasbih", ar: "التسبيح بعد الصلوات", en: "Tasbih after prayers", group: "SUNNAH", emoji: "📿", hintAr: "سبحان الله ٣٣ · الحمد لله ٣٣ · الله أكبر ٣٤", hintEn: "SubhanAllah 33 · Alhamdulillah 33 · Allahu akbar 34" },
  { id: "salawat", ar: "الصلاة على النبي ﷺ ١٠٠ مرة", en: "Salawat on the Prophet ﷺ ×100", group: "SUNNAH", emoji: "💚", hintAr: "«اللهم صلِّ وسلم على نبينا محمد»", hintEn: "\"Allahumma salli wa sallim 'ala nabiyyina Muhammad\"", target: 100 },
  { id: "witr", ar: "صلاة الوتر", en: "Witr prayer", group: "SUNNAH", emoji: "✨", hintAr: "بعد العشاء — ختام صلاة الليل", hintEn: "After Isha — to close the night prayer", window: { from: "isha", to: "eod" } },
  { id: "mulk", ar: "سورة الملك قبل النوم", en: "Surat Al-Mulk before sleep", group: "SUNNAH", emoji: "🌌", hintAr: "المنجية من عذاب القبر", hintEn: "The protector from the grave's punishment", defaultOn: false, link: "mulk", window: { from: "isha", to: "eod" } },
  { id: "sleep", ar: "أذكار النوم", en: "Bedtime adhkar", group: "SUNNAH", emoji: "😴", hintAr: "آية الكرسي والمعوذات", hintEn: "Ayat al-Kursi and the Mu'awwidhat", defaultOn: false, link: "azkar", window: { from: "isha", to: "eod" } },
  { id: "qiyam", ar: "قيام الليل", en: "Night prayer (Qiyam)", group: "SUNNAH", emoji: "🌠", hintAr: "ولو ركعتين في الثلث الأخير", hintEn: "Even two rak'ahs in the last third", defaultOn: false, window: { from: "isha", to: "eod" } },
  { id: "sadaqa", ar: "صدقة اليوم", en: "Today's charity", group: "SUNNAH", emoji: "🎁", hintAr: "ولو بشق تمرة", hintEn: "Even half a date", defaultOn: false },
];

// ---------------------------------------------------------------- storage (with change notifications)

const P = "tilawa.tasks.";
let version = 0;
const listeners = new Set<() => void>();
const get = (k: string) => { try { return localStorage.getItem(P + k); } catch { return null; } };
const set = (k: string, v: string | null) => {
  try { if (v == null) localStorage.removeItem(P + k); else localStorage.setItem(P + k, v); } catch { /* private mode */ }
  version++; listeners.forEach((l) => l());
};
/** Re-renders on every change (also from another tab). */
export function useTasksVersion() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      const onStorage = (e: StorageEvent) => { if (e.key?.startsWith(P)) { version++; cb(); } };
      window.addEventListener("storage", onStorage);
      return () => { listeners.delete(cb); window.removeEventListener("storage", onStorage); };
    },
    () => version,
  );
}

// ---------------------------------------------------------------- calendar

export const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

/** Hijri day/month (Umm al-Qura, as on the server). */
export function hijri(d: Date): { day: number; month: number } {
  try {
    const parts = new Intl.DateTimeFormat("en-US-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "numeric" }).formatToParts(d);
    return { day: Number(parts.find((p) => p.type === "day")?.value), month: Number(parts.find((p) => p.type === "month")?.value) };
  } catch { return { day: 0, month: 0 }; }
}

export function special(d: Date): DayTask[] {
  const { day: hd, month: hm } = hijri(d);
  const dow = d.getDay(); // 0 Sun … 5 Fri
  const out: DayTask[] = [];
  if (hm === 9) {
    out.push({ id: "ramadan", ar: "صيام رمضان", en: "Ramadan fast", group: "TODAY", emoji: "🌙", hintAr: "فريضة", hintEn: "Obligatory", fixed: true });
    out.push({ id: "taraweeh", ar: "صلاة التراويح", en: "Taraweeh prayer", group: "TODAY", emoji: "🕌", hintAr: "قيام رمضان", hintEn: "Ramadan night prayer", window: { from: "isha", to: "eod" } });
  }
  if (dow === 5) {
    out.push({ id: "kahf", ar: "قراءة سورة الكهف", en: "Read Surat Al-Kahf", group: "TODAY", emoji: "🕋", hintAr: "نورٌ ما بين الجمعتين", hintEn: "A light between the two Fridays", link: "kahf" });
    out.push({ id: "jumuah", ar: "صلاة الجمعة والتبكير إليها", en: "Jumu'ah — go early", group: "TODAY", emoji: "🕌", hintAr: "والغسل والطيب", hintEn: "With ghusl and perfume", window: { from: "dhuhr", to: "asr" } });
    out.push({ id: "fridaySalawat", ar: "الإكثار من الصلاة على النبي ﷺ", en: "Plenty of salawat on the Prophet ﷺ", group: "TODAY", emoji: "💚", hintAr: "يوم الجمعة", hintEn: "On Friday" });
    out.push({ id: "fridayDua", ar: "الدعاء في ساعة الإجابة", en: "Du'a in the hour of answer", group: "TODAY", emoji: "🤲", hintAr: "آخر ساعة بعد العصر", hintEn: "The last hour after Asr", window: { from: "asr", to: "maghrib" } });
  }
  if (hm !== 9) {
    if (hm === 12 && hd === 9) out.push({ id: "arafah", ar: "صيام يوم عرفة", en: "Fast the Day of Arafah", group: "TODAY", emoji: "⛰️", hintAr: "يكفّر سنتين", hintEn: "Expiates two years" });
    else if (hm === 1 && hd === 10) out.push({ id: "ashura", ar: "صيام يوم عاشوراء", en: "Fast the Day of Ashura", group: "TODAY", emoji: "🌊", hintAr: "يكفّر سنة ماضية", hintEn: "Expiates the past year" });
    else if (hm === 1 && hd === 9) out.push({ id: "tasua", ar: "صيام تاسوعاء", en: "Fast the 9th of Muharram", group: "TODAY", emoji: "🌊", hintAr: "مع عاشوراء", hintEn: "With Ashura" });
    else if (hm === 12 && hd === 10) { /* Eid: no fasting */ }
    else if (hd >= 13 && hd <= 15) out.push({ id: "white", ar: "صيام الأيام البيض", en: "Fast the White Days", group: "TODAY", emoji: "🌕", hintAr: `${hd} من الشهر الهجري`, hintEn: `Day ${hd} of the Hijri month` });
    else if (dow === 1) out.push({ id: "monday", ar: "صيام الاثنين", en: "Monday fast", group: "TODAY", emoji: "🌿", hintAr: "سنة", hintEn: "Sunnah" });
    else if (dow === 4) out.push({ id: "thursday", ar: "صيام الخميس", en: "Thursday fast", group: "TODAY", emoji: "🌿", hintAr: "سنة", hintEn: "Sunnah" });
    if (hm === 12 && hd >= 1 && hd <= 10) out.push({ id: "dhulhijjah", ar: "التكبير والعمل الصالح في العشر", en: "Takbir & good deeds in the ten days", group: "TODAY", emoji: "🕋", hintAr: "أفضل أيام الدنيا", hintEn: "The best days of the year" });
  }
  return out;
}

export function tomorrowNote(today: Date, ar: boolean): string | null {
  const t = addDays(today, 1);
  const { day: hd, month: hm } = hijri(t);
  const dow = t.getDay();
  if (hm === 9 && hd === 1) return ar ? "غدًا أول رمضان — انوِ الصيام 🌙" : "Tomorrow is the 1st of Ramadan — intend to fast 🌙";
  if (hm === 9) return null;
  if (hm === 12 && hd === 9) return ar ? "غدًا يوم عرفة — صيامه يكفّر سنتين" : "Tomorrow is Arafah — fasting it expiates two years";
  if (hm === 1 && hd === 10) return ar ? "غدًا عاشوراء — يُستحب صيامه" : "Tomorrow is Ashura — fasting is recommended";
  if (hd >= 13 && hd <= 15) return ar ? "غدًا من الأيام البيض — يُستحب صيامه" : "Tomorrow is one of the White Days — fasting is recommended";
  if (dow === 1) return ar ? "غدًا الاثنين — يُستحب صيامه" : "Tomorrow is Monday — a sunnah fast";
  if (dow === 4) return ar ? "غدًا الخميس — يُستحب صيامه" : "Tomorrow is Thursday — a sunnah fast";
  if (dow === 5) return ar ? "غدًا الجمعة — لا تنسَ سورة الكهف" : "Tomorrow is Friday — don't forget Al-Kahf";
  return null;
}

// ---------------------------------------------------------------- lists

const ids = (k: string) => new Set((get(k) ?? "").split(",").filter(Boolean));

export function enabledSuggestions(): DayTask[] {
  const on = ids("on"), off = ids("off");
  return SUGGESTED.filter((t) => (t.defaultOn !== false && !off.has(t.id)) || on.has(t.id));
}
export const isOn = (id: string) => enabledSuggestions().some((t) => t.id === id);
export function setOn(id: string, value: boolean) {
  const on = ids("on"), off = ids("off");
  if (value) { on.add(id); off.delete(id); } else { off.add(id); on.delete(id); }
  set("off", [...off].join(",")); set("on", [...on].join(","));
}

export interface CustomTask { id: string; title: string }
export function custom(): CustomTask[] { try { return JSON.parse(get("custom") ?? "[]"); } catch { return []; } }
export function addCustom(title: string) {
  const t = title.trim().slice(0, 80);
  if (!t) return;
  set("custom", JSON.stringify([...custom(), { id: `c${Date.now()}`, title: t }]));
}
export const removeCustom = (id: string) => set("custom", JSON.stringify(custom().filter((c) => c.id !== id)));

export const forDay = (d: Date): DayTask[] => [
  ...FARD, ...enabledSuggestions(), ...special(d),
  ...custom().map((c): DayTask => ({ id: c.id, ar: c.title, en: c.title, group: "MINE", emoji: "📌" })),
];

// ---------------------------------------------------------------- progress

export function counts(d: Date): Record<string, number> { try { return JSON.parse(get(`day.${isoDay(d)}`) ?? "{}"); } catch { return {}; } }
const save = (d: Date, m: Record<string, number>) =>
  set(`day.${isoDay(d)}`, JSON.stringify(Object.fromEntries(Object.entries(m).filter(([, v]) => v > 0))));
export const target = (t: DayTask) => t.target ?? 1;

/** A check task flips; a counter task adds one (up to its target). */
export function tap(d: Date, t: DayTask) {
  const m = counts(d); const c = m[t.id] ?? 0;
  m[t.id] = target(t) <= 1 ? (c >= 1 ? 0 : 1) : Math.min(target(t), c + 1);
  save(d, m);
}
export function setCount(d: Date, t: DayTask, v: number) { const m = counts(d); m[t.id] = Math.max(0, Math.min(target(t), v)); save(d, m); }

/** Days in a row with all five obligatory prayers ticked (today counts once complete). */
export function streak(today: Date): number {
  const full = (d: Date) => { const m = counts(d); return FIVE.every((k) => (m[k] ?? 0) >= 1); };
  let d = full(today) ? today : addDays(today, -1);
  let n = 0;
  while (n < 3650 && full(d)) { n++; d = addDays(d, -1); }
  return n;
}

export function ratio(d: Date): number {
  const list = forDay(d); if (!list.length) return 0;
  const m = counts(d);
  return list.filter((t) => (m[t.id] ?? 0) >= target(t)).length / list.length;
}

// ---------------------------------------------------------------- time of day

export type PrayerTimesLike = { times: Record<string, { iso: string; local: string }> };

/** Start/end (ms) of a task's window today; null = any time or unknown times. */
export function windowOf(t: DayTask, times: PrayerTimesLike | undefined, day: Date): [number, number] | null {
  if (!t.window || !times) return null;
  const at = (k: string) => (k === "eod" ? new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1).getTime() : Date.parse(times.times[k]?.iso ?? ""));
  const from = at(t.window.from) + (t.window.fromMin ?? 0) * 60_000;
  const to = at(t.window.to);
  return Number.isFinite(from) && Number.isFinite(to) ? [from, to] : null;
}

/** Only today has a "now": earlier days are open for catching up. */
export function timeState(t: DayTask, times: PrayerTimesLike | undefined, day: Date, now: number): TimeState {
  if (isoDay(day) !== isoDay(new Date(now))) return "anytime";
  const w = windowOf(t, times, day);
  if (!w) return "anytime";
  return now < w[0] ? "locked" : now < w[1] ? "open" : "passed";
}

/** What's due now first, then later today (by time), then any-time, then done/passed. Prayers keep their order. */
export function ordered(list: DayTask[], m: Record<string, number>, times: PrayerTimesLike | undefined, day: Date, now: number): DayTask[] {
  if (isoDay(day) !== isoDay(new Date(now))) return list;
  const rank = (t: DayTask): [number, number] => {
    const w = windowOf(t, times, day);
    if (t.group === "FARD") return [0, w?.[0] ?? 0];
    if ((m[t.id] ?? 0) >= target(t)) return [4, 0];
    if (!w) return [2, 0];
    const st = timeState(t, times, day, now);
    return st === "open" ? [0, w[1]] : st === "locked" ? [1, w[0]] : [3, w[0]];
  };
  return [...list].sort((a, b) => { const x = rank(a), y = rank(b); return x[0] - y[0] || x[1] - y[1]; });
}

/**
 * Next, by the time of day: the current prayer if not prayed; else a task whose time is now (soonest to end);
 * else the coming prayer (with its time); else an undone any-time task. Passed tasks are never "next".
 */
export function nextTask(list: DayTask[], m: Record<string, number>, times: PrayerTimesLike | undefined, now: number): { task: DayTask; time?: string } | null {
  const day = new Date(now);
  const undone = (t: DayTask) => (m[t.id] ?? 0) < target(t);
  if (!times) { const f = list.find(undone); return f ? { task: f } : null; }
  const st = (t: DayTask) => timeState(t, times, day, now);
  const cur = list.find((t) => t.group === "FARD" && undone(t) && st(t) === "open");
  if (cur) return { task: cur };
  const open = list.filter((t) => t.group !== "FARD" && undone(t) && st(t) === "open").sort((a, b) => windowOf(a, times, day)![1] - windowOf(b, times, day)![1])[0];
  if (open) return { task: open };
  const coming = list.filter((t) => t.window && undone(t) && st(t) === "locked" && (t.group === "FARD" || t.prayer)).sort((a, b) => windowOf(a, times, day)![0] - windowOf(b, times, day)![0])[0];
  if (coming) return { task: coming, time: coming.prayer ? times.times[coming.prayer]?.local : undefined };
  const any = list.find((t) => !t.window && undone(t));
  return any ? { task: any } : null;
}

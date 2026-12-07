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
}

export const FARD: DayTask[] = [
  { id: "fajr", ar: "صلاة الفجر", en: "Fajr prayer", group: "FARD", emoji: "🌅", hintAr: "ركعتان", hintEn: "2 rak'ahs", fixed: true, prayer: "fajr" },
  { id: "sunrise", ar: "صلاة الشروق (الضحى)", en: "Sunrise (Duha) prayer", group: "FARD", emoji: "☀️", hintAr: "بعد الشروق بربع ساعة · ركعتان أو أكثر", hintEn: "15 min after sunrise · 2+ rak'ahs", fixed: true, prayer: "sunrise" },
  { id: "dhuhr", ar: "صلاة الظهر", en: "Dhuhr prayer", group: "FARD", emoji: "🕛", hintAr: "أربع ركعات", hintEn: "4 rak'ahs", fixed: true, prayer: "dhuhr" },
  { id: "asr", ar: "صلاة العصر", en: "Asr prayer", group: "FARD", emoji: "🌤️", hintAr: "أربع ركعات", hintEn: "4 rak'ahs", fixed: true, prayer: "asr" },
  { id: "maghrib", ar: "صلاة المغرب", en: "Maghrib prayer", group: "FARD", emoji: "🌇", hintAr: "ثلاث ركعات", hintEn: "3 rak'ahs", fixed: true, prayer: "maghrib" },
  { id: "isha", ar: "صلاة العشاء", en: "Isha prayer", group: "FARD", emoji: "🌙", hintAr: "أربع ركعات", hintEn: "4 rak'ahs", fixed: true, prayer: "isha" },
];
export const FIVE = ["fajr", "dhuhr", "asr", "maghrib", "isha"];

export const SUGGESTED: DayTask[] = [
  { id: "istighfar", ar: "الاستغفار ١٠٠ مرة", en: "Istighfar ×100", group: "SUNNAH", emoji: "🤲", hintAr: "«أستغفر الله وأتوب إليه»", hintEn: "\"Astaghfirullah wa atubu ilayh\"", target: 100 },
  { id: "morning", ar: "أذكار الصباح", en: "Morning adhkar", group: "SUNNAH", emoji: "🌄", hintAr: "من الفجر إلى الشروق", hintEn: "From Fajr to sunrise", link: "azkar" },
  { id: "evening", ar: "أذكار المساء", en: "Evening adhkar", group: "SUNNAH", emoji: "🌆", hintAr: "من العصر إلى المغرب", hintEn: "From Asr to Maghrib", link: "azkar" },
  { id: "wird", ar: "الورد القرآني", en: "Daily Quran wird", group: "SUNNAH", emoji: "📖", hintAr: "ولو صفحة واحدة كل يوم", hintEn: "Even one page a day", link: "quran" },
  { id: "rawatib", ar: "السنن الرواتب", en: "Sunnah prayers (rawatib)", group: "SUNNAH", emoji: "🕌", hintAr: "١٢ ركعة: ٢ قبل الفجر، ٤ قبل الظهر و٢ بعده، ٢ بعد المغرب، ٢ بعد العشاء", hintEn: "12 rak'ahs: 2 before Fajr, 4 before & 2 after Dhuhr, 2 after Maghrib, 2 after Isha" },
  { id: "witr", ar: "صلاة الوتر", en: "Witr prayer", group: "SUNNAH", emoji: "✨", hintAr: "ختام صلاة الليل", hintEn: "To close the night prayer" },
  { id: "tasbih", ar: "التسبيح بعد الصلوات", en: "Tasbih after prayers", group: "SUNNAH", emoji: "📿", hintAr: "سبحان الله ٣٣ · الحمد لله ٣٣ · الله أكبر ٣٤", hintEn: "SubhanAllah 33 · Alhamdulillah 33 · Allahu akbar 34" },
  { id: "salawat", ar: "الصلاة على النبي ﷺ ١٠٠ مرة", en: "Salawat on the Prophet ﷺ ×100", group: "SUNNAH", emoji: "💚", hintAr: "«اللهم صلِّ وسلم على نبينا محمد»", hintEn: "\"Allahumma salli wa sallim 'ala nabiyyina Muhammad\"", target: 100 },
  { id: "mulk", ar: "سورة الملك قبل النوم", en: "Surat Al-Mulk before sleep", group: "SUNNAH", emoji: "🌌", hintAr: "المنجية من عذاب القبر", hintEn: "The protector from the grave's punishment", defaultOn: false, link: "mulk" },
  { id: "sleep", ar: "أذكار النوم", en: "Bedtime adhkar", group: "SUNNAH", emoji: "😴", hintAr: "آية الكرسي والمعوذات", hintEn: "Ayat al-Kursi and the Mu'awwidhat", defaultOn: false, link: "azkar" },
  { id: "qiyam", ar: "قيام الليل", en: "Night prayer (Qiyam)", group: "SUNNAH", emoji: "🌠", hintAr: "ولو ركعتين في الثلث الأخير", hintEn: "Even two rak'ahs in the last third", defaultOn: false },
  { id: "sadaqa", ar: "صدقة اليوم", en: "Today's charity", group: "SUNNAH", emoji: "🎁", hintAr: "ولو بشق تمرة", hintEn: "Even half a date", defaultOn: false },
  { id: "parents", ar: "بر الوالدين وصلة الرحم", en: "Kindness to parents & family", group: "SUNNAH", emoji: "👨‍👩‍👧", hintAr: "اتصال أو زيارة أو دعاء", hintEn: "A call, a visit or a prayer", defaultOn: false },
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
    out.push({ id: "taraweeh", ar: "صلاة التراويح", en: "Taraweeh prayer", group: "TODAY", emoji: "🕌", hintAr: "قيام رمضان", hintEn: "Ramadan night prayer" });
  }
  if (dow === 5) {
    out.push({ id: "kahf", ar: "قراءة سورة الكهف", en: "Read Surat Al-Kahf", group: "TODAY", emoji: "🕋", hintAr: "نورٌ ما بين الجمعتين", hintEn: "A light between the two Fridays", link: "kahf" });
    out.push({ id: "jumuah", ar: "صلاة الجمعة والتبكير إليها", en: "Jumu'ah — go early", group: "TODAY", emoji: "🕌", hintAr: "والغسل والطيب", hintEn: "With ghusl and perfume" });
    out.push({ id: "fridaySalawat", ar: "الإكثار من الصلاة على النبي ﷺ", en: "Plenty of salawat on the Prophet ﷺ", group: "TODAY", emoji: "💚", hintAr: "يوم الجمعة", hintEn: "On Friday" });
    out.push({ id: "fridayDua", ar: "الدعاء في ساعة الإجابة", en: "Du'a in the hour of answer", group: "TODAY", emoji: "🤲", hintAr: "آخر ساعة بعد العصر", hintEn: "The last hour after Asr" });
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

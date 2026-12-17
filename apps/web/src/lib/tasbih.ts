/**
 * The tasbih rules — the same as the app's TasbihEngine (apps/mobile/shared/.../data/Tasbih.kt):
 * each remembrance has a target; a round that reaches it stays complete until the next tap, which
 * starts the next round (or the next step of the after-prayer program). Kept in this browser.
 */
export interface Dhikr { id: string; ar: string; en: string; target: number }

export interface TasbihState {
  cur: string;
  count: number;
  rounds: number;
  /** Step of the after-prayer program, -1 for a single remembrance. */
  seq: number;
  custom: Dhikr[];
  targets: Record<string, number>;
  day: string;
  today: number;
  total: number;
  per: Record<string, number>;
  days: Record<string, number>;
  vibrate: boolean;
  sound: boolean;
}

export type TasbihEvent = "count" | "round" | "step" | "program";

export const PRESETS: Dhikr[] = [
  { id: "subhan", ar: "سُبْحَانَ اللَّهِ", en: "SubhanAllah — Glory be to Allah", target: 33 },
  { id: "hamd", ar: "الْحَمْدُ لِلَّهِ", en: "Alhamdulillah — All praise is for Allah", target: 33 },
  { id: "takbir", ar: "اللَّهُ أَكْبَرُ", en: "Allahu Akbar — Allah is the Greatest", target: 33 },
  { id: "tahlil", ar: "لَا إِلَهَ إِلَّا اللَّهُ", en: "La ilaha illa Allah — None is worthy of worship but Allah", target: 100 },
  { id: "istighfar", ar: "أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ", en: "Astaghfirullah wa atubu ilayh — I seek Allah's forgiveness and repent to Him", target: 100 },
  { id: "salawat", ar: "اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ", en: "Allahumma salli wa sallim 'ala nabiyyina Muhammad ﷺ", target: 100 },
  { id: "subhan_bihamdihi", ar: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ", en: "SubhanAllahi wa bihamdihi — Glory and praise be to Allah", target: 100 },
  { id: "subhan_azim", ar: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ", en: "SubhanAllahi wa bihamdihi, SubhanAllahil-'Azim", target: 100 },
  { id: "baqiyat", ar: "سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ", en: "SubhanAllah, walhamdulillah, wa la ilaha illa Allah, wallahu Akbar", target: 100 },
  { id: "hawqala", ar: "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ", en: "La hawla wa la quwwata illa billah", target: 100 },
  { id: "tahlil_full", ar: "لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ", en: "La ilaha illa Allahu wahdahu la sharika lah, lahul-mulku wa lahul-hamd, wa huwa 'ala kulli shay'in qadir", target: 100 },
  { id: "yunus", ar: "لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ", en: "La ilaha illa anta subhanaka inni kuntu minaz-zalimin", target: 100 },
  { id: "hasbi", ar: "حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ، عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ", en: "Hasbiyallahu la ilaha illa huwa, 'alayhi tawakkaltu wa huwa Rabbul-'Arshil-'Azim", target: 7 },
  { id: "free", ar: "عدّاد حر", en: "Free count", target: 0 },
];

/** After the prayer (Sahih Muslim 597): 33 · 33 · 33, then "La ilaha illa Allahu wahdahu…" to complete the hundred. */
export const PROGRAM: Dhikr[] = ([["subhan", 33], ["hamd", 33], ["takbir", 33], ["tahlil_full", 1]] as const)
  .map(([id, n]) => ({ ...PRESETS.find((d) => d.id === id)!, target: n }));

const KEY = "tilawa.tasbih";

export const todayString = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const initial = (): TasbihState => ({
  cur: "subhan", count: 0, rounds: 0, seq: -1, custom: [], targets: {}, day: "", today: 0, total: 0, per: {}, days: {}, vibrate: true, sound: false,
});

export function load(): TasbihState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...initial(), ...JSON.parse(raw) };
  } catch { /* ignore */ }
  return initial();
}

export function save(s: TasbihState) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ }
}

export const all = (s: TasbihState): Dhikr[] =>
  [...PRESETS, ...s.custom].map((d) => (s.targets[d.id] !== undefined ? { ...d, target: s.targets[d.id] } : d));

export function current(s: TasbihState): Dhikr {
  if (s.seq >= 0 && PROGRAM[s.seq]) return PROGRAM[s.seq];
  return all(s).find((d) => d.id === s.cur) ?? PRESETS[0];
}

const rollDay = (s: TasbihState, today: string): TasbihState => (s.day === today ? s : { ...s, day: today, today: 0 });

function addTo(s: TasbihState, n: number): TasbihState {
  const days = { ...s.days, [s.day]: Math.max(0, (s.days[s.day] ?? 0) + n) };
  const keep = Object.keys(days).sort().slice(-60);
  return {
    ...s,
    today: Math.max(0, s.today + n),
    total: Math.max(0, s.total + n),
    per: { ...s.per, [s.cur]: Math.max(0, (s.per[s.cur] ?? 0) + n) },
    days: Object.fromEntries(keep.map((k) => [k, days[k]])),
  };
}

export function tap(state: TasbihState, today = todayString()): [TasbihState, TasbihEvent] {
  let s = rollDay(state, today);
  const target = current(s).target;
  if (target > 0 && s.count >= target) {
    if (s.seq >= 0) {
      const next = s.seq + 1 < PROGRAM.length ? s.seq + 1 : 0;
      s = { ...s, seq: next, cur: PROGRAM[next].id, count: 0 };
    } else s = { ...s, count: 0 };
  }
  s = addTo({ ...s, count: s.count + 1 }, 1);
  const t = current(s).target;
  if (t <= 0 || s.count !== t) return [s, "count"];
  if (s.seq < 0) return [{ ...s, rounds: s.rounds + 1 }, "round"];
  if (s.seq === PROGRAM.length - 1) return [{ ...s, rounds: s.rounds + 1 }, "program"];
  return [s, "step"];
}

export function undo(s: TasbihState): TasbihState {
  if (s.count <= 0) return s;
  const t = current(s).target;
  const wasDone = t > 0 && s.count === t && (s.seq < 0 || s.seq === PROGRAM.length - 1);
  return addTo({ ...s, count: s.count - 1, rounds: wasDone ? Math.max(0, s.rounds - 1) : s.rounds }, -1);
}

export const reset = (s: TasbihState): TasbihState =>
  s.seq >= 0 ? { ...s, seq: 0, cur: PROGRAM[0].id, count: 0, rounds: 0 } : { ...s, count: 0, rounds: 0 };

export const select = (s: TasbihState, id: string): TasbihState => ({ ...s, cur: id, seq: -1, count: 0, rounds: 0 });

export const startProgram = (s: TasbihState): TasbihState => ({ ...s, seq: 0, cur: PROGRAM[0].id, count: 0, rounds: 0 });

export function next(s: TasbihState): TasbihState {
  if (s.seq >= 0) {
    const n = (s.seq + 1) % PROGRAM.length;
    return { ...s, seq: n, cur: PROGRAM[n].id, count: 0 };
  }
  const list = all(s);
  const i = list.findIndex((d) => d.id === s.cur);
  return select(s, list[(i + 1) % list.length].id);
}

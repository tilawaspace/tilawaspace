import { useBackClose } from "../lib/useBackClose";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Gear, Plus, Trash } from "@phosphor-icons/react";
import { useI18n } from "../lib/i18n";
import { PageHeader } from "../components/ui";
import { askConfirm } from "../components/ConfirmDialog";
import { arabicDigits } from "../lib/quran";
import * as T from "../lib/tasbih";

/**
 * Tasbih (dhikr counter), the same as in the app: tap the circle — or press Space / Enter — to count.
 * Targets and rounds, the after-prayer tasbih (33·33·33·1) running by itself, your own remembrances,
 * and today / last 7 days / all-time totals. Kept in this browser.
 */
export function TasbihPage() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const L = (a: string, e: string) => (ar ? a : e);
  const num = (n: number) => (ar ? arabicDigits(n) : String(n));
  const [s, setS] = useState<T.TasbihState>(() => T.load());
  const [banner, setBanner] = useState<string | null>(null);
  const [picker, setPicker] = useState(false);
  const [settings, setSettings] = useState(false);
  useBackClose(settings, () => setSettings(false));
  const [pulse, setPulse] = useState(0);
  const audio = useRef<AudioContext | null>(null);

  const update = useCallback((next: T.TasbihState) => { setS(next); T.save(next); }, []);
  // Another tab counted: follow it.
  useEffect(() => {
    const on = (e: StorageEvent) => { if (e.key === "tilawa.tasbih") setS(T.load()); };
    window.addEventListener("storage", on);
    return () => window.removeEventListener("storage", on);
  }, []);

  const click = useCallback((strong: boolean) => {
    try {
      const ctx = audio.current ?? (audio.current = new AudioContext());
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.frequency.value = strong ? 660 : 1200; o.type = "sine";
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(strong ? 0.25 : 0.12, ctx.currentTime + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + (strong ? 0.35 : 0.05));
      o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + (strong ? 0.4 : 0.06));
    } catch { /* no sound */ }
  }, []);

  const count = useCallback(() => {
    setS((prev) => {
      const [n, e] = T.tap(prev);
      T.save(n);
      if (n.vibrate && "vibrate" in navigator) navigator.vibrate(e === "count" ? 12 : [60, 90, 160]);
      if (n.sound) click(e !== "count");
      const nextStep = T.PROGRAM[n.seq + 1];
      setBanner(
        e === "round" ? L(`✓ اكتملت الدورة ${num(n.rounds)} — اضغط للبدء من جديد`, `✓ Round ${n.rounds} complete — tap to start again`)
          : e === "step" ? L(`✓ أحسنت — التالي: ${nextStep?.ar ?? ""}`, `✓ Done — next: ${nextStep?.en.split(" —")[0] ?? ""}`)
            : e === "program" ? L("✓ تمّت أذكار ختام الصلاة — تقبّل الله منك", "✓ The after-prayer remembrance is complete — may Allah accept it")
              : null,
      );
      return n;
    });
    setPulse((p) => p + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ar, click]);

  // Space / Enter count (not while typing in a field or a dialog is open).
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (picker || settings || el.closest("input, textarea, select, [role=dialog]")) return;
      // On a focused button too: count instead of pressing it (default prevented, so no double count).
      if (e.code === "Space" || e.code === "Enter" || e.code === "NumpadEnter") { e.preventDefault(); if (!e.repeat) count(); }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [count, picker, settings]);

  const cur = T.current(s);
  const target = cur.target;
  const week = useMemo(() => {
    const out: Array<[string, number]> = [];
    for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = T.todayString(d); out.push([k, s.days[k] ?? 0]); }
    return out;
  }, [s.days]);
  const today = s.day === T.todayString() ? s.today : 0;
  const max = Math.max(1, ...week.map((w) => w[1]));
  // Days in a row with tasbih, up to today (today not counted yet doesn't break it).
  const streak = useMemo(() => {
    let n = 0;
    for (let i = 0; i < 60; i++) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const c = s.days[T.todayString(d)] ?? 0;
      if (c > 0) n++; else if (i > 0) break;
    }
    return n;
  }, [s.days]);
  const top = Object.entries(s.per).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const quick = ["subhan", "hamd", "takbir", "istighfar", "salawat", "tahlil"];

  return (
    <div className="tasbih-page">
      <PageHeader
        title={L("السبحة", "Tasbih")}
        subtitle={L("اضغط على الدائرة أو زر المسافة للتسبيح", "Tap the circle or press Space to count")}
        actions={<button type="button" className="btn-icon" onClick={() => setSettings(true)} aria-label={L("الإعدادات", "Settings")}><Gear size={20} /></button>}
      />

      <div className="tasbih-chips" role="tablist">
        <button type="button" className={`tasbih-chip ${s.seq >= 0 ? "on" : ""}`} onClick={() => { update(T.startProgram(s)); setBanner(null); }}>🕌 {L("بعد الصلاة", "After prayer")}</button>
        {T.all(s).filter((d) => quick.includes(d.id)).map((d) => (
          <button key={d.id} type="button" className={`tasbih-chip ${s.seq < 0 && s.cur === d.id ? "on" : ""}`} onClick={() => { update(T.select(s, d.id)); setBanner(null); }}>
            {ar ? d.ar : d.en.split(" —")[0]}
          </button>
        ))}
        <button type="button" className="tasbih-chip" onClick={() => setPicker(true)}>{L("المزيد…", "More…")}</button>
      </div>

      <button type="button" className="tasbih-dhikr" onClick={() => setPicker(true)}>
        {s.seq >= 0 && (
          <span className="tasbih-steps">
            <b>{L("أذكار ختام الصلاة", "After the prayer")}</b>
            {T.PROGRAM.map((_, i) => <i key={i} className={i < s.seq ? "done" : i === s.seq ? "cur" : ""} />)}
          </span>
        )}
        <span className="tasbih-ar" lang="ar">{cur.ar}</span>
        {!ar && cur.en !== cur.ar && <span className="muted small">{cur.en}</span>}
      </button>

      <div className="tasbih-stage">
        <button key={pulse} type="button" className="tasbih-ring" onClick={count} aria-label={L("سبّح", "Count")}>
          <Beads count={s.count} target={target} />
          <span className="tasbih-num">{num(s.count)}</span>
          <span className="tasbih-of">{target > 0 ? L(`من ${num(target)}`, `of ${target}`) : L("عدّ حر", "open count")}</span>
          {s.rounds > 0 && <span className="tasbih-rounds">{s.seq >= 0 ? L(`مرات الإتمام: ${num(s.rounds)}`, `Completed: ${s.rounds}`) : L(`الدورات: ${num(s.rounds)}`, `Rounds: ${s.rounds}`)}</span>}
        </button>
      </div>
      <p className={`tasbih-banner ${banner ? "on" : ""}`} aria-live="polite">{banner ?? L("اضغط على الدائرة للتسبيح", "Tap the circle to count")}</p>

      <div className="tasbih-actions">
        <button type="button" className="btn btn-sm" disabled={s.count <= 0} onClick={() => { update(T.undo(s)); setBanner(null); }}>↶ {L("تراجع", "Undo")}</button>
        <button
          type="button" className="btn btn-sm" disabled={s.count <= 0 && s.rounds <= 0}
          onClick={async () => { if (await askConfirm({ message: L("تصفير العدّاد؟ مجموعك اليومي والكلي يبقى كما هو.", "Reset the counter? Your daily and all-time totals stay."), danger: true })) { update(T.reset(T.load())); setBanner(null); } }}
        >⟲ {L("تصفير", "Reset")}</button>
        <button type="button" className="btn btn-sm" onClick={() => { update(T.next(s)); setBanner(null); }}>{L("التالي", "Next")} ›</button>
      </div>

      <aside className="tasbih-heart">
        <p>{L("ليكن تسبيحك من القلب: تدبّر ما تقول، واجعل العدّاد عونًا لك لا غاية.", "Let your tasbih come from the heart: reflect on what you say, and let the counter help you — not be the goal.")}</p>
        <p className="tasbih-ayah"><bdi dir="rtl" lang="ar">﴿أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ﴾</bdi> <small>{L("[الرعد: ٢٨]", "[Ar-Ra'd 13:28]")}</small></p>
      </aside>

      <section className="card tasbih-card">
        <div className="tasbih-card-head">
          <h3>{L("إحصاءاتك", "Your stats")}</h3>
          {streak > 0 && <span className="tasbih-streak">🔥 {L(`${num(streak)} ${streak === 1 ? "يوم" : streak <= 10 ? "أيام" : "يومًا"} متتالية`, `${streak}-day streak`)}</span>}
        </div>
        <div className="tasbih-totals">
          <div><b>{num(today)}</b><span>{L("اليوم", "Today")}</span></div>
          <div><b>{num(week.reduce((a, w) => a + w[1], 0))}</b><span>{L("آخر ٧ أيام", "Last 7 days")}</span></div>
          <div><b>{num(s.total)}</b><span>{L("المجموع", "All time")}</span></div>
        </div>
      </section>

      {week.some((w) => w[1] > 0) && (
        <section className="card tasbih-card">
          <h3>{L("هذا الأسبوع", "This week")}</h3>
          <div className="tasbih-week">
            {week.map(([d, n]) => {
              const date = new Date(`${d}T12:00:00`);
              const isToday = d === T.todayString();
              const alpha = n === 0 ? 0 : 0.25 + (0.75 * n) / max;
              const letter = (ar ? ["ح", "ن", "ث", "ر", "خ", "ج", "س"] : ["S", "M", "T", "W", "T", "F", "S"])[date.getDay()];
              return (
                <div key={d} className={`tasbih-day ${isToday ? "today" : ""}`} title={`${date.toLocaleDateString(ar ? "ar" : "en", { weekday: "long", day: "numeric", month: "long" })}: ${n}`}>
                  <small>{letter}</small>
                  <i style={n > 0 ? { background: `color-mix(in srgb, var(--brand) ${Math.round(alpha * 100)}%, transparent)`, color: alpha > 0.55 ? "#fff" : "var(--brand)" } : undefined}>
                    {n > 0 ? (n >= 1000 ? `${num(Math.floor(n / 1000))}k` : num(n)) : ""}
                  </i>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {top.length > 0 && (
        <section className="card tasbih-card">
          <h3>{L("الأكثر تسبيحًا", "Most said")}</h3>
          <ul className="tasbih-top">
            {top.map(([id, n]) => {
              const d = T.all(s).find((x) => x.id === id);
              return d ? (
                <li key={id}>
                  <div><span className="tasbih-top-ar" lang={ar ? "ar" : undefined}>{ar ? d.ar : d.en.split(" —")[0]}</span><b>{num(n)}</b></div>
                  <i><em style={{ width: `${(100 * n) / top[0][1]}%` }} /></i>
                </li>
              ) : null;
            })}
          </ul>
        </section>
      )}
      <p className="muted small tasbih-note">{L("📱 في تطبيق مجتمع تلاوة: ودجت «السبحة» للتسبيح من الشاشة الرئيسية مباشرة.", "📱 In the TilawaSpace app: a \"Tasbih\" home-screen widget to count straight from the home screen.")}</p>

      {picker && <Picker s={s} ar={ar} onChange={update} onClose={() => setPicker(false)} />}
      {settings && (
        <div className="modal-backdrop" onClick={() => setSettings(false)}>
          <div className="modal card" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h3>{L("إعدادات السبحة", "Tasbih settings")}</h3>
            <label className="row gap-sm"><input type="checkbox" checked={s.vibrate} onChange={(e) => update({ ...s, vibrate: e.target.checked })} /> {L("الاهتزاز مع كل تسبيحة (على الجوال)", "Vibrate on each count (phones)")}</label>
            <label className="row gap-sm"><input type="checkbox" checked={s.sound} onChange={(e) => update({ ...s, sound: e.target.checked })} /> {L("صوت نقرة خفيف", "A soft click sound")}</label>
            <div className="row" style={{ justifyContent: "flex-end" }}><button type="button" className="btn btn-primary btn-sm" onClick={() => setSettings(false)}>{L("تم", "Done")}</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

/** The bead ring (SVG): 33 beads that light up, and a gold arc to the target. */
function Beads({ count, target }: { count: number; target: number }) {
  const beads = target >= 1 && target <= 33 ? target : 33;
  const lit = target >= 1 && target <= 33 ? Math.min(count, target) : count === 0 ? 0 : ((count - 1) % beads) + 1;
  const progress = target > 0 ? Math.min(1, count / target) : 0;
  const R = 100, arcR = 80, beadR = Math.min(6.5, Math.max(3, 180 / beads)), ringR = R - beadR - 1;
  const c = 2 * Math.PI * arcR;
  return (
    <svg viewBox="-100 -100 200 200" className="tasbih-svg" aria-hidden="true">
      <defs>
        <radialGradient id="tasbih-disc" cx="50%" cy="25%" r="80%">
          <stop offset="0%" stopColor="#1a8a6b" /><stop offset="100%" stopColor="#073226" />
        </radialGradient>
      </defs>
      <circle r={72} fill="url(#tasbih-disc)" />
      <circle r={arcR} fill="none" stroke="var(--tasbih-track)" strokeWidth={4} />
      <circle r={arcR} fill="none" stroke="var(--gold)" strokeWidth={4} strokeLinecap="round" strokeDasharray={`${c * progress} ${c}`} transform="rotate(-90)" className="tasbih-arc" />
      {Array.from({ length: beads }, (_, i) => {
        const a = -Math.PI / 2 + (2 * Math.PI * i) / beads;
        const x = ringR * Math.cos(a), y = ringR * Math.sin(a);
        return (
          <g key={i}>
            <circle cx={x} cy={y} r={beadR} fill={i < lit ? "var(--gold)" : "var(--tasbih-track)"} />
            <circle cx={x - beadR * 0.3} cy={y - beadR * 0.3} r={beadR * 0.35} fill="#fff" opacity={i < lit ? 0.45 : 0.25} />
          </g>
        );
      })}
    </svg>
  );
}

function Picker({ s, ar, onChange, onClose }: { s: T.TasbihState; ar: boolean; onChange: (s: T.TasbihState) => void; onClose: () => void }) {
  useBackClose(true, onClose);
  const L = (a: string, e: string) => (ar ? a : e);
  const [text, setText] = useState("");
  const [n, setN] = useState("100");
  const [editing, setEditing] = useState<string | null>(null);
  const [val, setVal] = useState("");
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal card tasbih-picker" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h3>{L("اختر الذكر", "Choose a remembrance")}</h3>
        <button type="button" className={`tasbih-item ${s.seq >= 0 ? "on" : ""}`} onClick={() => { onChange(T.startProgram(s)); onClose(); }}>
          <span><b>🕌 {L("أذكار ختام الصلاة", "After the prayer")}</b><small className="muted">{L("سبحان الله ٣٣ · الحمد لله ٣٣ · الله أكبر ٣٣ · ثم تمام المئة", "SubhanAllah 33 · Alhamdulillah 33 · Allahu Akbar 33 · then the hundredth")}</small></span>
        </button>
        <div className="tasbih-list">
          {T.all(s).map((d) => (
            <div key={d.id} className={`tasbih-item ${s.seq < 0 && s.cur === d.id ? "on" : ""}`}>
              <button type="button" className="grow" onClick={() => { onChange(T.select(s, d.id)); onClose(); }}>
                <span className="tasbih-ar" lang="ar">{d.ar}</span>
                {!ar && d.en !== d.ar && <small className="muted">{d.en}</small>}
              </button>
              {editing === d.id ? (
                <span className="row gap-sm">
                  <input type="number" min={0} value={val} onChange={(e) => setVal(e.target.value)} style={{ width: 80 }} placeholder="∞" autoFocus />
                  <button type="button" className="btn btn-sm btn-primary" onClick={() => { onChange({ ...s, targets: { ...s.targets, [d.id]: Math.max(0, Math.min(100000, Number(val) || 0)) } }); setEditing(null); }}>{L("حفظ", "Save")}</button>
                </span>
              ) : (
                <button type="button" className="tasbih-target" onClick={() => { setEditing(d.id); setVal(d.target ? String(d.target) : ""); }} title={L("تغيير العدد", "Change the target")}>
                  {d.target > 0 ? (ar ? arabicDigits(d.target) : d.target) : "∞"}
                </button>
              )}
              {d.id.startsWith("c") && (
                <button type="button" className="btn-icon" aria-label={L("حذف", "Delete")} onClick={() => {
                  const left = { ...s, custom: s.custom.filter((x) => x.id !== d.id) };
                  onChange(s.cur === d.id && s.seq < 0 ? T.select(left, "subhan") : left);
                }}><Trash size={16} /></button>
              )}
            </div>
          ))}
        </div>
        {/* Your own remembrance: the text on its own full line (never cut), then how many times and Add. */}
        <div className="tasbih-add">
          <label className="tasbih-add-title" htmlFor="tasbih-own">{L("أضف ذكرًا خاصًا بك", "Add your own remembrance")}</label>
          <input id="tasbih-own" value={text} onChange={(e) => setText(e.target.value.slice(0, 300))} placeholder={L("اكتب الذكر هنا، مثل: أستغفر الله", "Type it here, e.g. Astaghfirullah")} />
          <div className="tasbih-add-row">
          <label className="tasbih-add-n">{L("عدد المرات", "Times")}
          <input type="number" min={0} value={n} onChange={(e) => setN(e.target.value)} />
          </label>
          <button type="button" className="btn btn-sm btn-primary" disabled={!text.trim()} onClick={() => {
            const id = "c" + Date.now().toString(36);
            onChange(T.select({ ...s, custom: [...s.custom, { id, ar: text.trim(), en: text.trim(), target: Math.max(0, Math.min(100000, Number(n) || 0)) }] }, id));
            onClose();
          }}><Plus size={16} /> {L("إضافة", "Add")}</button>
          </div>
        </div>
        <div className="row" style={{ justifyContent: "flex-end" }}><button type="button" className="btn btn-sm" onClick={onClose}>{L("إغلاق", "Close")}</button></div>
      </div>
    </div>
  );
}

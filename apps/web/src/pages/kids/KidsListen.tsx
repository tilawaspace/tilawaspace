import { useCallback, useEffect, useRef, useState } from "react";
import "@fontsource/amiri-quran/400.css";
import { useI18n } from "../../lib/i18n";
import { TV_MEDIA_EVENT } from "../../lib/tv";
import { arabicDigits, ayahAudio, RECITERS, useSurahText } from "../../lib/quran";
import type { Surah } from "../../lib/types";
import { inRange, RangePicker, SURAH_RANGES, type RangeId } from "./shared";

/**
 * "Listen & repeat" with a teaching mushaf (al-Mushaf al-Muʿallim) — the sheikh is the child's choice:
 * he recites each ayah and children repeat after him. Any of the 114 surahs, verse by verse,
 * with the ayah shown on screen and the same repetition as the app (from ayah X to Y, each ayah N times,
 * the whole part M times, a pause for the child to repeat).
 */
const MUALLIM = RECITERS.find((r) => r.id === "husary_muallim")!;
const pad = (n: number) => String(n).padStart(3, "0");
/**
 * The teaching voices (the same as the app's). [server]: whole-surah recordings our server cuts per ayah
 * (ayah 0 = the basmala); surahs outside [surahs] play in Al-Husary's teaching voice.
 */
interface KidsVoice { id: string; ar: string; en: string; hintAr: string; hintEn: string; folder?: string; server?: string; surahs?: (s: number) => boolean }
export const KIDS_VOICES: KidsVoice[] = [
  { id: "minshawi_kids", ar: "المنشاوي مع الأطفال", en: "Al-Minshawi with children", hintAr: "الشيخ يقرأ والأطفال يردّدون خلفه", hintEn: "The sheikh reads, children repeat after him", folder: "Minshawy_Teacher_128kbps" },
  { id: "azazi_kids", ar: "الحسيني العزازي مع الأطفال", en: "Al-Husayni Al-Azazi with children", hintAr: "صوت عالٍ واضح، والأطفال يردّدون خلفه (من المجادلة إلى الناس)", hintEn: "Loud, clear voice, children repeat after him (Al-Mujadila to An-Nas)", server: "azazi-kids", surahs: (s) => s >= 58 },
  { id: "husary_muallim", ar: "الحصري — المصحف المعلّم", en: "Al-Husary — teaching mushaf", hintAr: "قراءة متأنية مع مهلة للترديد", hintEn: "Slow reading with time to repeat" },
  { id: "swaid_teach", ar: "أيمن سويد — المصحف المعلّم", en: "Ayman Swaid — teaching mushaf", hintAr: "تعليم واضح بأحكام التجويد، القرآن كاملًا", hintEn: "Clear teaching with tajweed, the whole Quran", server: "swaid-teach" },
  { id: "muaiqly_teach", ar: "ماهر المعيقلي — المصحف المعلّم", en: "Maher Al-Muaiqly — teaching mushaf", hintAr: "الفاتحة وجزء عمّ (من النبأ إلى الناس)", hintEn: "Al-Fatihah and Juz' Amma (An-Naba to An-Nas)", server: "muaiqly-teach", surahs: (s) => s === 1 || s >= 78 },
];
const HUSARY = KIDS_VOICES[2];
/** The voice that reads [surah]: the chosen one, or Al-Husary where it has no recording. */
const voiceFor = (v: KidsVoice, surah: number) => (!v.surahs || v.surahs(surah) ? v : HUSARY);
const AYAH_REPEATS = [1, 2, 3, 5];
const RANGE_REPEATS = [1, 2, 3, 0]; // 0 = non-stop
const store = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
};

/** Where the recitation is: the ayah (0 = the basmala), the time this ayah is played, the round of the whole part. */
interface Pos { ayah: number; ayahRound: number; rangeRound: number }

export function KidsListen({ surahs, mine, childId, initialSurah = null }: { surahs: Surah[]; mine: Set<number>; childId: string; initialSurah?: number | null }) {
  const { t, lang, fmtNum } = useI18n();
  const ar = lang === "ar";
  const num = (n: number) => (ar ? arabicDigits(n) : String(n));
  const prefKey = `tilawa.kidsListen.${childId}`;
  const [surah, setSurah] = useState<number | null>(initialSurah);
  const [range, setRange] = useState<RangeId>(() => (store.get(`${prefKey}.range`) as RangeId) || (mine.size ? "mine" : "j30"));
  const [voiceId, setVoiceId] = useState(() => store.get("tilawa.kids.voice") || KIDS_VOICES[0].id);
  const chosen = KIDS_VOICES.find((v) => v.id === voiceId) ?? KIDS_VOICES[0];
  const meta = surah ? surahs[surah - 1] : null;
  const total = meta?.ayahs ?? 1;

  // The plan, as in the app: from ayah X to ayah Y, each ayah N times, the whole part M times (0 = non-stop),
  // and an optional pause after each ayah (as long as it) for the child to repeat.
  const [from, setFrom] = useState(1);
  const [to, setTo] = useState(total);
  const [ayahRepeat, setAyahRepeat] = useState(1);
  const [rangeRepeat, setRangeRepeat] = useState(1);
  const [pauseOn, setPauseOn] = useState(() => store.get(`${prefKey}.pause`) === "1");
  useEffect(() => { setFrom(1); setTo(total); }, [surah, total]);
  // Opening a surah (or going back to the list) starts at the top of the page.
  useEffect(() => { window.scrollTo({ top: 0, behavior: "auto" }); }, [surah]);

  const [pos, setPos] = useState<Pos | null>(null);
  const [playing, setPlaying] = useState(false);
  const [yourTurn, setYourTurn] = useState(false);
  const [failed, setFailed] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const urlIndex = useRef(0);
  const turnTimer = useRef<number | null>(null);
  // The settings are read live while it plays: changing one never restarts or blinks.
  const live = useRef({ surah, from, to, ayahRepeat, rangeRepeat, pauseOn, pos });
  live.current = { surah, from, to, ayahRepeat, rangeRepeat, pauseOn, pos };

  const text = useSurahText(surah);
  const basmala = useSurahText(surah && surah !== 1 && surah !== 9 ? 1 : null);

  useEffect(() => { store.set(`${prefKey}.range`, range); }, [range, prefKey]);
  useEffect(() => { store.set("tilawa.kids.voice", voiceId); }, [voiceId]);
  useEffect(() => { store.set(`${prefKey}.pause`, pauseOn ? "1" : "0"); }, [pauseOn, prefKey]);
  const voice = surah ? voiceFor(chosen, surah) : chosen;

  // Each voice's file, with Al-Husary's as the fallback (a basmala not recorded apart, a network hiccup).
  const urls = useCallback((s: number, a: number) => {
    const husary = a === 0 ? ayahAudio(MUALLIM, surahs, 1, 1) : ayahAudio(MUALLIM, surahs, s, a);
    const v = voiceFor(chosen, s);
    if (v.server) return [`/api/v1/quran/audio/${v.server}/${s}/${a}.mp3`, ...husary];
    if (v.folder) return [`https://everyayah.com/data/${v.folder}/${a === 0 ? "001001" : pad(s) + pad(a)}.mp3`, ...husary];
    return husary;
  }, [surahs, chosen]);

  const clearTurn = () => { if (turnTimer.current) { clearTimeout(turnTimer.current); turnTimer.current = null; } setYourTurn(false); };

  const play = (p: Pos) => {
    const el = audio.current;
    const s = live.current.surah;
    if (!el || !s) return;
    clearTurn();
    setFailed(false);
    setPos(p);
    live.current.pos = p;
    urlIndex.current = 0;
    el.src = urls(s, p.ayah)[0];
    el.play().catch(() => { /* onError tries the next file */ });
  };

  const begin = (at?: number) => {
    const { surah: s, from: f } = live.current;
    if (!s) return;
    const start = at ?? f;
    // Bismillah before a surah read from its first ayah (not At-Tawbah; Al-Fatihah has it as ayah 1).
    play({ ayah: start === 1 && s !== 1 && s !== 9 ? 0 : start, ayahRound: 1, rangeRound: 1 });
  };

  const next = () => {
    const { from: f, to: tt, ayahRepeat: n, rangeRepeat: m, pos: p } = live.current;
    if (!p) return;
    if (p.ayah === 0) { play({ ayah: Math.max(1, f), ayahRound: 1, rangeRound: p.rangeRound }); return; }
    if (p.ayahRound < n) { play({ ...p, ayahRound: p.ayahRound + 1 }); return; }
    if (p.ayah < tt) { play({ ayah: Math.max(p.ayah + 1, f), ayahRound: 1, rangeRound: p.rangeRound }); return; }
    if (m === 0 || p.rangeRound < m) { play({ ayah: f, ayahRound: 1, rangeRound: p.rangeRound + 1 }); return; }
    // Done: back to the start of the part, ready to play again.
    setPos(null);
    setPlaying(false);
  };

  const onEnded = () => {
    const { pauseOn: wait, pos: p } = live.current;
    if (wait && p && p.ayah > 0) {
      const ms = Math.min(20_000, Math.max(1500, (audio.current?.duration || 3) * 1000));
      setYourTurn(true);
      turnTimer.current = window.setTimeout(() => { turnTimer.current = null; setYourTurn(false); next(); }, ms);
      return;
    }
    next();
  };

  const onError = () => {
    const { surah: s, pos: p } = live.current;
    if (!s || !p) return;
    const list = urls(s, p.ayah);
    if (urlIndex.current + 1 < list.length) {
      urlIndex.current += 1;
      audio.current!.src = list[urlIndex.current];
      audio.current!.play().catch(() => {});
    } else { setFailed(true); setPlaying(false); }
  };

  const active = playing || yourTurn;
  const toggle = () => {
    const el = audio.current;
    if (!el) return;
    if (yourTurn) { clearTurn(); setPlaying(false); return; }
    if (playing) { el.pause(); return; }
    // Continue where it stopped (the same ayah), or start the part.
    if (pos && !failed && (pos.ayah === 0 || (pos.ayah >= from && pos.ayah <= to))) {
      if (el.ended || !el.src) play(pos); else el.play().catch(() => {});
    } else begin();
  };
  const stop = () => { clearTurn(); audio.current?.pause(); setPos(null); setPlaying(false); setFailed(false); };
  const switchPause = (on: boolean) => { setPauseOn(on); if (!on && yourTurn) { clearTurn(); next(); } };

  // Lock-screen controls (listening with the screen off).
  useEffect(() => {
    if (!("mediaSession" in navigator) || !meta || !pos) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: `${meta.nameAr}${pos.ayah ? ` · ${arabicDigits(pos.ayah)}` : ""}`,
      artist: voice.ar,
      album: t("listen.title"),
      artwork: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    });
  }, [meta, pos, t, voice.ar]);

  useEffect(() => () => { audio.current?.pause(); if (turnTimer.current) clearTimeout(turnTimer.current); }, []);
  // A TV remote's media keys (LG, Samsung): play/pause/stop the sheikh.
  const keys = useRef({ toggle, stop });
  keys.current = { toggle, stop };
  useEffect(() => {
    const on = (e: Event) => {
      const what = (e as CustomEvent<string>).detail;
      if (what === "stop") keys.current.stop();
      else if (what === "toggle" || (what === "play" && !active) || (what === "pause" && active)) keys.current.toggle();
    };
    window.addEventListener(TV_MEDIA_EVENT, on);
    return () => window.removeEventListener(TV_MEDIA_EVENT, on);
  }, [active]);
  // Opened from a surah on the board: start it right away.
  useEffect(() => { if (initialSurah) setTimeout(() => begin()); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const options: Array<{ id: RangeId; label: string; sub?: string }> = [
    ...(mine.size ? [{ id: "mine" as RangeId, label: t("kids.rangeMine"), sub: fmtNum(mine.size) }] : []),
    ...SURAH_RANGES.map((r) => ({ id: r.id as RangeId, label: ar ? r.ar : r.en, sub: t("kids.juzN", { n: r.juz }) })),
    { id: "all", label: t("kids.rangeAll"), sub: fmtNum(114) },
  ];
  const list = inRange(surahs, range, mine);
  const ordered = range === "j30" || range === "j29" || range === "j28" ? list.slice().reverse() : list;

  const shown = pos?.ayah ?? from;
  const line = shown === 0 ? basmala.data?.ayahs[0] : text.data?.ayahs[shown - 1];
  const status = !pos ? null
    : failed ? (ar ? "تعذّر تشغيل الصوت — تأكد من الإنترنت" : "Couldn't play — check the internet")
    : yourTurn ? (ar ? "🎤 دورك! ردّد الآية" : "🎤 Your turn! Repeat the ayah")
    : pos.ayah === 0 ? (ar ? "البسملة" : "Bismillah")
    : (ar ? `الآية ${num(pos.ayah)} من ${num(to)}` : `Ayah ${pos.ayah} of ${to}`) +
      (ayahRepeat > 1 ? (ar ? ` · المرة ${num(pos.ayahRound)} من ${num(ayahRepeat)}` : ` · time ${pos.ayahRound} of ${ayahRepeat}`) : "") +
      (rangeRepeat !== 1 ? (ar ? ` · الجولة ${num(pos.rangeRound)}` : ` · round ${pos.rangeRound}`) : "");

  const Choices = ({ title, values, value, onPick }: { title: string; values: number[]; value: number; onPick: (n: number) => void }) => (
    <div className="kt-choices">
      <strong>{title}</strong>
      <div role="radiogroup" aria-label={title}>
        {values.map((n) => (
          <button key={n} dir="ltr" role="radio" aria-checked={n === value} className={n === value ? "on" : ""} onClick={() => onPick(n)}>
            {n === 0 ? "∞" : `×${num(n)}`}
          </button>
        ))}
      </div>
    </div>
  );
  const Stepper = ({ title, value, min, max, onChange }: { title: string; value: number; min: number; max: number; onChange: (n: number) => void }) => (
    <div className="kt-stepper">
      <span>{title}</span>
      <div>
        <button onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`${title} −`}>−</button>
        <b>{num(value)}</b>
        <button onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`${title} +`}>+</button>
      </div>
    </div>
  );

  return (
    <section className="kids-listen">
      <audio
        ref={audio}
        preload="auto"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={onEnded}
        onError={onError}
      />
      {surah && meta ? (
        <div className="kt">
          <div className="kt-top">
            <button className="kt-back" onClick={() => { stop(); setSurah(null); }}>{ar ? "→ السور" : "← Surahs"}</button>
            <h2 className={ar ? "quran-font" : undefined}>{ar ? `سورة ${meta.nameAr}` : meta.nameTranslit}</h2>
          </div>
          {/* Who reads it (the chosen sheikh, or Al-Husary where he didn't record this surah). */}
          <p className="kt-voice">🎙️ {ar ? voice.ar : voice.en}{voice.id !== chosen.id && <small>{ar ? ` · هذه السورة غير مسجّلة بصوت ${chosen.ar}` : ` · not recorded by ${chosen.en}`}</small>}</p>
          <div className="kt-card kt-reader">
            <p className="kt-ayah quran-font" dir="rtl" lang="ar">{line ?? "…"}</p>
            {status && <p className={`kt-status ${yourTurn ? "turn" : ""} ${failed ? "fail" : ""}`}>{status}</p>}
            <div className="kt-buttons">
              <button className="kt-play" onClick={toggle} aria-label={active ? t("audio.pause") : t("audio.play")}>{active ? "⏸️" : "▶️"}</button>
              {pos && <button className="kt-stop" onClick={stop} aria-label={ar ? "إيقاف" : "Stop"}>⏹️</button>}
            </div>
          </div>
          <div className="kt-card kt-settings">
            <h3>🔁 {ar ? "التكرار" : "Repeat"}</h3>
            <div className="kt-range">
              <Stepper title={ar ? "من آية" : "From ayah"} value={from} min={1} max={to} onChange={setFrom} />
              <Stepper title={ar ? "إلى آية" : "To ayah"} value={to} min={from} max={total} onChange={setTo} />
            </div>
            <Choices title={ar ? "تكرار كل آية" : "Repeat each ayah"} values={AYAH_REPEATS} value={ayahRepeat} onPick={setAyahRepeat} />
            <Choices title={ar ? "تكرار المقطع كله" : "Repeat the whole part"} values={RANGE_REPEATS} value={rangeRepeat} onPick={setRangeRepeat} />
            <label className="kt-switch">
              <span>
                <strong>🎤 {ar ? "مهلة للترديد" : "Time to repeat"}</strong>
                <small>{ar ? "سكوت بعد كل آية بطولها ليردّدها الطفل" : "A pause after each ayah, as long as it, for the child to repeat"}</small>
              </span>
              <input type="checkbox" role="switch" checked={pauseOn} onChange={(e) => switchPause(e.target.checked)} />
            </label>
          </div>
        </div>
      ) : (
        <>
          <div className="kl-head">
            <span className="kl-ico">🎧</span>
            <div>
              <h2>{t("listen.title")}</h2>
              <p>{t("listen.subtitle")}</p>
            </div>
          </div>
          <div className="kl-voices" role="radiogroup" aria-label={ar ? "اختر الشيخ" : "Pick the sheikh"}>
            {KIDS_VOICES.map((v) => (
              <button key={v.id} role="radio" aria-checked={v.id === voiceId} className={`kl-voice-btn ${v.id === voiceId ? "on" : ""}`} onClick={() => setVoiceId(v.id)}>
                <strong>{ar ? v.ar : v.en}</strong>
                <small>{ar ? v.hintAr : v.hintEn}</small>
              </button>
            ))}
          </div>
          <RangePicker value={range} onChange={setRange} options={options} />
          <div className="kl-grid">
            {ordered.map((s) => (
              <button key={s.number} className={`kl-surah-btn ${mine.has(s.number) ? "mine" : ""}`} onClick={() => setSurah(s.number)}>
                <span className="kl-num">{ar ? arabicDigits(s.number) : s.number}</span>
                <span className="arabic">{s.nameAr}</span>
                {!ar && <small>{s.nameTranslit}</small>}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

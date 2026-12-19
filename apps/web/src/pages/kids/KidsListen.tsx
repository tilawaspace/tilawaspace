import { useCallback, useEffect, useRef, useState } from "react";
import { KidIcon } from "./KidIcon";
import { Pause, Play, Stop } from "@phosphor-icons/react";
import "@fontsource/amiri-quran/400.css";
import { useI18n } from "../../lib/i18n";
import { isTvDevice, TV_MEDIA_EVENT } from "../../lib/tv";
import { arabicDigits, ayahAudio, RECITERS, useSurahText } from "../../lib/quran";
import type { Surah } from "../../lib/types";
import { inRange, RangePicker, SURAH_RANGES, type RangeId } from "./shared";
import { Halaqa } from "./Halaqa";
import { useBackClose } from "../../lib/useBackClose";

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
  // Who is reciting right now, for the teaching circle: the sheikh, or the children repeating after him.
  const [phase, setPhase] = useState<"sheikh" | "kids">("sheikh");
  const [failed, setFailed] = useState(false);
  // Two players take turns: while one recites, the other already holds the next ayah, so it starts the
  // moment the first one has finished. A run of ayahs read straight through (no repeat, no pause) from a voice our server cuts
  // from whole-surah recordings plays as one continuous file instead: no break at all between ayahs.
  const elA = useRef<HTMLAudioElement>(null);
  const elB = useRef<HTMLAudioElement>(null);
  const onB = useRef(false);
  const cur = () => (onB.current ? elB.current : elA.current);
  // TV browsers (LG, Samsung) let a player start only after the remote pressed it: the second, preloaded player
  // would be refused at the end of the first ayah and the recitation would stop. On a TV one player does it all.
  const single = useRef(isTvDevice()).current;
  const idle = () => (single ? null : onB.current ? elA.current : elB.current);
  const audio = { get current() { return cur(); } };
  /** The continuous run being played: its first and last ayah and when each ayah starts in it (ms). */
  const run = useRef<{ first: number; last: number; starts: number[] } | null>(null);
  const noRun = useRef(false);
  /** What the idle player holds (a position key). */
  const ready = useRef<string | null>(null);
  const playId = useRef(0);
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

  const keyOf = (p: Pos) => `${live.current.surah}:${p.ayah}:${p.ayahRound}:${p.rangeRound}`;
  /** Straight through, no repeat and no pause: one continuous file (voices cut by our server). */
  const continuous = () => {
    const s = live.current.surah;
    const v = s ? voiceFor(chosen, s) : null;
    return !!(v?.server && !noRun.current && live.current.ayahRepeat === 1 && !live.current.pauseOn);
  };
  const show = (p: Pos) => { setPos(p); live.current.pos = p; };

  /** Ayah by ayah: start [p] on the current player (or on the idle one, if it already holds it). */
  const playAyah = (p: Pos) => {
    const s = live.current.surah;
    if (!s) return;
    run.current = null;
    const o = idle();
    if (o && ready.current === keyOf(p) && o.getAttribute("src")) {
      cur()?.pause();
      onB.current = !onB.current;
      o.currentTime = 0;
    } else {
      const el = cur();
      if (!el) return;
      idle()?.pause();
      el.src = urls(s, p.ayah)[0];
    }
    ready.current = null;
    urlIndex.current = 0;
    show(p);
    cur()!.play().catch(() => { /* onError tries the next file */ });
    preload(p);
  };

  /** Load the ayah after [p] into the idle player now, so it is ready the moment [p] ends. */
  const preload = (p: Pos) => {
    const o = idle();
    const s = live.current.surah;
    const up = after(p);
    if (!o || !s || !up || (up.ayah !== 0 && continuous())) return;
    o.src = urls(s, up.ayah)[0];
    o.preload = "auto";
    o.load();
    ready.current = keyOf(up);
  };

  const play = async (p: Pos) => {
    const s = live.current.surah;
    if (!s || !cur()) return;
    clearTurn();
    setFailed(false);
    const id = ++playId.current;
    if (!continuous()) { playAyah(p); return; }
    const v = voiceFor(chosen, s);
    const last = live.current.to;
    try {
      const r = await fetch(`/api/v1/quran/audio/${v.server}/${s}/${p.ayah}-${last}.json`);
      if (!r.ok) throw new Error(String(r.status));
      const { starts } = (await r.json()) as { starts: number[] };
      if (id !== playId.current) return;
      idle()?.pause();
      ready.current = null;
      const el = cur()!;
      run.current = { first: p.ayah, last, starts };
      show(p);
      el.src = `/api/v1/quran/audio/${v.server}/${s}/${p.ayah}-${last}.mp3`;
      el.play().catch(() => {});
    } catch {
      if (id !== playId.current) return;
      // No basmala recorded apart (or the server can't cut now): ayah by ayah instead.
      if (p.ayah !== 0) noRun.current = true;
      playAyah(p);
    }
  };

  /** In a continuous run: which ayah is being recited now. */
  const onTime = (e: React.SyntheticEvent<HTMLAudioElement>) => {
    const el = e.currentTarget;
    if (el !== cur()) return;
    const r = run.current;
    const p = live.current.pos;
    // Recordings with children (Al-Minshawi, Al-Azazi): the sheikh reads the first part of each ayah and the
    // children repeat it in the second part.
    const s = live.current.surah;
    const withKids = !!s && ["minshawi_kids", "azazi_kids"].includes(voiceFor(chosen, s).id);
    let frac = 0;
    if (r && p) {
      const ms = el.currentTime * 1000;
      let k = 0;
      while (k + 1 < r.starts.length && r.starts[k + 1] <= ms + 80) k++;
      const ayah = r.first + k;
      if (ayah !== p.ayah) show({ ...p, ayah, ayahRound: 1 });
      const end = r.starts[k + 1] ?? (el.duration > 0 ? el.duration * 1000 : ms + 1);
      frac = (ms - r.starts[k]) / Math.max(1, end - r.starts[k]);
    } else if (el.duration > 0) frac = el.currentTime / el.duration;
    const next = withKids && p && frac > 0.5 ? "kids" : "sheikh"; // the basmala too: the children repeat it as well
    if (next !== phase) setPhase(next);
  };

  const begin = (at?: number) => {
    const { surah: s, from: f } = live.current;
    if (!s) return;
    const start = at ?? f;
    // Bismillah before a surah read from its first ayah (not At-Tawbah; Al-Fatihah has it as ayah 1).
    play({ ayah: start === 1 && s !== 1 && s !== 9 ? 0 : start, ayahRound: 1, rangeRound: 1 });
  };

  /** What follows [p]: the first ayah after the basmala, the same ayah again, the next one, the part again (null: done). */
  const after = (p: Pos): Pos | null => {
    const { from: f, to: tt, ayahRepeat: n, rangeRepeat: m } = live.current;
    if (p.ayah === 0) return { ayah: Math.max(1, f), ayahRound: 1, rangeRound: p.rangeRound };
    if (p.ayahRound < n) return { ...p, ayahRound: p.ayahRound + 1 };
    if (p.ayah < tt) return { ayah: Math.max(p.ayah + 1, f), ayahRound: 1, rangeRound: p.rangeRound };
    if (m === 0 || p.rangeRound < m) return { ayah: f, ayahRound: 1, rangeRound: p.rangeRound + 1 };
    return null;
  };
  const next = () => {
    const p = live.current.pos;
    if (!p) return;
    // A continuous run ended at its last ayah: the whole part again (or done).
    const up = run.current ? after({ ayah: run.current.last, ayahRound: live.current.ayahRepeat, rangeRound: p.rangeRound }) : after(p);
    if (up) { play(up); return; }
    // Done: back to the start of the part, ready to play again.
    run.current = null;
    setPos(null);
    setPlaying(false);
  };
  const onEnded = (e: React.SyntheticEvent<HTMLAudioElement>) => {
    if (e.currentTarget !== cur()) return;
    const { pauseOn: wait, pos: p } = live.current;
    if (wait && p && p.ayah > 0) {
      const ms = Math.min(20_000, Math.max(1500, (audio.current?.duration || 3) * 1000));
      setYourTurn(true);
      turnTimer.current = window.setTimeout(() => { turnTimer.current = null; setYourTurn(false); next(); }, ms);
      return;
    }
    next();
  };

  const onError = (e: React.SyntheticEvent<HTMLAudioElement>) => {
    if (e.currentTarget !== cur()) { ready.current = null; return; } // the idle player failing to preload
    const { surah: s, pos: p } = live.current;
    if (!s || !p) return;
    if (run.current) { noRun.current = true; playAyah(p); return; }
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
      if (el.ended || !el.src || (!run.current && continuous())) play(pos); else el.play().catch(() => {});
    } else begin();
  };
  const stop = () => {
    clearTurn(); playId.current++;
    for (const el of [elA.current, elB.current]) el?.pause();
    run.current = null; ready.current = null;
    setPos(null); setPlaying(false); setFailed(false);
  };
  // Back returns from a surah to the list of surahs (and stops the recitation).
  useBackClose(surah !== null, () => { stop(); setSurah(null); });
  // Changing the plan while a continuous run plays (repeat, pause, the last ayah): carry on from this ayah
  // the new way. Ayah by ayah, the settings are read live.
  useEffect(() => {
    const p = live.current.pos;
    if (!run.current || !p || !playing) return;
    if (continuous() && run.current.last === to) return;
    play({ ...p, ayahRound: 1 });
  }, [ayahRepeat, pauseOn, to]); // eslint-disable-line react-hooks/exhaustive-deps
  // Another voice: nothing prepared for the old one is used.
  useEffect(() => { ready.current = null; noRun.current = false; }, [voiceId]);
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

  useEffect(() => () => { elA.current?.pause(); elB.current?.pause(); if (turnTimer.current) clearTimeout(turnTimer.current); }, []); // eslint-disable-line react-hooks/exhaustive-deps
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
    : yourTurn ? (ar ? "دورك! ردّد الآية" : "Your turn! Repeat the ayah")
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
      {[elA, elB].map((r, i) => (
        <audio
          key={i}
          ref={r}
          preload="auto"
          onPlay={(e) => { if (e.currentTarget === cur()) setPlaying(true); }}
          onPause={(e) => { if (e.currentTarget === cur() && !e.currentTarget.ended) setPlaying(false); }}
          onTimeUpdate={onTime}
          onEnded={onEnded}
          onError={onError}
        />
      ))}
      {surah && meta ? (
        <div className="kt">
          <div className="kt-top">
            <button className="kt-back" onClick={() => { stop(); setSurah(null); }}>{ar ? "→ السور" : "← Surahs"}</button>
            <h2 className={ar ? "quran-font" : undefined}>{ar ? `سورة ${meta.nameAr}` : meta.nameTranslit}</h2>
          </div>
          {/* Who reads it (the chosen sheikh, or Al-Husary where he didn't record this surah). */}
          <p className="kt-voice"><KidIcon name="mic" size={22} /> {ar ? voice.ar : voice.en}{voice.id !== chosen.id && <small>{ar ? ` · هذه السورة غير مسجّلة بصوت ${chosen.ar}` : ` · not recorded by ${chosen.en}`}</small>}</p>
          <div className="kt-card kt-reader">
            <Halaqa mode={yourTurn ? "kids" : playing ? phase : "idle"} />
            <p className="kt-ayah quran-font" dir="rtl" lang="ar">{line ?? "…"}</p>
            {status && <p className={`kt-status ${yourTurn ? "turn" : ""} ${failed ? "fail" : ""}`}>{status}</p>}
            <div className="kt-buttons">
              <button className="kt-play" onClick={toggle} aria-label={active ? t("audio.pause") : t("audio.play")}>{active ? <Pause size={40} weight="fill" /> : <Play size={40} weight="fill" />}</button>
              {pos && <button className="kt-stop" onClick={stop} aria-label={ar ? "إيقاف" : "Stop"}><Stop size={24} weight="fill" /></button>}
            </div>
          </div>
          <div className="kt-card kt-settings">
            <h3 className="kids-h-ico"><KidIcon name="repeat" size={28} /> {ar ? "التكرار" : "Repeat"}</h3>
            <div className="kt-range">
              <Stepper title={ar ? "من آية" : "From ayah"} value={from} min={1} max={to} onChange={setFrom} />
              <Stepper title={ar ? "إلى آية" : "To ayah"} value={to} min={from} max={total} onChange={setTo} />
            </div>
            <Choices title={ar ? "تكرار كل آية" : "Repeat each ayah"} values={AYAH_REPEATS} value={ayahRepeat} onPick={setAyahRepeat} />
            <Choices title={ar ? "تكرار المقطع كله" : "Repeat the whole part"} values={RANGE_REPEATS} value={rangeRepeat} onPick={setRangeRepeat} />
            <label className="kt-switch">
              <span>
                <strong className="kids-h-ico"><KidIcon name="mic" size={24} /> {ar ? "مهلة للترديد" : "Time to repeat"}</strong>
                <small>{ar ? "سكوت بعد كل آية بطولها ليردّدها الطفل" : "A pause after each ayah, as long as it, for the child to repeat"}</small>
              </span>
              <input type="checkbox" role="switch" checked={pauseOn} onChange={(e) => switchPause(e.target.checked)} />
            </label>
          </div>
        </div>
      ) : (
        <>
          <div className="kl-head">
            <KidIcon name="mushaf" size={54} className="kl-ico" />
            <div>
              <h2>{t("listen.title")}</h2>
              <p>{t("listen.subtitle")}</p>
            </div>
          </div>
          <div className="kl-voices" role="radiogroup" aria-label={ar ? "اختر الشيخ" : "Pick the sheikh"}>
            {KIDS_VOICES.map((v) => (
              <button key={v.id} role="radio" aria-checked={v.id === voiceId} className={`kl-voice-btn ${v.id === voiceId ? "on" : ""}`} onClick={() => setVoiceId(v.id)}>
                <strong>{ar ? v.ar : v.en}{v.id === "minshawi_kids" && <span className="kl-badge">⭐ {ar ? "موصى به" : "Recommended"}</span>}</strong>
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

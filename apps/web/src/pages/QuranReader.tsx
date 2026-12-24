import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQueries, useQuery } from "@tanstack/react-query";
import {
  CaretLeft, CaretRight, Pause, Play, SkipBack, SkipForward, Repeat, RepeatOnce, TextAa, Eye, EyeSlash, SpeakerHigh, WarningCircle, Crosshair, Translate, BookOpenText, Export,
} from "@phosphor-icons/react";
import "@fontsource/amiri-quran/400.css";
import { useI18n } from "../lib/i18n";
import { isTvDevice } from "../lib/tv";
import { arabicDigits, ayahAudio, LAST_READ_KEY, RECITERS, useSurahs, type SurahText } from "../lib/quran";
import { Spinner } from "../components/ui";
import { Select } from "../components/Select";

/**
 * In-site mushaf reader, page by page like the printed Madinah Mushaf (604 pages), with
 * verse-by-verse recitation. Text and page boundaries are bundled with the site and verified
 * (scripts/quran/build.mjs, scripts/quran/build-pages.mjs).
 */
const store = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
};

const TOTAL_PAGES = 604;
/** Repeat: none, the current ayah (again and again), or the whole surah / chosen range (from its start). */
const REPEATS = ["off", "ayah", "surah"] as const;
const SPEEDS = [1, 1.25, 0.75] as const;
type Ref = { s: number; a: number };
const key = (r: Ref) => `${r.s}:${r.a}`;

/** "5" or "5-9" → [from, to] */
function parseRange(v: string | null, max: number): [number, number] | null {
  const m = v?.match(/^(\d+)(?:-(\d+))?$/);
  if (!m) return null;
  const a = Math.min(Math.max(1, Number(m[1])), max);
  const b = Math.min(Math.max(a, Number(m[2] ?? m[1])), max);
  return [a, b];
}

function usePages() {
  return useQuery({
    queryKey: ["quran-pages"],
    queryFn: async () => (await (await fetch("/quran/pages.json")).json()) as Array<[number, number]>,
    staleTime: Infinity,
  });
}

/** English meaning (Saheeh International) or Tafsir al-Muyassar of one surah — static files like the text. */
const fetchExtra = async (kind: "en" | "tafsir", n: number) => {
  const res = await fetch(`/quran/${kind}/${n}.json`);
  if (!res.ok) throw new Error("Could not load");
  return { n, ...((await res.json()) as { source: string; ayahs: string[] }) };
};

const fetchSurah = async (n: number) => {
  const res = await fetch(`/quran/${n}.json`);
  if (!res.ok) throw new Error("Could not load the surah");
  return (await res.json()) as SurahText;
};

export function QuranReaderPage() {
  const { surah: param } = useParams();
  const n = Math.min(114, Math.max(1, Number(param) || 1));
  const [params] = useSearchParams();
  const nav = useNavigate();
  const { t, lang, fmtNum } = useI18n();
  const { data: surahs } = useSurahs();
  const pagesQ = usePages();
  const starts = pagesQ.data;
  const meta = surahs?.[n - 1];
  const ayahCount = useCallback((s: number) => surahs?.[s - 1]?.ayahs ?? 0, [surahs]);

  const pageOf = useCallback((r: Ref) => {
    if (!starts) return 1;
    let lo = 0, hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      const [s, a] = starts[mid];
      if (s < r.s || (s === r.s && a <= r.a)) lo = mid; else hi = mid - 1;
    }
    return lo + 1;
  }, [starts]);

  const range = useMemo(() => (meta ? parseRange(params.get("a"), meta.ayahs) : null), [params, meta]);
  const pParam = Number(params.get("p"));
  const page = pParam >= 1 && pParam <= TOTAL_PAGES ? pParam : pageOf({ s: n, a: range?.[0] ?? 1 });

  // The ayahs on this page, grouped by surah.
  const segments = useMemo(() => {
    if (!starts || !surahs) return [];
    const [s1, a1] = starts[page - 1];
    const next = starts[page];
    let endS = 114, endA = ayahCount(114);
    if (next) {
      if (next[1] > 1) { endS = next[0]; endA = next[1] - 1; }
      else { endS = next[0] - 1; endA = ayahCount(endS); }
    }
    const out: Array<{ s: number; from: number; to: number }> = [];
    for (let s = s1; s <= endS; s++) out.push({ s, from: s === s1 ? a1 : 1, to: s === endS ? endA : ayahCount(s) });
    return out;
  }, [starts, surahs, page, ayahCount]);

  const texts = useQueries({
    queries: [...new Set([1, ...segments.map((x) => x.s)])].map((s) => ({ queryKey: ["quran-text", s], queryFn: () => fetchSurah(s), staleTime: Infinity })),
  });
  const textOf = (s: number) => texts.find((q) => q.data?.n === s)?.data;
  // Optional, under each ayah: the English meaning (on by default in English) and the tafsir.
  const [showEn, setShowEn] = useState(() => { const v = store.get("tilawa.quranEn"); return v ? v === "1" : lang === "en"; });
  const [showTafsir, setShowTafsir] = useState(() => store.get("tilawa.quranTafsir") === "1");
  useEffect(() => { store.set("tilawa.quranEn", showEn ? "1" : "0"); }, [showEn]);
  useEffect(() => { store.set("tilawa.quranTafsir", showTafsir ? "1" : "0"); }, [showTafsir]);
  const segSurahs = [...new Set(segments.map((x) => x.s))];
  const enTexts = useQueries({ queries: segSurahs.map((s) => ({ queryKey: ["quran-en", s], queryFn: () => fetchExtra("en", s), staleTime: Infinity, enabled: showEn })) });
  const tafsirTexts = useQueries({ queries: segSurahs.map((s) => ({ queryKey: ["quran-tafsir", s], queryFn: () => fetchExtra("tafsir", s), staleTime: Infinity, enabled: showTafsir })) });
  const enOf = (s: number, a: number) => enTexts.find((q) => q.data?.n === s)?.data?.ayahs[a - 1];
  const tafsirOf = (s: number, a: number) => tafsirTexts.find((q) => q.data?.n === s)?.data?.ayahs[a - 1];
  const perAyah = showEn || showTafsir;

  const goPage = useCallback((p: number) => {
    if (!starts) return;
    const target = Math.min(TOTAL_PAGES, Math.max(1, p));
    nav(`/quran/${starts[target - 1][0]}?p=${target}`, { replace: false });
    window.scrollTo({ top: 0 });
  }, [nav, starts]);

  const [size, setSize] = useState(() => Number(store.get("tilawa.quranSize")) || (window.matchMedia("(max-width: 600px)").matches ? 1.6 : 1.9));
  const [memorize, setMemorize] = useState(false);
  const [revealed, setRevealed] = useState<Set<string>>(new Set());
  const [reciterId, setReciterId] = useState(() => store.get("tilawa.reciter") ?? "alafasy");
  const [repeat, setRepeat] = useState<(typeof REPEATS)[number]>(() => { const v = store.get("tilawa.quranRepeat"); return (REPEATS as readonly string[]).includes(v ?? "") ? (v as (typeof REPEATS)[number]) : "off"; });
  useEffect(() => { store.set("tilawa.quranRepeat", repeat); }, [repeat]);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const reciter = RECITERS.find((r) => r.id === reciterId) ?? RECITERS[0];

  // Playback: `track` is the ayah being recited, or the basmala intro before ayah 1.
  // Two players take turns: while one recites, the other already holds the next ayah, so it starts the
  // instant the current one ends (no gap between ayahs).
  const audioA = useRef<HTMLAudioElement | null>(null);
  const audioB = useRef<HTMLAudioElement | null>(null);
  const activeB = useRef(false);
  const cur = () => (activeB.current ? audioB.current : audioA.current);
  // A TV browser lets only the player the remote started go on playing: on a TV one player reads every ayah.
  const single = useRef(isTvDevice()).current;
  const other = () => (single ? null : activeB.current ? audioA.current : audioB.current);
  const audio = { get current() { return cur(); } };
  const nextTrack = useRef<{ ref: Ref; basmala: boolean } | null>(null);
  const [within, setWithin] = useState(0); // 0..1 through the ayah being recited
  const [current, setCurrent] = useState<Ref | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [audioError, setAudioError] = useState(false);
  // Follow the recitation (turn pages / scroll) until the reader scrolls or browses on their own.
  const [follow, setFollow] = useState(true);
  const urlIndex = useRef(0);
  const earlyAdvanceTimer = useRef<number>(0);
  const plays = useRef(0);
  const track = useRef<{ ref: Ref; basmala: boolean } | null>(null);
  const endAt = useRef<Ref | null>(null);
  const startAt = useRef<Ref | null>(null);

  // Blob cache: fetch audio into memory so the player starts instantly (no network delay at transition).
  const blobCache = useRef<Map<string, string>>(new Map());
  const blobPending = useRef<Set<string>>(new Set());
  const fetchBlob = useCallback((url: string) => {
    const c = blobCache.current;
    if (c.has(url) || blobPending.current.has(url)) return;
    blobPending.current.add(url);
    fetch(url, { mode: "cors" }).then(r => r.blob()).then(b => {
      c.set(url, URL.createObjectURL(b));
      // Keep cache bounded: drop oldest entries beyond 12
      if (c.size > 12) { const first = c.keys().next().value!; URL.revokeObjectURL(c.get(first)!); c.delete(first); }
    }).catch(() => {}).finally(() => blobPending.current.delete(url));
  }, []);
  const blobUrl = (url: string) => blobCache.current.get(url) ?? url;

  useEffect(() => { store.set("tilawa.quranSize", String(size)); }, [size]);
  useEffect(() => { store.set("tilawa.reciter", reciterId); }, [reciterId]);
  useEffect(() => { for (const el of [audioA.current, audioB.current]) if (el) el.playbackRate = speed; }, [speed]);
  useEffect(() => { if (meta) document.title = `${lang === "ar" ? `سورة ${meta.nameAr}` : meta.nameTranslit} · ${t("appName")}`; }, [meta, lang, t]);

  // Scroll to a linked ayah once the page is shown.
  useEffect(() => {
    if (!range || !textOf(n)) return;
    document.getElementById(`ayah-${n}-${range[0]}`)?.scrollIntoView({ block: "center" });
  }, [range, n, texts.length, segments.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // Remember where the reader is.
  useEffect(() => {
    if (!starts) return;
    const at = current ?? { s: starts[page - 1][0], a: starts[page - 1][1] };
    store.set(LAST_READ_KEY, JSON.stringify({ s: at.s, a: at.a, p: page }));
  }, [current, page, starts]);

  const srcs = useCallback((r: Ref, basmala: boolean) => (surahs ? (basmala ? ayahAudio(reciter, surahs, 1, 1) : ayahAudio(reciter, surahs, r.s, r.a)) : []), [surahs, reciter]);

  /** What follows [trk]: ayah 1 after its basmala, the same ayah (repeat ayah), the next one, or the range/surah again (repeat surah). */
  const upcoming = (trk: { ref: Ref; basmala: boolean }): { ref: Ref; basmala: boolean } | null => {
    if (trk.basmala) return { ref: trk.ref, basmala: false };
    if (repeat === "ayah") return trk;
    const end = endAt.current;
    if (end && trk.ref.s === end.s && trk.ref.a < end.a) return { ref: { s: trk.ref.s, a: trk.ref.a + 1 }, basmala: false };
    if (repeat === "surah" && startAt.current) { const st = startAt.current; return { ref: st, basmala: st.a === 1 && st.s !== 1 && st.s !== 9 && !reciter.basmalaInFirst }; }
    return null;
  };

  /** Pre-fetch upcoming ayahs as blobs so the player starts instantly. */
  const warmAhead = (from: Ref) => {
    const end = endAt.current;
    for (let i = 1; i <= 4; i++) {
      const a = from.a + i;
      if (end && from.s === end.s && a > end.a) break;
      if (a > ayahCount(from.s)) break;
      fetchBlob(srcs({ s: from.s, a }, false)[0]);
    }
  };

  /** Load the following ayah into the idle player now, so it is ready the moment this one ends. */
  const prepareNext = (trk: { ref: Ref; basmala: boolean }) => {
    const o = other();
    const up = upcoming(trk);
    nextTrack.current = up;
    if (!o) return;
    if (!up) { o.removeAttribute("src"); return; }
    const raw = srcs(up.ref, up.basmala)[0];
    const url = blobUrl(raw);
    if (o.getAttribute("src") !== url) { o.src = url; o.preload = "auto"; o.load(); }
    else if (o.readyState < 3) o.load();
    o.playbackRate = speed;
    warmAhead(trk.ref);
  };

  const load = useCallback((r: Ref, basmala = false) => {
    if (earlyAdvanceTimer.current) { clearTimeout(earlyAdvanceTimer.current); earlyAdvanceTimer.current = 0; }
    const a = cur();
    if (!a) return;
    other()?.pause();
    track.current = { ref: r, basmala };
    urlIndex.current = 0;
    plays.current = 0;
    setAudioError(false);
    setCurrent(r);
    setWithin(0);
    a.src = blobUrl(srcs(r, basmala)[0]);
    a.playbackRate = speed;
    setLoading(true);
    a.play().catch(() => { /* the error handler takes over */ });
    prepareNext({ ref: r, basmala });
  }, [srcs, speed, ayahCount, repeat]); // eslint-disable-line react-hooks/exhaustive-deps

  const playFrom = (r: Ref) => {
    setFollow(true);
    // A linked range (?a=5-9) in this surah stops at its end; otherwise the surah plays to its end.
    const inRange = range && r.s === n && r.a >= range[0] && r.a <= range[1];
    endAt.current = inRange ? { s: n, a: range[1] } : { s: r.s, a: ayahCount(r.s) };
    // "Repeat surah" starts over from the beginning of the linked range, or of the surah.
    startAt.current = inRange ? { s: n, a: range[0] } : { s: r.s, a: 1 };
    load(r, r.a === 1 && r.s !== 1 && r.s !== 9 && !reciter.basmalaInFirst);
  };

  function stop() {
    if (earlyAdvanceTimer.current) { clearTimeout(earlyAdvanceTimer.current); earlyAdvanceTimer.current = 0; }
    for (const a of [audioA.current, audioB.current]) if (a) { a.pause(); a.removeAttribute("src"); a.load(); }
    track.current = null;
    setPlaying(false);
    setLoading(false);
  }

  const toggle = () => {
    const a = audio.current;
    if (!a) return;
    if (track.current === null) {
      playFrom(current ?? (range ? { s: n, a: range[0] } : { s: n, a: 1 }));
      return;
    }
    if (a.paused) a.play().catch(() => {}); else a.pause();
  };

  const step = (dir: 1 | -1) => {
    if (!current) return;
    const a = Math.min(ayahCount(current.s), Math.max(1, current.a + dir));
    setFollow(true);
    load({ s: current.s, a });
  };

  const onTime = (e: React.SyntheticEvent<HTMLAudioElement>) => {
    const a = e.currentTarget;
    if (a !== cur() || !(a.duration > 0)) return;
    const effectiveDur = a.duration - (reciter.trailingSilence || 0);
    setWithin(Math.min(1, a.currentTime / effectiveDur));
    const remaining = effectiveDur - a.currentTime;
    if (remaining > 0 && remaining < 6) {
      const o = other();
      if (o && nextTrack.current) {
        if (o.readyState < 1) o.load();
        else if (o.readyState < 3 && remaining < 3) o.load();
      }
      if (remaining < 0.5 && !earlyAdvanceTimer.current && o && o.readyState >= 3 && nextTrack.current) {
        const delay = Math.max(0, (remaining - 0.05) * 1000);
        earlyAdvanceTimer.current = window.setTimeout(() => {
          earlyAdvanceTimer.current = 0;
          if (a === cur() && !a.paused) advance(a);
        }, delay);
      }
    }
  };

  const onEnded = (e: React.SyntheticEvent<HTMLAudioElement>) => {
    if (earlyAdvanceTimer.current) { clearTimeout(earlyAdvanceTimer.current); earlyAdvanceTimer.current = 0; }
    advance(e.currentTarget);
  };

  const advance = (el: HTMLAudioElement) => {
    if (el !== cur()) return;
    const trk = track.current;
    if (!trk) return;
    plays.current += 1;
    const up = upcoming(trk);
    if (!up) { setWithin(0); setPlaying(false); track.current = null; return; }
    const o = other();
    const ready = nextTrack.current;
    if (o && ready && ready.ref.s === up.ref.s && ready.ref.a === up.ref.a && ready.basmala === up.basmala && o.getAttribute("src")) {
      const switchTo = () => {
        el.pause();
        activeB.current = !activeB.current;
        track.current = up;
        urlIndex.current = 0;
        setCurrent(up.ref);
        setWithin(0);
        o.currentTime = 0;
        o.playbackRate = speed;
        o.play().catch(() => {});
        prepareNext(up);
      };
      if (o.readyState >= 3) { switchTo(); return; }
      setLoading(true);
      const onReady = () => { o.removeEventListener("canplay", onReady); clearTimeout(tm); setLoading(false); switchTo(); };
      o.addEventListener("canplay", onReady);
      if (o.readyState === 0) o.load();
      const tm = setTimeout(() => { o.removeEventListener("canplay", onReady); load(up.ref, up.basmala); }, 4000);
    } else load(up.ref, up.basmala);
  };

  const onError = (e: React.SyntheticEvent<HTMLAudioElement>) => {
    if (e.currentTarget !== cur()) { nextTrack.current = null; return; }
    const trk = track.current;
    if (!trk) return;
    const urls = srcs(trk.ref, trk.basmala);
    if (urlIndex.current + 1 < urls.length) {
      urlIndex.current += 1;
      audio.current!.src = blobUrl(urls[urlIndex.current]);
      audio.current!.play().catch(() => {});
    } else {
      setAudioError(true);
      setLoading(false);
      setPlaying(false);
    }
  };

  // Follow the recitation: turn to its page, then bring the ayah into view.
  useEffect(() => {
    if (!playing || !current || !follow || !starts) return;
    const p = pageOf(current);
    if (p !== page) { nav(`/quran/${current.s}?p=${p}`, { replace: true }); return; }
    document.getElementById(`ayah-${current.s}-${current.a}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [current, playing, follow, page, starts]); // eslint-disable-line react-hooks/exhaustive-deps

  // Reading on your own while listening (scrolling, keys) pauses following.
  useEffect(() => {
    if (!playing) return;
    const stopFollowing = () => setFollow(false);
    const onKey = (e: KeyboardEvent) => { if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(e.key)) stopFollowing(); };
    window.addEventListener("wheel", stopFollowing, { passive: true });
    window.addEventListener("touchmove", stopFollowing, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", stopFollowing);
      window.removeEventListener("touchmove", stopFollowing);
      window.removeEventListener("keydown", onKey);
    };
  }, [playing]);

  // Page turning with the keyboard (mushaf is right-to-left: ← next, → previous).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, [role=listbox], .sel-trigger")) return;
      if (e.key === "ArrowLeft") { setFollow(false); goPage(page + 1); }
      if (e.key === "ArrowRight") { setFollow(false); goPage(page - 1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [page, goPage]);

  // Swipe to turn pages on phones (swipe right → next page, as in a printed mushaf).
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => { swipe.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; };
  const onTouchEnd = (e: React.TouchEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.changedTouches[0].clientX - s.x;
    const dy = e.changedTouches[0].clientY - s.y;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) { setFollow(false); goPage(page + (dx > 0 ? 1 : -1)); }
  };

  // Lock-screen / headset controls.
  useEffect(() => {
    if (!("mediaSession" in navigator) || !current || !surahs) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: `${surahs[current.s - 1].nameAr} · ${arabicDigits(current.a)}`,
      artist: lang === "ar" ? reciter.ar : reciter.en,
      album: t("appName"),
      artwork: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    });
    navigator.mediaSession.setActionHandler("play", () => audio.current?.play());
    navigator.mediaSession.setActionHandler("pause", () => audio.current?.pause());
    navigator.mediaSession.setActionHandler("previoustrack", () => step(-1));
    navigator.mediaSession.setActionHandler("nexttrack", () => step(1));
    // Lock-screen seek bar (within the ayah being recited).
    navigator.mediaSession.setActionHandler("seekto", (d) => { const a = cur(); if (a && d.seekTime != null) a.currentTime = d.seekTime; });
    const a = cur();
    if (a && Number.isFinite(a.duration) && a.duration > 0) {
      try { navigator.mediaSession.setPositionState({ duration: a.duration, position: Math.min(a.currentTime, a.duration), playbackRate: a.playbackRate || 1 }); } catch { /* ignore */ }
    }
  }); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => {
    audioA.current?.pause(); audioB.current?.pause();
    blobCache.current.forEach(u => URL.revokeObjectURL(u)); blobCache.current.clear();
  }, []);

  const onAyahClick = (r: Ref) => {
    if (memorize && !revealed.has(key(r))) { setRevealed(new Set(revealed).add(key(r))); return; }
    playFrom(r);
  };

  const resumeFollow = () => {
    setFollow(true);
    if (current && pageOf(current) !== page) nav(`/quran/${current.s}?p=${pageOf(current)}`, { replace: true });
    else if (current) document.getElementById(`ayah-${current.s}-${current.a}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  };

  const shareAyahImage = useCallback(async () => {
    if (!current || !surahs) return;
    const st = textOf(current.s);
    if (!st) return;
    const ayahText = st.ayahs[current.a - 1];
    const surahName = surahs[current.s - 1].nameAr;
    const W = 1080, H = 1080;
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const ctx = c.getContext("2d")!;
    // Rich gradient background
    const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W * 0.75);
    g.addColorStop(0, "#0d4a38"); g.addColorStop(0.6, "#0a3d2e"); g.addColorStop(1, "#071f17");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Subtle diamond pattern overlay
    ctx.globalAlpha = 0.04;
    for (let y = 0; y < H; y += 40) for (let x = 0; x < W; x += 40) {
      ctx.beginPath(); ctx.moveTo(x + 20, y); ctx.lineTo(x + 40, y + 20); ctx.lineTo(x + 20, y + 40); ctx.lineTo(x, y + 20); ctx.closePath(); ctx.fillStyle = "#d4ae52"; ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Double gold border with corner decorations
    ctx.strokeStyle = "#d4ae5255"; ctx.lineWidth = 1.5;
    ctx.strokeRect(28, 28, W - 56, H - 56);
    ctx.strokeStyle = "#d4ae5233"; ctx.lineWidth = 1;
    ctx.strokeRect(38, 38, W - 76, H - 76);
    const corner = (cx: number, cy: number) => { ctx.fillStyle = "#d4ae5244"; ctx.beginPath(); ctx.arc(cx, cy, 12, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill(); };
    corner(38, 38); corner(W - 38, 38); corner(38, H - 38); corner(W - 38, H - 38);
    // Gold decorative line at top
    ctx.strokeStyle = "#d4ae5266"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(W * 0.25, 100); ctx.lineTo(W * 0.75, 100); ctx.stroke();
    ctx.fillStyle = "#d4ae52"; ctx.beginPath(); ctx.arc(W / 2, 100, 4, 0, Math.PI * 2); ctx.fill();
    // Bismillah
    ctx.fillStyle = "#d4ae52"; ctx.font = "bold 28px 'Amiri Quran', serif"; ctx.textAlign = "center"; ctx.direction = "rtl";
    ctx.fillText("﷽", W / 2, 140);
    // Ayah text — wrap lines
    const fontSize = ayahText.length > 200 ? 32 : ayahText.length > 100 ? 38 : 44;
    ctx.fillStyle = "#ffffff"; ctx.font = `${fontSize}px 'Amiri Quran', 'Traditional Arabic', serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.direction = "rtl";
    const words = ayahText.split(" ");
    const lines: string[] = []; let line = "";
    for (const w of words) {
      const test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > W - 140) { lines.push(line); line = w; } else line = test;
    }
    if (line) lines.push(line);
    const lh = fontSize * 1.65, maxLines = Math.floor((H - 340) / lh);
    const visLines = lines.slice(0, maxLines);
    if (lines.length > maxLines) visLines[maxLines - 1] += " ...";
    const totalH = visLines.length * lh;
    const startY = (H - totalH) / 2 + 20;
    for (let i = 0; i < visLines.length; i++) ctx.fillText(visLines[i], W / 2, startY + i * lh);
    // Ayah end marker
    ctx.fillStyle = "#d4ae52"; ctx.font = `${fontSize}px 'Amiri Quran', serif`;
    ctx.fillText(`﴿${arabicDigits(current.a)}﴾`, W / 2, startY + visLines.length * lh + 10);
    // Gold decorative line at bottom
    ctx.strokeStyle = "#d4ae5266"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(W * 0.25, H - 130); ctx.lineTo(W * 0.75, H - 130); ctx.stroke();
    ctx.fillStyle = "#d4ae52"; ctx.beginPath(); ctx.arc(W / 2, H - 130, 4, 0, Math.PI * 2); ctx.fill();
    // Surah reference
    ctx.fillStyle = "#d4ae52"; ctx.font = "bold 24px 'Amiri Quran', serif"; ctx.direction = "rtl";
    ctx.fillText(`سورة ${surahName}`, W / 2, H - 95);
    // Branding
    ctx.fillStyle = "#ffffff66"; ctx.font = "16px sans-serif"; ctx.direction = "ltr";
    ctx.fillText("TilawaSpace - مجتمع تلاوة", W / 2, H - 55);
    c.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], `ayah-${current.s}-${current.a}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch { /* cancelled */ } }
      else { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); URL.revokeObjectURL(a.href); }
    }, "image/png");
  }, [current, surahs, textOf]);

  if (!meta || !surahs || !starts || segments.length === 0) return pagesQ.isError ? <div className="card"><p className="alert alert-error">{t("reader.loadError")}</p></div> : <Spinner kind="text" />;
  const loadingText = segments.some((sg) => !textOf(sg.s));
  const pageNav = (where: "top" | "bottom") => (
    <div className={`page-nav page-nav-${where}`}>
      <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => { setFollow(false); goPage(page - 1); }} aria-label={t("reader.prevPage")}>
        {lang === "ar" ? <CaretRight size={16} /> : <CaretLeft size={16} />} <span className="pn-label">{t("reader.prevPage")}</span>
      </button>
      <span className="page-num">{t("reader.pageN", { n: lang === "ar" ? arabicDigits(page) : page, total: lang === "ar" ? arabicDigits(TOTAL_PAGES) : TOTAL_PAGES })}</span>
      <button className="btn btn-ghost btn-sm" disabled={page >= TOTAL_PAGES} onClick={() => { setFollow(false); goPage(page + 1); }} aria-label={t("reader.nextPage")}>
        <span className="pn-label">{t("reader.nextPage")}</span> {lang === "ar" ? <CaretLeft size={16} /> : <CaretRight size={16} />}
      </button>
    </div>
  );

  return (
    <div className="reader">
      <div className="reader-tools card">
        <Select value={n} onChange={(e) => { stop(); setCurrent(null); nav(`/quran/${e.target.value}`); }} aria-label={t("util.surahs")}>
          {surahs.map((s) => <option key={s.number} value={s.number}>{s.number}. {lang === "ar" ? s.nameAr : s.nameTranslit}</option>)}
        </Select>
        <Select value={reciterId} onChange={(e) => { setReciterId(e.target.value); stop(); }} aria-label={t("reader.reciter")}>
          {RECITERS.map((r) => (
            <option key={r.id} value={r.id}>
              {lang === "ar" ? r.ar : r.en}
              {r.missing?.length ? (lang === "ar" ? ` (${arabicDigits(114 - r.missing.length)} سورة)` : ` (${114 - r.missing.length} surahs)`) : ""}
            </option>
          ))}
        </Select>
        <div className="row gap-xs">
          <button className="btn-icon" onClick={() => setSize((s) => Math.max(1.3, +(s - 0.15).toFixed(2)))} aria-label={t("reader.smaller")} title={t("reader.smaller")}><TextAa size={16} /></button>
          <button className="btn-icon" onClick={() => setSize((s) => Math.min(3.2, +(s + 0.15).toFixed(2)))} aria-label={t("reader.bigger")} title={t("reader.bigger")}><TextAa size={24} /></button>
          <button className={`btn-icon ${memorize ? "on" : ""}`} onClick={() => { setMemorize(!memorize); setRevealed(new Set()); }} aria-pressed={memorize} title={t("reader.memorize")} aria-label={t("reader.memorize")}>
            {memorize ? <EyeSlash size={20} /> : <Eye size={20} />}
          </button>
          <button className={`btn-icon ${showEn ? "on" : ""}`} onClick={() => setShowEn(!showEn)} aria-pressed={showEn} title={lang === "ar" ? "الترجمة الإنجليزية" : "English translation"} aria-label={lang === "ar" ? "الترجمة الإنجليزية" : "English translation"}>
            <Translate size={20} />
          </button>
          <button className={`btn-icon ${showTafsir ? "on" : ""}`} onClick={() => setShowTafsir(!showTafsir)} aria-pressed={showTafsir} title={lang === "ar" ? "التفسير الميسر" : "Tafsir (Arabic)"} aria-label={lang === "ar" ? "التفسير الميسر" : "Tafsir (Arabic)"}>
            <BookOpenText size={20} />
          </button>
          {current && <button className="btn-icon" onClick={shareAyahImage} title={lang === "ar" ? "مشاركة الآية كصورة" : "Share ayah as image"} aria-label={lang === "ar" ? "مشاركة الآية كصورة" : "Share ayah as image"}>
            <Export size={20} />
          </button>}
        </div>
      </div>
      {memorize && <p className="alert alert-info small">{t("reader.memorizeHint")}</p>}

      {pageNav("top")}
      <article className="card mushaf mushaf-page" style={{ ["--qsize" as string]: `${size}rem` }} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} aria-label={t("reader.pageN", { n: page, total: TOTAL_PAGES })}>
        {loadingText ? <Spinner kind="text" /> : segments.map((sg) => {
          const st = textOf(sg.s)!;
          const sm = surahs[sg.s - 1];
          return (
            <section key={sg.s} className="mushaf-seg">
              {sg.from === 1 && (
                <header className="surah-banner">
                  <h2 className="quran-font">سُورَةُ {sm.nameAr}</h2>
                  <span className="small">{lang === "en" && <>{sm.nameTranslit} · </>}{t(st.type === "meccan" ? "reader.meccan" : "reader.medinan")} · {t("util.ayahs", { n: fmtNum(sm.ayahs) })}</span>
                </header>
              )}
              {sg.from === 1 && sg.s !== 1 && sg.s !== 9 && textOf(1) && <p className="basmala quran-font">{textOf(1)!.ayahs[0]}</p>}
              {perAyah ? (
                <div className="ayah-list">
                  {st.ayahs.slice(sg.from - 1, sg.to).map((text, i) => {
                    const r = { s: sg.s, a: sg.from + i };
                    const isCurrent = current && current.s === r.s && current.a === r.a;
                    const en = showEn ? enOf(r.s, r.a) : undefined;
                    const tf = showTafsir ? tafsirOf(r.s, r.a) : undefined;
                    return (
                      <div key={r.a} id={`ayah-${r.s}-${r.a}`} className={`ayah-block ${isCurrent ? "current" : ""}`}>
                        <p className={`ayah-ar quran-font ${memorize && !revealed.has(key(r)) ? "hidden" : ""}`} dir="rtl" lang="ar" role="button" tabIndex={0}
                          onClick={() => onAyahClick(r)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onAyahClick(r))}>
                          {text}<span className="ayah-num" aria-hidden>﴿{arabicDigits(r.a)}﴾</span>
                        </p>
                        {showEn && <p className="ayah-en" dir="ltr" lang="en">{en ?? "…"}</p>}
                        {showTafsir && <p className="ayah-tafsir" dir="rtl" lang="ar"><strong>التفسير: </strong>{tf ?? "…"}</p>}
                      </div>
                    );
                  })}
                </div>
              ) : (
              <p className="mushaf-text quran-font" dir="rtl" lang="ar">
                {st.ayahs.slice(sg.from - 1, sg.to).map((text, i) => {
                  const r = { s: sg.s, a: sg.from + i };
                  const linked = range && r.s === n && r.a >= range[0] && r.a <= range[1];
                  const isCurrent = current && current.s === r.s && current.a === r.a;
                  return (
                    <span
                      key={r.a}
                      id={`ayah-${r.s}-${r.a}`}
                      className={`ayah ${isCurrent ? "current" : ""} ${linked ? "linked" : ""} ${memorize && !revealed.has(key(r)) ? "hidden" : ""}`}
                      onClick={() => onAyahClick(r)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onAyahClick(r))}
                      aria-label={`${sm.nameAr} ${t("reader.ayahN", { n: r.a })}`}
                    >
                      {text}<span className="ayah-num" aria-hidden>﴿{arabicDigits(r.a)}﴾</span>{" "}
                    </span>
                  );
                })}
              </p>
              )}
            </section>
          );
        })}
        <footer className="mushaf-foot">{lang === "ar" ? arabicDigits(page) : page}</footer>
      </article>
      {pageNav("bottom")}
      <p className="small muted reader-source">{t("reader.source")} · {t("reader.swipeHint")}
        {showEn && <> · {lang === "ar" ? "الترجمة: صحيح إنترناشونال (tanzil.net)" : "Translation: Saheeh International (tanzil.net)"}</>}
        {showTafsir && <> · {lang === "ar" ? "التفسير الميسر — مجمع الملك فهد" : "Tafsir al-Muyassar — King Fahd Complex"}</>}
      </p>

      <div className="reader-player" role="region" aria-label={t("reader.player")}>
        {[audioA, audioB].map((r, i) => (
          <audio
            key={i}
            ref={r}
            preload="auto"
            onPlay={(e) => { if (e.currentTarget === cur()) setPlaying(true); }}
            onPause={(e) => { if (e.currentTarget === cur() && !e.currentTarget.ended) setPlaying(false); }}
            onPlaying={(e) => { if (e.currentTarget === cur()) setLoading(false); }}
            onWaiting={(e) => { if (e.currentTarget === cur()) setLoading(true); }}
            onCanPlay={(e) => { if (e.currentTarget === cur()) setLoading(false); }}
            onTimeUpdate={onTime}
            onEnded={onEnded}
            onError={onError}
          />
        ))}
        <div className="rp-info">
          <SpeakerHigh size={18} className="muted" aria-hidden />
          <span className="small">
            {audioError ? (
              <span className="danger-text"><WarningCircle size={14} weight="fill" /> {t("reader.audioError")}</span>
            ) : current ? (
              <>{surahs[current.s - 1].nameAr} · {t("reader.ayahN", { n: current.a })}</>
            ) : (
              t("reader.tapToListen")
            )}
          </span>
          {playing && !follow && current && (
            <button className="rp-chip on rp-follow" onClick={resumeFollow} title={t("reader.follow")} aria-label={t("reader.follow")}><Crosshair size={16} weight="bold" /><span className="rp-follow-label">{t("reader.follow")}</span></button>
          )}
        </div>
        {current && track.current && (() => {
          const count = ayahCount(current.s);
          const value = current.a - 1 + within;
          return (
            <div className="rp-seek" dir="ltr">
              <span className="small muted">{lang === "ar" ? arabicDigits(current.a) : current.a}</span>
              <input
                type="range" min={0} max={count} step={0.01} value={value}
                style={{ ["--pct" as string]: `${(value / count) * 100}%` }}
                aria-label={t("audio.seek")}
                aria-valuetext={t("reader.ayahN", { n: current.a })}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  const a = Math.min(count, Math.floor(v) + 1);
                  if (a === current.a) { const el = cur(); if (el && el.duration > 0) el.currentTime = (v - (a - 1)) * el.duration; }
                  else { setFollow(true); load({ s: current.s, a }); }
                }}
              />
              <span className="small muted">{lang === "ar" ? arabicDigits(count) : count}</span>
            </div>
          );
        })()}
        <div className="rp-controls" dir="ltr">
          <button className="btn-icon" onClick={() => step(-1)} disabled={!current || current.a <= 1} aria-label={t("reader.prevAyah")}><SkipBack size={20} weight="fill" /></button>
          <button className="rp-play" onClick={toggle} aria-label={playing ? t("audio.pause") : t("audio.play")}>
            {loading && playing ? <span className="spinner-dot" /> : playing ? <Pause size={22} weight="fill" /> : <Play size={22} weight="fill" />}
          </button>
          <button className="btn-icon" onClick={() => step(1)} disabled={!current || current.a >= ayahCount(current.s)} aria-label={t("reader.nextAyah")}><SkipForward size={20} weight="fill" /></button>
        </div>
        <div className="rp-opts">
          <button className={`rp-chip ${repeat !== "off" ? "on" : ""}`} onClick={() => setRepeat(REPEATS[(REPEATS.indexOf(repeat) + 1) % REPEATS.length])}
            title={t(`reader.repeat.${repeat}`)} aria-label={t(`reader.repeat.${repeat}`)} aria-pressed={repeat !== "off"}>
            {repeat === "ayah" ? <RepeatOnce size={16} weight="bold" /> : <Repeat size={16} weight={repeat === "surah" ? "bold" : "regular"} />}
            {repeat !== "off" && <span>{t(`reader.repeatShort.${repeat}`)}</span>}
          </button>
          <button className="rp-chip" onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])} title={t("audio.speed")} aria-label={t("audio.speed")}>{speed}×</button>
        </div>
      </div>
    </div>
  );
}

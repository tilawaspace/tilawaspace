import { useEffect, useMemo, useState } from "react";
import { useI18n } from "../../lib/i18n";
import type { Surah } from "../../lib/types";
import { CountingGame, LettersGame, MannersGame, OddOneOutGame, PatternsGame, SequenceGame } from "./FunGames";

/**
 * Memorization-friendly games that use only surah names, order, numbers and ayah counts —
 * never Quran text — so there is no risk of showing a wrong word of the Quran.
 */
export type GameId =
  | "SURAH_ORDER" | "AYAH_COUNT" | "NEXT_SURAH" | "MEMORY_MATCH"
  | "LETTERS" | "COUNTING" | "PATTERNS" | "ODD_ONE_OUT" | "SEQUENCE" | "MANNERS";
/** `surahs` is the part of the Quran the child chose (at least 6 surahs, mushaf order); `all` is the whole mushaf. */
export interface GameProps { surahs: Surah[]; all: Surah[]; onFinish: (score: number, total: number) => void }

export const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
export const pick = <T,>(a: T[], n: number) => shuffle(a).slice(0, n);

function SurahName({ s, big }: { s: Surah; big?: boolean }) {
  const { lang } = useI18n();
  return (
    <span className={`kid-surah-name ${big ? "big" : ""}`}>
      <span className="arabic">{s.nameAr}</span>
      {lang === "en" && <small>{s.nameTranslit}</small>}
    </span>
  );
}

/** 1) Tap the surahs in their order in the mushaf. */
export function SurahOrderGame({ surahs, onFinish }: GameProps) {
  const { t } = useI18n();
  const round = useMemo(() => {
    const start = Math.floor(Math.random() * (surahs.length - 4));
    const seq = surahs.slice(start, start + 5);
    return { seq, cards: shuffle(seq) };
  }, [surahs]);
  const [done, setDone] = useState<number[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [shake, setShake] = useState<number | null>(null);
  const tap = (n: number) => {
    if (done.includes(n)) return;
    if (round.seq[done.length].number === n) {
      const next = [...done, n];
      setDone(next);
      if (next.length === round.seq.length) setTimeout(() => onFinish(Math.max(0, round.seq.length - mistakes), round.seq.length), 500);
    } else {
      setMistakes((m) => m + 1);
      setShake(n);
      setTimeout(() => setShake(null), 450);
    }
  };
  return (
    <div className="game">
      <p className="game-q">{t("game.orderQ")}</p>
      <div className="order-slots">{round.seq.map((s, i) => <span key={s.number} className={`slot ${i < done.length ? "filled" : ""}`}>{i < done.length ? s.nameAr : i + 1}</span>)}</div>
      <div className="game-cards">
        {round.cards.map((s) => (
          <button key={s.number} className={`game-card ${done.includes(s.number) ? "used" : ""} ${shake === s.number ? "shake" : ""}`} onClick={() => tap(s.number)} disabled={done.includes(s.number)}>
            <SurahName s={s} />
          </button>
        ))}
      </div>
      <p className="game-hint">{t("game.mistakes", { n: mistakes })}</p>
    </div>
  );
}

/** Shared multiple-choice runner for quiz-style games. */
export function Quiz({ questions, onFinish }: { questions: Array<{ prompt: React.ReactNode; options: Array<{ key: string; label: React.ReactNode }>; answer: string }>; onFinish: (s: number, t: number) => void }) {
  const { t } = useI18n();
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const q = questions[i];
  const choose = (k: string) => {
    if (chosen) return;
    setChosen(k);
    const correct = k === q.answer;
    const nextScore = score + (correct ? 1 : 0);
    if (correct) setScore(nextScore);
    setTimeout(() => {
      setChosen(null);
      if (i + 1 < questions.length) setI(i + 1);
      else onFinish(nextScore, questions.length);
    }, 900);
  };
  return (
    <div className="game">
      <div className="quiz-progress">{questions.map((_, j) => <span key={j} className={j < i ? "done" : j === i ? "now" : ""} />)}</div>
      <div className="game-q">{q.prompt}</div>
      <div className="quiz-options">
        {q.options.map((o) => (
          <button key={o.key} onClick={() => choose(o.key)} className={`quiz-option ${chosen && o.key === q.answer ? "right" : ""} ${chosen === o.key && o.key !== q.answer ? "wrong" : ""}`}>
            {o.label}
          </button>
        ))}
      </div>
      <p className="game-hint">{t("game.question", { n: i + 1, total: questions.length })}</p>
    </div>
  );
}

/** 2) How many ayahs does this surah have? */
export function AyahCountGame({ surahs, onFinish }: GameProps) {
  const { t } = useI18n();
  const questions = useMemo(() => pick(surahs, 5).map((s) => {
    const opts = new Set<number>([s.ayahs]);
    while (opts.size < 4) { const d = s.ayahs + (Math.floor(Math.random() * 13) - 6); if (d > 2 && d !== s.ayahs) opts.add(d); }
    return {
      prompt: <>{t("game.countQ")}<br /><SurahName s={s} big /></>,
      options: shuffle([...opts]).map((n) => ({ key: String(n), label: <span className="num">{n}</span> })),
      answer: String(s.ayahs),
    };
  }), [surahs, t]);
  return <Quiz questions={questions} onFinish={onFinish} />;
}

/** 3) Which surah comes next? */
export function NextSurahGame({ surahs, all, onFinish }: GameProps) {
  const { t } = useI18n();
  const questions = useMemo(() => pick(surahs.filter((s) => s.number < 114), 5).map((s) => {
    const next = all.find((x) => x.number === s.number + 1)!;
    // Distractors come from the same part of the Quran when possible, so the choice stays meaningful.
    const pool = surahs.filter((x) => x.number !== next.number && x.number !== s.number);
    const others = pick(pool.length >= 3 ? pool : all.filter((x) => x.number !== next.number && x.number !== s.number), 3);
    return {
      prompt: <>{t("game.nextQ")}<br /><SurahName s={s} big /></>,
      options: shuffle([next, ...others]).map((x) => ({ key: String(x.number), label: <SurahName s={x} /> })),
      answer: String(next.number),
    };
  }), [surahs, all, t]);
  return <Quiz questions={questions} onFinish={onFinish} />;
}

/** 4) Memory: match each surah's name with its number in the mushaf. */
export function MemoryMatchGame({ surahs, onFinish }: GameProps) {
  const { t } = useI18n();
  const cards = useMemo(() => shuffle(pick(surahs, 6).flatMap((s) => [
    { id: `n${s.number}`, pair: s.number, label: <span className="arabic">{s.nameAr}</span> },
    { id: `#${s.number}`, pair: s.number, label: <span className="num">{s.number}</span> },
  ])), [surahs]);
  const [open, setOpen] = useState<string[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  useEffect(() => {
    if (open.length !== 2) return;
    const [a, b] = open.map((id) => cards.find((c) => c.id === id)!);
    setMoves((m) => m + 1);
    const h = setTimeout(() => {
      if (a.pair === b.pair) setMatched((m) => [...m, a.pair]);
      setOpen([]);
    }, a.pair === b.pair ? 350 : 800);
    return () => clearTimeout(h);
  }, [open, cards]);
  useEffect(() => {
    if (matched.length === 6) {
      const extra = Math.max(0, moves - 6);
      setTimeout(() => onFinish(Math.max(0, 6 - Math.floor(extra / 2)), 6), 500);
    }
  }, [matched, moves, onFinish]);
  return (
    <div className="game">
      <p className="game-q">{t("game.memoryQ")}</p>
      <div className="memory-grid">
        {cards.map((c) => {
          const shown = open.includes(c.id) || matched.includes(c.pair);
          return (
            <button key={c.id} className={`memory-card ${shown ? "shown" : ""} ${matched.includes(c.pair) ? "matched" : ""}`}
              onClick={() => !shown && open.length < 2 && setOpen([...open, c.id])} aria-label={shown ? undefined : t("game.hidden")}>
              {shown ? c.label : "✦"}
            </button>
          );
        })}
      </div>
      <p className="game-hint">{t("game.moves", { n: moves })}</p>
    </div>
  );
}

export type GameGroup = "quran" | "fun";
export const GAME_LIST: Array<{ id: GameId; group: GameGroup; icon: string; color: string; Comp: (p: GameProps) => React.ReactElement }> = [
  { id: "SURAH_ORDER", group: "quran", icon: "🧩", color: "#3fae8a", Comp: SurahOrderGame },
  { id: "AYAH_COUNT", group: "quran", icon: "🔢", color: "#e6a23c", Comp: AyahCountGame },
  { id: "NEXT_SURAH", group: "quran", icon: "➡️", color: "#5b8def", Comp: NextSurahGame },
  { id: "MEMORY_MATCH", group: "quran", icon: "🃏", color: "#c46bd6", Comp: MemoryMatchGame },
  { id: "LETTERS", group: "fun", icon: "🔤", color: "#ef6b4a", Comp: LettersGame },
  { id: "COUNTING", group: "fun", icon: "🍎", color: "#2fb3a0", Comp: CountingGame },
  { id: "PATTERNS", group: "fun", icon: "🔴", color: "#7a6cf0", Comp: PatternsGame },
  { id: "ODD_ONE_OUT", group: "fun", icon: "🔍", color: "#e08a2e", Comp: OddOneOutGame },
  { id: "SEQUENCE", group: "fun", icon: "💡", color: "#d4567a", Comp: SequenceGame },
  { id: "MANNERS", group: "fun", icon: "🤲", color: "#3d8fd1", Comp: MannersGame },
];

import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "../../lib/i18n";
import { pick, Quiz, shuffle, type GameProps } from "./Games";

/**
 * Fun & learning games (not Quran-specific): Arabic letters, numbers, patterns,
 * categories, visual memory and good manners. Pictures use objects, food and nature.
 */
type L = { ar: string; en: string };

// ── 1) Arabic letters: which letter does the word start with? ──
const WORDS: Array<{ letter: string; word: string; emoji: string; en: string }> = [
  { letter: "ت", word: "تفاحة", emoji: "🍎", en: "apple" },
  { letter: "ب", word: "بيت", emoji: "🏠", en: "house" },
  { letter: "ش", word: "شمس", emoji: "☀️", en: "sun" },
  { letter: "ق", word: "قمر", emoji: "🌙", en: "moon" },
  { letter: "س", word: "سيارة", emoji: "🚗", en: "car" },
  { letter: "م", word: "موز", emoji: "🍌", en: "banana" },
  { letter: "ك", word: "كتاب", emoji: "📖", en: "book" },
  { letter: "ن", word: "نجمة", emoji: "⭐", en: "star" },
  { letter: "ج", word: "جبل", emoji: "⛰️", en: "mountain" },
  { letter: "ط", word: "طائرة", emoji: "✈️", en: "plane" },
  { letter: "ع", word: "عنب", emoji: "🍇", en: "grapes" },
  { letter: "ف", word: "فراولة", emoji: "🍓", en: "strawberry" },
  { letter: "ز", word: "زهرة", emoji: "🌸", en: "flower" },
  { letter: "ل", word: "ليمون", emoji: "🍋", en: "lemon" },
  { letter: "ح", word: "حقيبة", emoji: "🎒", en: "bag" },
  { letter: "د", word: "دراجة", emoji: "🚲", en: "bicycle" },
  { letter: "و", word: "وردة", emoji: "🌹", en: "rose" },
  { letter: "ي", word: "يد", emoji: "✋", en: "hand" },
  { letter: "خ", word: "خبز", emoji: "🍞", en: "bread" },
  { letter: "ص", word: "صاروخ", emoji: "🚀", en: "rocket" },
  { letter: "ث", word: "ثلج", emoji: "❄️", en: "snow" },
  { letter: "غ", word: "غيمة", emoji: "☁️", en: "cloud" },
  { letter: "ه", word: "هدية", emoji: "🎁", en: "gift" },
  { letter: "ر", word: "رسالة", emoji: "✉️", en: "letter" },
];
const LETTERS = [...new Set(WORDS.map((w) => w.letter)), "ذ", "ض", "ظ", "أ"];

export function LettersGame({ onFinish }: GameProps) {
  const { t, lang } = useI18n();
  const questions = useMemo(() => pick(WORDS, 5).map((w) => {
    const others = pick(LETTERS.filter((l) => l !== w.letter), 3);
    return {
      prompt: (
        <span className="fun-prompt">
          <span className="fun-emoji">{w.emoji}</span>
          <span className="arabic fun-word">{w.word}{lang === "en" && <small> ({w.en})</small>}</span>
          <span>{t("fun.lettersQ")}</span>
        </span>
      ),
      options: shuffle([w.letter, ...others]).map((l) => ({ key: l, label: <span className="arabic fun-letter">{l}</span> })),
      answer: w.letter,
    };
  }), [lang, t]);
  return <Quiz questions={questions} onFinish={onFinish} />;
}

// ── 2) Counting & adding ──
const THINGS = ["🍎", "🍊", "⭐", "🌸", "🍓", "🎈", "🍪", "🌙"];

export function CountingGame({ onFinish }: GameProps) {
  const { t, fmtNum } = useI18n();
  const questions = useMemo(() => Array.from({ length: 5 }, (_, i) => {
    const item = pick(THINGS, 1)[0];
    let answer: number;
    let prompt: React.ReactNode;
    if (i < 2) {
      answer = 3 + Math.floor(Math.random() * 7); // 3..9
      prompt = <span className="fun-prompt"><span className="fun-things">{item.repeat(answer)}</span><span>{t("fun.countQ")}</span></span>;
    } else {
      const a = 1 + Math.floor(Math.random() * 5);
      const b = 1 + Math.floor(Math.random() * 5);
      answer = a + b;
      prompt = (
        <span className="fun-prompt">
          <span className="fun-sum" dir="ltr"><span className="fun-things">{item.repeat(a)}</span><b>+</b><span className="fun-things">{item.repeat(b)}</span><b>=</b><b>?</b></span>
          <span>{t("fun.addQ")}</span>
        </span>
      );
    }
    const opts = new Set([answer]);
    while (opts.size < 4) { const d = answer + Math.floor(Math.random() * 7) - 3; if (d > 0 && d !== answer) opts.add(d); }
    return { prompt, options: shuffle([...opts]).map((n) => ({ key: String(n), label: <span className="num">{fmtNum(n)}</span> })), answer: String(answer) };
  }), [t, fmtNum]);
  return <Quiz questions={questions} onFinish={onFinish} />;
}

// ── 3) Patterns: what comes next? ──
const SYMBOLS = ["🔴", "🔵", "🟢", "🟡", "🟣", "⭐", "🌙", "🔺", "🟧"];
const SHAPES = [[0, 1], [0, 1, 2], [0, 0, 1], [0, 1, 1]];

export function PatternsGame({ onFinish }: GameProps) {
  const { t } = useI18n();
  const questions = useMemo(() => Array.from({ length: 5 }, (_, i) => {
    const shape = SHAPES[i % SHAPES.length];
    const syms = pick(SYMBOLS, 3);
    const len = shape.length === 3 ? 6 : 5;
    const seq = Array.from({ length: len + 1 }, (_, k) => syms[shape[k % shape.length]]);
    const answer = seq[len];
    // The right symbol, the pattern's other symbols, then random fillers — four distinct choices.
    const opts = [...new Set([answer, ...syms, ...shuffle(SYMBOLS)])].slice(0, 4);
    return {
      prompt: (
        <span className="fun-prompt">
          <span className="fun-pattern" dir="ltr">{seq.slice(0, len).map((s, k) => <span key={k}>{s}</span>)}<span className="fun-missing">?</span></span>
          <span>{t("fun.patternQ")}</span>
        </span>
      ),
      options: shuffle(opts).map((s) => ({ key: s, label: <span className="fun-emoji-sm">{s}</span> })),
      answer,
    };
  }), [t]);
  return <Quiz questions={questions} onFinish={onFinish} />;
}

// ── 4) Odd one out ──
const GROUPS: Array<{ name: L; items: string[] }> = [
  { name: { ar: "فواكه", en: "fruits" }, items: ["🍎", "🍌", "🍇", "🍓", "🍊", "🍉", "🍐", "🍒"] },
  { name: { ar: "مركبات", en: "vehicles" }, items: ["🚗", "🚌", "🚲", "✈️", "🚀", "🚂", "⛵", "🚒"] },
  { name: { ar: "السماء والطقس", en: "sky & weather" }, items: ["☀️", "🌙", "⭐", "☁️", "🌧️", "❄️", "🌈", "⚡"] },
  { name: { ar: "أدوات المدرسة", en: "school things" }, items: ["✏️", "📏", "📚", "🎒", "✂️", "🖍️", "📐"] },
  { name: { ar: "ملابس", en: "clothes" }, items: ["👕", "👖", "🧦", "🧢", "👟", "🧤", "🧣"] },
  { name: { ar: "خضروات", en: "vegetables" }, items: ["🥕", "🥦", "🌽", "🍅", "🥒", "🧅", "🥔"] },
];

export function OddOneOutGame({ onFinish }: GameProps) {
  const { t, lang } = useI18n();
  const questions = useMemo(() => Array.from({ length: 5 }, () => {
    const [main, other] = pick(GROUPS, 2);
    const odd = pick(other.items, 1)[0];
    return {
      prompt: <span className="fun-prompt"><span>{t("fun.oddQ")}</span><small className="muted">{t("fun.oddHint", { group: main.name[lang] })}</small></span>,
      options: shuffle([...pick(main.items, 3), odd]).map((s) => ({ key: s, label: <span className="fun-emoji-sm">{s}</span> })),
      answer: odd,
    };
  }), [t, lang]);
  return <Quiz questions={questions} onFinish={onFinish} />;
}

// ── 5) Light sequence (visual memory) ──
const PADS = [
  { icon: "⭐", color: "#f5b82e" },
  { icon: "🌙", color: "#5b8def" },
  { icon: "☀️", color: "#ef6b4a" },
  { icon: "💧", color: "#2fb3a0" },
];
const ROUNDS = 5;

export function SequenceGame({ onFinish }: GameProps) {
  const { t } = useI18n();
  const [seq, setSeq] = useState<number[]>(() => [Math.floor(Math.random() * 4), Math.floor(Math.random() * 4)]);
  const [lit, setLit] = useState<number | null>(null);
  const [showing, setShowing] = useState(true);
  const [pos, setPos] = useState(0);
  const [round, setRound] = useState(0);
  const [miss, setMiss] = useState<number | null>(null);
  const done = useRef(false);

  // Play the sequence, then let the child repeat it.
  useEffect(() => {
    setShowing(true);
    setPos(0);
    const timers: number[] = [];
    seq.forEach((p, i) => {
      timers.push(window.setTimeout(() => setLit(p), 700 + i * 750));
      timers.push(window.setTimeout(() => setLit(null), 700 + i * 750 + 480));
    });
    timers.push(window.setTimeout(() => setShowing(false), 700 + seq.length * 750));
    return () => timers.forEach(clearTimeout);
  }, [seq]);

  const finish = (score: number) => {
    if (done.current) return;
    done.current = true;
    setTimeout(() => onFinish(score, ROUNDS), 700);
  };

  const press = (p: number) => {
    if (showing || done.current) return;
    setLit(p);
    setTimeout(() => setLit(null), 220);
    if (seq[pos] !== p) {
      setMiss(p);
      finish(round);
      return;
    }
    if (pos + 1 < seq.length) { setPos(pos + 1); return; }
    const next = round + 1;
    setRound(next);
    if (next >= ROUNDS) { finish(next); return; }
    setShowing(true);
    setTimeout(() => setSeq((s) => [...s, Math.floor(Math.random() * 4)]), 500);
  };

  return (
    <div className="game">
      <div className="quiz-progress">{Array.from({ length: ROUNDS }, (_, j) => <span key={j} className={j < round ? "done" : j === round ? "now" : ""} />)}</div>
      <p className="game-q">{showing ? t("fun.seqWatch") : t("fun.seqRepeat", { n: seq.length })}</p>
      <div className="seq-pads">
        {PADS.map((pad, i) => (
          <button
            key={i}
            className={`seq-pad ${lit === i ? "lit" : ""} ${miss === i ? "wrong" : ""}`}
            style={{ ["--pad" as string]: pad.color }}
            onClick={() => press(i)}
            disabled={showing}
            aria-label={pad.icon}
          >
            <span>{pad.icon}</span>
          </button>
        ))}
      </div>
      <p className="game-hint">{t("fun.seqLength", { n: seq.length })}</p>
    </div>
  );
}

// ── 6) Good manners (adab) ──
const MANNERS: Array<{ q: L; answer: string; wrong: string[] }> = [
  { q: { ar: "ماذا نقول قبل الأكل؟", en: "What do we say before eating?" }, answer: "بسم الله", wrong: ["الحمد لله", "سبحان الله", "إن شاء الله"] },
  { q: { ar: "ماذا نقول بعد الأكل؟", en: "What do we say after eating?" }, answer: "الحمد لله", wrong: ["بسم الله", "ما شاء الله", "السلام عليكم"] },
  { q: { ar: "ماذا تقول عندما تعطس؟", en: "What do you say when you sneeze?" }, answer: "الحمد لله", wrong: ["يرحمك الله", "بسم الله", "إن شاء الله"] },
  { q: { ar: "عطس صديقك وقال «الحمد لله»، ماذا تقول له؟", en: "Your friend sneezed and said “Alhamdulillah”. What do you say?" }, answer: "يرحمك الله", wrong: ["بسم الله", "جزاك الله خيرًا", "الله أكبر"] },
  { q: { ar: "ماذا نقول عندما نلتقي بأحد؟", en: "What do we say when we meet someone?" }, answer: "السلام عليكم", wrong: ["الحمد لله", "إن شاء الله", "بسم الله"] },
  { q: { ar: "قال لك أحدهم «السلام عليكم»، بماذا تردّ؟", en: "Someone says “Assalamu alaikum”. How do you reply?" }, answer: "وعليكم السلام", wrong: ["الحمد لله", "يرحمك الله", "ما شاء الله"] },
  { q: { ar: "ساعدك أحدهم، ماذا تقول له؟", en: "Someone helped you. What do you say?" }, answer: "جزاك الله خيرًا", wrong: ["يرحمك الله", "إن شاء الله", "بسم الله"] },
  { q: { ar: "ماذا نقول عندما ننوي فعل شيء غدًا؟", en: "What do we say when we plan to do something tomorrow?" }, answer: "إن شاء الله", wrong: ["ما شاء الله", "الحمد لله", "يرحمك الله"] },
  { q: { ar: "رأيت شيئًا جميلًا، ماذا تقول؟", en: "You saw something beautiful. What do you say?" }, answer: "ما شاء الله", wrong: ["إن شاء الله", "يرحمك الله", "وعليكم السلام"] },
  { q: { ar: "ماذا نقول عندما نُصاب بشيء يحزننا؟", en: "What do we say when something sad happens?" }, answer: "إنا لله وإنا إليه راجعون", wrong: ["ما شاء الله", "بسم الله", "السلام عليكم"] },
  { q: { ar: "ماذا نقول قبل النوم؟", en: "What do we say before sleeping?" }, answer: "باسمك اللهم أموت وأحيا", wrong: ["الحمد لله الذي أحيانا", "جزاك الله خيرًا", "وعليكم السلام"] },
  { q: { ar: "بأي يد نأكل؟", en: "Which hand do we eat with?" }, answer: "✋ اليمنى", wrong: ["🤚 اليسرى"] },
];

export function MannersGame({ onFinish }: GameProps) {
  const { t, lang } = useI18n();
  const questions = useMemo(() => pick(MANNERS, 5).map((m) => ({
    prompt: <span className="fun-prompt"><span className="fun-emoji">🤲</span><span>{m.q[lang]}</span></span>,
    options: shuffle([m.answer, ...m.wrong]).map((a) => ({ key: a, label: <span className="arabic fun-phrase">{a === "✋ اليمنى" && lang === "en" ? "✋ Right" : a === "🤚 اليسرى" && lang === "en" ? "🤚 Left" : a}</span> })),
    answer: m.answer,
  })), [lang]);
  return (
    <>
      <Quiz questions={questions} onFinish={onFinish} />
      <p className="game-hint">{t("fun.mannersHint")}</p>
    </>
  );
}

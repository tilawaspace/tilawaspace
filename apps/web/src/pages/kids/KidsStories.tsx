import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useI18n } from "../../lib/i18n";

/**
 * Stories for children: the prophets (from the Quran), the Prophet's life ﷺ, authentic hadith, and a young
 * Muslim's manners. A picture book: one scene and a few lines per page. Scenes only — never a picture of a
 * prophet or a companion. Shared with the app (public/kids/stories.json).
 */
interface StoryPage { ar: string; en: string; scene: string }
export interface Story {
  id: string; cat: string; colors: [string, string]; cover: string;
  titleAr: string; titleEn: string; pages: StoryPage[];
  lessonAr: string; lessonEn: string; sourceAr: string; sourceEn: string;
}
interface Category { id: string; ar: string; en: string; icon: string }
interface StoriesFile { categories: Category[]; stories: Story[] }

const READ_KEY = (child: string) => `tilawa.kids.storiesRead.${child}`;
const readSet = (child: string): Set<string> => {
  try { return new Set(JSON.parse(localStorage.getItem(READ_KEY(child)) ?? "[]") as string[]); } catch { return new Set(); }
};

export function useStories() {
  return useQuery({ queryKey: ["kids-stories"], queryFn: async () => (await (await fetch("/kids/stories.json")).json()) as StoriesFile, staleTime: Infinity });
}

export function KidsStories({ childId }: { childId: string }) {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const { data, isLoading, isError, refetch } = useStories();
  const [open, setOpen] = useState<Story | null>(null);
  const [cat, setCat] = useState<string>("all");
  const [read, setRead] = useState(() => readSet(childId));
  const done = (id: string) => {
    const next = new Set(read).add(id);
    setRead(next);
    try { localStorage.setItem(READ_KEY(childId), JSON.stringify([...next])); } catch { /* ignore */ }
  };
  useEffect(() => { window.scrollTo({ top: 0 }); }, [open]);

  if (open) return <StoryReader story={open} ar={ar} onClose={() => setOpen(null)} onDone={() => done(open.id)} />;
  if (isLoading) return <div className="ks-loading"><span className="tv-spinner" /></div>;
  if (isError || !data) return <div className="ks-loading"><p>{ar ? "تعذّر تحميل القصص" : "Couldn't load the stories"}</p><button className="kids-btn" onClick={() => refetch()}>{ar ? "إعادة المحاولة" : "Try again"}</button></div>;

  const shown = data.stories.filter((s) => cat === "all" || s.cat === cat);
  return (
    <section className="kids-stories">
      <div className="kl-head">
        <span className="kl-ico">📚</span>
        <div>
          <h2>{ar ? "قصص وعِبَر" : "Stories & lessons"}</h2>
          <p>{ar ? `${data.stories.length} قصة من القرآن والسنّة وأخلاق المسلم الصغير` : `${data.stories.length} stories from the Quran, the Sunnah and good manners`} · {ar ? `قرأتَ ${read.size}` : `${read.size} read`} ⭐</p>
        </div>
      </div>
      <div className="ks-cats" role="tablist">
        <button role="tab" aria-selected={cat === "all"} className={cat === "all" ? "on" : ""} onClick={() => setCat("all")}>✨ {ar ? "الكل" : "All"}</button>
        {data.categories.map((c) => (
          <button key={c.id} role="tab" aria-selected={cat === c.id} className={cat === c.id ? "on" : ""} onClick={() => setCat(c.id)}>{c.icon} {ar ? c.ar : c.en}</button>
        ))}
      </div>
      <div className="ks-grid">
        {shown.map((s) => (
          <button key={s.id} className="ks-card" onClick={() => setOpen(s)} style={{ ["--c1" as string]: s.colors[0], ["--c2" as string]: s.colors[1] }}>
            <span className="ks-cover" aria-hidden>{s.cover}</span>
            {read.has(s.id) && <span className="ks-read" aria-label={ar ? "مقروءة" : "Read"}>⭐</span>}
            <strong>{ar ? s.titleAr : s.titleEn}</strong>
            <small>{ar ? `${s.pages.length} صفحات` : `${s.pages.length} pages`}</small>
          </button>
        ))}
      </div>
    </section>
  );
}

function StoryReader({ story, ar, onClose, onDone }: { story: Story; ar: boolean; onClose: () => void; onDone: () => void }) {
  const [i, setI] = useState(0);
  const last = story.pages.length; // the lesson page comes after the story's pages
  const atEnd = i === last;
  useEffect(() => { if (atEnd) onDone(); }, [atEnd]); // eslint-disable-line react-hooks/exhaustive-deps
  const p = story.pages[Math.min(i, last - 1)];
  const sparkles = useMemo(() => Array.from({ length: 7 }, (_, k) => ({ x: (k * 37 + 11) % 92, y: (k * 53 + 7) % 70, d: (k % 4) * 0.6 })), []);
  const go = (d: number) => setI((n) => Math.max(0, Math.min(last, n + d)));
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") go(ar ? 1 : -1);
      else if (e.key === "ArrowRight") go(ar ? -1 : 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ar]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className="story" style={{ ["--c1" as string]: story.colors[0], ["--c2" as string]: story.colors[1] }}>
      <div className="story-top">
        <button className="kt-back" onClick={onClose}>{ar ? "→ القصص" : "← Stories"}</button>
        <h2>{ar ? story.titleAr : story.titleEn}</h2>
      </div>
      <div className="story-scene" aria-hidden>
        {sparkles.map((s, k) => <span key={k} className="story-spark" style={{ left: `${s.x}%`, top: `${s.y}%`, animationDelay: `${s.d}s` }}>✦</span>)}
        <span key={i} className="story-emoji">{atEnd ? "🏆" : p.scene}</span>
        <span className="story-hill" />
      </div>
      <div className="story-page" key={`t${i}`}>
        {atEnd ? (
          <>
            <h3>{ar ? "💡 العبرة" : "💡 The lesson"}</h3>
            <p className="story-text">{ar ? story.lessonAr : story.lessonEn}</p>
            <p className="story-source">📖 {ar ? story.sourceAr : story.sourceEn}</p>
            <p className="story-cheer">{ar ? "أحسنت! أتممتَ القصة ⭐" : "Well done! You finished the story ⭐"}</p>
          </>
        ) : (
          <p className="story-text" dir={ar ? "rtl" : "ltr"}>{ar ? p.ar : p.en}</p>
        )}
      </div>
      <div className="story-nav">
        <button className="kids-btn secondary" onClick={() => go(-1)} disabled={i === 0}>{ar ? "→ السابق" : "← Back"}</button>
        <div className="story-dots" aria-label={ar ? `صفحة ${i + 1} من ${last + 1}` : `Page ${i + 1} of ${last + 1}`}>
          {Array.from({ length: last + 1 }, (_, k) => <span key={k} className={k === i ? "on" : k < i ? "past" : ""} />)}
        </div>
        {atEnd
          ? <button className="kids-btn" onClick={onClose}>{ar ? "قصة أخرى 📚" : "Another story 📚"}</button>
          : <button className="kids-btn" onClick={() => go(1)} autoFocus>{ar ? "التالي ←" : "Next →"}</button>}
      </div>
    </section>
  );
}

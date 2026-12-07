import { useState, useSyncExternalStore } from "react";
import { DailyTasksCard } from "./DailyTasks";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUp } from "@phosphor-icons/react";
import { api } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { useAuth } from "../lib/auth";
import type { Opportunity, Page, Post, UserSummary } from "../lib/types";
import { Composer } from "../components/Composer";
import { PostCard, QuranRef } from "../components/PostCard";
import { InfiniteList, Tabs, UserLink } from "../components/ui";
import { TwoCol } from "../components/Layout";
import { AppBadges } from "../components/AppBadges";
import { PushPrompt } from "../components/PushPrompt";
import { PrayerNowBanner } from "../components/Adhan";
import { arabicDigits, useSurahText } from "../lib/quran";
import "@fontsource/amiri-quran/400.css";

function DailyAyahText({ surah, ayah }: { surah: number; ayah: number }) {
  const text = useSurahText(surah);
  const a = text.data?.ayahs[ayah - 1];
  if (!a) return null;
  return <p className="daily-ayah quran-font" dir="rtl" lang="ar">{a} <span className="ayah-num">﴿{arabicDigits(ayah)}﴾</span></p>;
}

export function DailyCard() {
  const { t, lang } = useI18n();
  const q = useQuery({
    queryKey: ["daily"],
    queryFn: () => api<{ ayah: { surah: { number: number }; ayah: number }; zikr: { ar: string; en: string; count: number } }>("/utilities/daily"),
    staleTime: 3600_000,
  });
  const hijri = useQuery({
    queryKey: ["hijri", lang],
    queryFn: () => api<{ hijri: { formatted: string } }>(`/utilities/hijri?locale=${lang}`),
    staleTime: 3600_000,
  });
  if (!q.data) return null;
  return (
    <div className="card daily">
      <div className="muted small">{hijri.data?.hijri.formatted}</div>
      <h3>{t("util.dailyAyah")}</h3>
      <DailyAyahText surah={q.data.ayah.surah.number} ayah={q.data.ayah.ayah} />
      <QuranRef surah={q.data.ayah.surah.number} from={q.data.ayah.ayah} to={null} />
      <h3 className="mt">{t("util.azkar")}</h3>
      <p className="zikr">{q.data.zikr.ar}</p>
      {lang === "en" && <p className="small muted">{q.data.zikr.en}</p>}
      <span className="badge">×{q.data.zikr.count}</span>
    </div>
  );
}

function Sidebar() {
  const { t, fwd } = useI18n();
  const teachers = useQuery({ queryKey: ["teachers", "side"], queryFn: () => api<Page<UserSummary>>("/teachers?limit=4") });
  const opps = useQuery({ queryKey: ["opps", "side"], queryFn: () => api<Page<Opportunity>>("/opportunities?limit=3") });
  return (
    <>
      <DailyTasksCard />
      <DailyCard />
      <div className="card">
        <h3>{t("side.suggested")}</h3>
        <div className="stack-sm mt">
          {teachers.data?.data.map((u) => <UserLink key={u.id} user={u} avatar={36} />)}
        </div>
        <Link to="/teachers" className="btn-link small">{t("nav.teachers")} {fwd}</Link>
      </div>
      <div className="card">
        <h3>{t("side.opportunities")}</h3>
        <div className="stack-sm mt">
          {opps.data?.data.map((o) => (
            <Link key={o.id} to={`/opportunities/${o.id}`} className="opp-mini">
              <strong>{o.title}</strong>
              <span className="muted small">{o.author.displayName}</span>
            </Link>
          ))}
        </div>
      </div>
      <AppBadges variant="card" />
      <p className="muted small">{t("footer.guidelinesText")}</p>
    </>
  );
}

export function HomePage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const [scope, setScope] = useState<"all" | "following">("all");
  return (
    <TwoCol aside={<Sidebar />}>
      {!user && (
        <section className="hero card">
          <h1>{t("auth.welcome")}</h1>
          <p>{t("auth.welcomeText")}</p>
          <div className="hero-actions">
            <Link to="/register" className="btn btn-primary">{t("nav.register")}</Link>
            <Link to="/teachers" className="btn btn-ghost">
              <span className="hero-long">{t("teachers.title")}</span><span className="hero-short">{t("teachers.findShort")}</span>
            </Link>
          </div>
        </section>
      )}
      <PrayerNowBanner />
      {user && <PushPrompt />}
      <Composer />
      {user && (
        <Tabs value={scope} onChange={setScope} items={[{ value: "all", label: t("feed.forYou") }, { value: "following", label: t("feed.following") }]} />
      )}
      <NewPostsPill scope={scope} feedKey={["posts", "feed", scope, user?.id]} myId={user?.id} />
      <InfiniteList<Post>
        queryKey={["posts", "feed", scope, user?.id]}
        path={scope === "all" ? `/posts?scope=all&sort=smart&tz=${encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone ?? "")}` : `/posts?scope=${scope}`}
        render={(p) => <PostCard post={p} />}
        empty={t("feed.empty")}
      />
    </TwoCol>
  );
}

/**
 * The feed stays where the member is reading; when someone else publishes, a "New posts" button
 * appears instead of the list jumping. Tapping it reloads the feed and scrolls to the top.
 */
function NewPostsPill({ scope, feedKey, myId }: { scope: string; feedKey: unknown[]; myId?: string }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const latest = useQuery({
    queryKey: ["posts", "latest", scope, myId],
    queryFn: () => api<Page<Post>>(`/posts?scope=${scope}&limit=1`),
    refetchInterval: 60_000,
    staleTime: 0,
  });
  const top = latest.data?.data[0];
  // Follow the cached feed live (it changes when it reloads), not just once.
  const feed = useSyncExternalStore(
    (cb) => qc.getQueryCache().subscribe(cb),
    () => qc.getQueryData<{ pages: Array<Page<Post>> }>(feedKey),
  );
  // The post the member already brought in by tapping the button (stays hidden until something newer arrives).
  const [seen, setSeen] = useState<string | null>(null);
  const shown = feed?.pages.flatMap((p) => p.data) ?? [];
  const newestShown = shown.reduce((m, p) => (p.createdAt > m ? p.createdAt : m), "");
  const alreadyInFeed = !!top && shown.some((p) => p.id === top.id);
  if (!top || !newestShown || top.id === seen || alreadyInFeed || top.author.id === myId || top.createdAt <= newestShown) return null;
  return (
    <button
      type="button"
      className="new-posts-pill"
      onClick={() => {
        setSeen(top.id);
        window.scrollTo({ top: 0, behavior: "smooth" });
        void qc.resetQueries({ queryKey: feedKey });
      }}
    >
      <ArrowUp size={16} weight="bold" /> {t("feed.newPosts")}
    </button>
  );
}

import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { quranComUrl } from "../lib/quran";
import type { Opportunity, Post, Surah, UserSummary } from "../lib/types";
import { PostCard } from "../components/PostCard";
import { Empty, PageHeader, Spinner, UserLink } from "../components/ui";
import { track } from "../lib/firebase";

export function SearchPage() {
  const { t, lang } = useI18n();
  const [params] = useSearchParams();
  const q = params.get("q") ?? "";
  useEffect(() => { if (q) track("search", { search_term: q.slice(0, 100) }); }, [q]);
  const res = useQuery({
    queryKey: ["search", q],
    queryFn: () => api<{ users: UserSummary[]; posts: Post[]; opportunities: Opportunity[]; surahs: Surah[] }>(`/search?q=${encodeURIComponent(q)}`),
    enabled: !!q,
  });
  if (!q) return <Empty />;
  if (res.isLoading) return <Spinner />;
  const d = res.data;
  const nothing = d && !d.users.length && !d.posts.length && !d.opportunities.length && !d.surahs.length;
  return (
    <div className="narrow stack">
      <PageHeader title={t("search.title", { q })} />
      {nothing && <Empty />}
      {!!d?.surahs.length && (
        <section className="card">
          <h3>{t("search.surahs")}</h3>
          <div className="chips mt">
            {d.surahs.map((s) => (
              <span key={s.number} className="row gap-sm">
                <Link className="chip" to={`/explore?surah=${s.number}`}>{s.number}. {lang === "ar" ? s.nameAr : s.nameTranslit}</Link>
                <a className="small" href={quranComUrl(s.number)} target="_blank" rel="noreferrer">📖</a>
              </span>
            ))}
          </div>
        </section>
      )}
      {!!d?.users.length && (
        <section className="card">
          <h3>{t("search.people")}</h3>
          <div className="grid-2 mt">{d.users.map((u) => <UserLink key={u.id} user={u} />)}</div>
        </section>
      )}
      {!!d?.opportunities.length && (
        <section className="card">
          <h3>{t("nav.opportunities")}</h3>
          <div className="stack-sm mt">
            {d.opportunities.map((o) => <Link key={o.id} to={`/opportunities/${o.id}`}>{o.title}</Link>)}
          </div>
        </section>
      )}
      {!!d?.posts.length && (
        <>
          <h3>{t("search.posts")}</h3>
          {d.posts.map((p) => <PostCard key={p.id} post={p} />)}
        </>
      )}
    </div>
  );
}

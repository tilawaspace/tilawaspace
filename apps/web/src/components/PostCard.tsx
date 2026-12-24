import { useBackClose } from "../lib/useBackClose";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { useLivePost } from "../lib/live";
import { api, mediaUrl } from "../lib/api";
import { useI18n, useTimeAgo } from "../lib/i18n";
import { useAuth } from "../lib/auth";
import { quranUrl, useSurahName } from "../lib/quran";
import type { Post } from "../lib/types";
import { UserLink, useToast } from "./ui";
import { PostMenu } from "./PostMenu";
import { AudioPlayer } from "./AudioPlayer";
import { ShareSheet } from "./ShareSheet";
import { CompetitionCard } from "./Competition";
import { BookmarkSimple, ChatCircle, Heart, ShareFat, Star } from "@phosphor-icons/react";

export function QuranRef({ surah, from, to }: { surah: number; from: number | null; to: number | null }) {
  const { t } = useI18n();
  const surahName = useSurahName();
  return (
    <Link className="quran-ref" to={quranUrl(surah, from, to)}>
      📖 {surahName(surah)}
      {from ? ` · ${to && to !== from ? t("post.ayahs", { from, to }) : t("post.ayah", { from })}` : ""}
    </Link>
  );
}

/**
 * Mounts heavy media (video, audio player) only when it comes near the screen, keeping fast scrolling smooth:
 * a feed with many players otherwise decodes and fetches all of them at once.
 */
function NearScreen({ children, placeholder }: { children: ReactNode; placeholder: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(typeof IntersectionObserver === "undefined");
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: "800px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);
  return <div ref={ref}>{near ? children : placeholder}</div>;
}

/** Feed card. Memoized: live counters and new posts arriving don't re-render every card on the page. */
export const PostCard = memo(PostCardImpl);

function PostCardImpl({ post, linkToDetail = true }: { post: Post; linkToDetail?: boolean }) {
  const { t, tx, fmtNum } = useI18n();
  const { user } = useAuth();
  const timeAgo = useTimeAgo();
  const qc = useQueryClient();
  const nav = useNavigate();
  const toast = useToast();
  const [liked, setLiked] = useState(post.likedByMe);
  const [likes, setLikes] = useState(post.likeCount);
  const [saved, setSaved] = useState(post.bookmarkedByMe);
  // Real-time counters from other members' likes, comments and reviews.
  const live = useLivePost(post.id);

  // The wanted state is passed in, so the request matches what the button showed when tapped.
  const like = useMutation({
    mutationFn: (want: boolean) => api<{ likeCount: number }>(`/posts/${post.id}/like`, { method: want ? "POST" : "DELETE" }),
    onMutate: (want) => {
      setLiked(want);
      setLikes((n) => Math.max(0, n + (want ? 1 : -1)));
    },
    onSuccess: (r) => setLikes(r.likeCount),
    onError: () => {
      setLiked(post.likedByMe);
      setLikes(post.likeCount);
    },
  });
  // Someone else liked or unliked: follow the live count (unless our own tap is in flight).
  useEffect(() => { if (live && !like.isPending) setLikes(live.likeCount); }, [live]); // eslint-disable-line react-hooks/exhaustive-deps
  const bookmark = useMutation({
    mutationFn: (want: boolean) => api(`/posts/${post.id}/bookmark`, { method: want ? "POST" : "DELETE" }),
    onMutate: (want) => setSaved(want),
    onError: () => setSaved(post.bookmarkedByMe),
    onSettled: () => qc.invalidateQueries({ queryKey: ["posts", "saved"] }),
  });
  const del = useMutation({
    mutationFn: () => api(`/posts/${post.id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["posts"] });
      if (!linkToDetail) nav("/");
    },
  });

  const requireLogin = (fn: () => void) => () => (user ? fn() : nav("/login"));
  const [sharing, setSharing] = useState(false);
  const share = () => setSharing(true);

  return (
    <article className={`card post post-${post.type.toLowerCase()}`}>
      <header className="post-head">
        <UserLink user={post.author} sub={<Link to={`/p/${post.id}`}>{timeAgo(post.createdAt)}</Link>} />
        <div className="post-head-end">
          <span className={`type-tag type-${post.type.toLowerCase()}`}>{tx("postType", post.type)}</span>
          <PostMenu postId={post.id} authorId={post.author.id} media={post.mediaUrl && post.mediaKind ? { url: post.mediaUrl, kind: post.mediaKind } : null} onCopied={() => toast.show(t("post.copied"))} onDelete={() => del.mutate()} deleting={del.isPending} deleteError={del.error} />
        </div>
      </header>
      {post.surahNumber && <QuranRef surah={post.surahNumber} from={post.ayahFrom} to={post.ayahTo} />}
      {post.competition ? (
        <CompetitionCard competition={post.competition} organizerId={post.author.id} full={!linkToDetail} />
      ) : post.content && <p className="post-content" dir="auto">{post.content}</p>}
      {post.mediaUrl && (
        <div className="post-media">
          {post.mediaKind === "AUDIO" && <NearScreen placeholder={<div className="media-ph media-ph-audio" />}><AudioPlayer src={mediaUrl(post.mediaUrl)} /></NearScreen>}
          {post.mediaKind === "VIDEO" && <NearScreen placeholder={<div className="media-ph media-ph-video" />}><video controls preload="metadata" playsInline src={mediaUrl(post.mediaUrl)} /></NearScreen>}
          {post.mediaKind === "IMAGE" && ((post.images?.length ?? 0) > 1
            ? <PhotoGallery urls={post.images!.map((u) => mediaUrl(u) ?? u)} />
            : <img src={mediaUrl(post.mediaUrl)} alt="" loading="lazy" decoding="async" />)}
        </div>
      )}
      {post.type === "TEACHING_AD" && <p className="disclaimer small">⚠️ {t("legal.paymentNotice")}</p>}
      <footer className="post-actions">
        <button className={`act act-like ${liked ? "on" : ""}`} onClick={requireLogin(() => like.mutate(!liked))} aria-pressed={liked} aria-label={t("post.like")}>
          <Heart size={20} weight={liked ? "fill" : "regular"} /> <span>{fmtNum(likes)}</span>
        </button>
        <Link className="act" to={`/p/${post.id}#comments`} aria-label={t("post.comments")}>
          <ChatCircle size={20} /> <span>{fmtNum(live?.commentCount ?? post.commentCount)}</span>
        </Link>
        {post.evaluationEnabled && (
          <Link className="act act-eval" to={`/p/${post.id}#evaluate`}>
            <Star size={20} weight={post.evaluatedByMe ? "fill" : "regular"} /> <span>{post.evaluatedByMe ? t("post.editEval") : t("post.evaluate")}{(live?.evaluations ?? post.evaluationCount) ? ` (${fmtNum(live?.evaluations ?? post.evaluationCount)})` : ""}</span>
          </Link>
        )}
        {sharing && <ShareSheet post={post} onClose={() => setSharing(false)} />}
        <button className="act" onClick={share} aria-label={t("post.share")}>
          <ShareFat size={20} /> <span className="act-label">{t("post.share")}</span>
        </button>
        <button className={`act act-save ${saved ? "on" : ""}`} onClick={requireLogin(() => bookmark.mutate(!saved))} aria-pressed={saved} aria-label={t("post.bookmark")}>
          <BookmarkSimple size={20} weight={saved ? "fill" : "regular"} /> <span className="act-label">{t("post.bookmark")}</span>
        </button>
      </footer>
      {toast.node}
    </article>
  );
}


/**
 * A post with several photos: swipe (or use the arrows) between them, with dots and "2 / 5". Scroll-snap keeps it
 * smooth on phones; tapping a photo opens it full screen.
 */
function PhotoGallery({ urls }: { urls: string[] }) {
  const { t, dir } = useI18n();
  const track = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const [full, setFull] = useState<number | null>(null);
  useBackClose(full != null, () => setFull(null));
  const rtl = dir === "rtl";
  const go = (n: number) => {
    const el = track.current; if (!el) return;
    const k = Math.max(0, Math.min(urls.length - 1, n));
    el.scrollTo({ left: (rtl ? -1 : 1) * k * el.clientWidth, behavior: "smooth" });
  };
  return (
    <div className="gallery" aria-roledescription="carousel">
      <div
        ref={track} className="gallery-track"
        onScroll={(e) => { const el = e.currentTarget; setI(Math.round(Math.abs(el.scrollLeft) / Math.max(1, el.clientWidth))); }}
      >
        {urls.map((u, k) => (
          <button type="button" key={u + k} className="gallery-slide" onClick={() => setFull(k)} aria-label={`${k + 1} / ${urls.length}`}>
            <img src={u} alt="" loading={k === 0 ? "eager" : "lazy"} decoding="async" />
          </button>
        ))}
      </div>
      <span className="gallery-count">{i + 1} / {urls.length}</span>
      {i > 0 && <button type="button" className="gallery-nav prev" onClick={() => go(i - 1)} aria-label={t("common.previous")}>‹</button>}
      {i < urls.length - 1 && <button type="button" className="gallery-nav next" onClick={() => go(i + 1)} aria-label={t("common.next")}>›</button>}
      <div className="gallery-dots" aria-hidden>{urls.map((_, k) => <span key={k} className={k === i ? "on" : ""} />)}</div>
      {full != null && (
        <div className="lightbox" role="dialog" aria-modal onClick={() => setFull(null)}>
          <img src={urls[full]} alt="" onClick={(e) => e.stopPropagation()} />
          <span className="gallery-count">{full + 1} / {urls.length}</span>
          {full > 0 && <button type="button" className="gallery-nav prev" onClick={(e) => { e.stopPropagation(); setFull(full - 1); }} aria-label={t("common.previous")}>‹</button>}
          {full < urls.length - 1 && <button type="button" className="gallery-nav next" onClick={(e) => { e.stopPropagation(); setFull(full + 1); }} aria-label={t("common.next")}>›</button>}
          <button type="button" className="lightbox-x" onClick={() => setFull(null)} aria-label={t("common.close")}>×</button>
        </div>
      )}
    </div>
  );
}

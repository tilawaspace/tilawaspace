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
          {post.mediaKind === "IMAGE" && <img src={mediaUrl(post.mediaUrl)} alt="" loading="lazy" decoding="async" />}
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
            <Star size={20} /> <span>{t("post.evaluate")}{(live?.evaluations ?? post.evaluationCount) ? ` (${fmtNum(live?.evaluations ?? post.evaluationCount)})` : ""}</span>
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

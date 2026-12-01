import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, mediaUrl } from "../lib/api";
import { useI18n, useTimeAgo } from "../lib/i18n";
import { useAuth } from "../lib/auth";
import { quranComUrl, useSurahName } from "../lib/quran";
import type { Post } from "../lib/types";
import { UserLink, useToast } from "./ui";
import { ReportButton } from "./ReportButton";

export function QuranRef({ surah, from, to }: { surah: number; from: number | null; to: number | null }) {
  const { t } = useI18n();
  const surahName = useSurahName();
  return (
    <a className="quran-ref" href={quranComUrl(surah, from, to)} target="_blank" rel="noreferrer">
      📖 {surahName(surah)}
      {from ? ` · ${to && to !== from ? t("post.ayahs", { from, to }) : t("post.ayah", { from })}` : ""}
    </a>
  );
}

export function PostCard({ post, linkToDetail = true }: { post: Post; linkToDetail?: boolean }) {
  const { t, tx, fmtNum } = useI18n();
  const { user } = useAuth();
  const timeAgo = useTimeAgo();
  const qc = useQueryClient();
  const nav = useNavigate();
  const toast = useToast();
  const [liked, setLiked] = useState(post.likedByMe);
  const [likes, setLikes] = useState(post.likeCount);
  const [saved, setSaved] = useState(post.bookmarkedByMe);

  const like = useMutation({
    mutationFn: () => api<{ likeCount: number }>(`/posts/${post.id}/like`, { method: liked ? "DELETE" : "POST" }),
    onMutate: () => {
      setLiked(!liked);
      setLikes((n) => n + (liked ? -1 : 1));
    },
    onSuccess: (r) => setLikes(r.likeCount),
    onError: () => {
      setLiked(post.likedByMe);
      setLikes(post.likeCount);
    },
  });
  const bookmark = useMutation({
    mutationFn: () => api(`/posts/${post.id}/bookmark`, { method: saved ? "DELETE" : "POST" }),
    onMutate: () => setSaved(!saved),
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
  const share = async () => {
    const url = `${location.origin}/p/${post.id}`;
    if (navigator.share) await navigator.share({ url, title: "TilawaSpace" }).catch(() => {});
    else {
      await navigator.clipboard?.writeText(url);
      toast.show(t("post.copied"));
    }
  };

  return (
    <article className={`card post post-${post.type.toLowerCase()}`}>
      <header className="post-head">
        <UserLink user={post.author} sub={<Link to={`/p/${post.id}`}>{timeAgo(post.createdAt)}</Link>} />
        <span className={`type-tag type-${post.type.toLowerCase()}`}>{tx("postType", post.type)}</span>
      </header>
      {post.surahNumber && <QuranRef surah={post.surahNumber} from={post.ayahFrom} to={post.ayahTo} />}
      {post.content && <p className="post-content" dir="auto">{post.content}</p>}
      {post.mediaUrl && (
        <div className="post-media">
          {post.mediaKind === "AUDIO" && <audio controls preload="none" src={mediaUrl(post.mediaUrl)} />}
          {post.mediaKind === "VIDEO" && <video controls preload="metadata" src={mediaUrl(post.mediaUrl)} />}
          {post.mediaKind === "IMAGE" && <img src={mediaUrl(post.mediaUrl)} alt="" loading="lazy" />}
        </div>
      )}
      {post.type === "TEACHING_AD" && <p className="disclaimer small">⚠️ {t("legal.paymentNotice")}</p>}
      <footer className="post-actions">
        <button className={`act ${liked ? "on" : ""}`} onClick={requireLogin(() => like.mutate())} aria-pressed={liked}>
          {liked ? "♥" : "♡"} {fmtNum(likes)}
        </button>
        <Link className="act" to={`/p/${post.id}#comments`}>
          💬 {fmtNum(post.commentCount)}
        </Link>
        {post.evaluationEnabled && (
          <Link className="act act-eval" to={`/p/${post.id}#evaluate`}>
            ⭐ {t("post.evaluate")} {post.evaluationCount ? `(${fmtNum(post.evaluationCount)})` : ""}
          </Link>
        )}
        <button className="act" onClick={share}>↗ {t("post.share")}</button>
        <button className={`act ${saved ? "on" : ""}`} onClick={requireLogin(() => bookmark.mutate())} aria-pressed={saved}>
          {saved ? "🔖" : "🏷"} {t("post.bookmark")}
        </button>
        <span className="grow" />
        {user && (user.id === post.author.id || user.role !== "USER") ? (
          <button className="btn-link small danger" onClick={() => confirm(t("common.confirmDelete")) && del.mutate()}>
            {t("common.delete")}
          </button>
        ) : (
          <ReportButton targetType="POST" targetId={post.id} />
        )}
      </footer>
      {toast.node}
    </article>
  );
}

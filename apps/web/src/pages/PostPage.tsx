import { useI18n } from "../lib/i18n";
import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import type { Post } from "../lib/types";
import { PostCard } from "../components/PostCard";
import { Evaluations } from "../components/Evaluations";
import { Comments } from "../components/Comments";
import { ErrorBox, Spinner } from "../components/ui";

export function PostPage() {
  const { id } = useParams();
  const q = useQuery({ queryKey: ["post", id], queryFn: () => api<{ post: Post }>(`/posts/${id}`) });
  const { t } = useI18n();
  const p = q.data?.post;
  useEffect(() => {
    if (p) document.title = `${p.author.displayName}${p.content ? `: ${p.content.slice(0, 60)}${p.content.length > 60 ? "…" : ""}` : ""} · ${t("appName")}`;
  }, [p, t]);
  if (q.isLoading) return <Spinner kind="post" count={1} />;
  if (q.isError) return <ErrorBox error={q.error} />;
  const post = q.data!.post;
  return (
    <div className="narrow stack">
      <PostCard post={post} linkToDetail={false} />
      {post.evaluationEnabled && <Evaluations post={post} />}
      <Comments post={post} />
    </div>
  );
}

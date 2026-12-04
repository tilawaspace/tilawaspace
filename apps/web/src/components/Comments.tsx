import { askConfirm } from "./ConfirmDialog";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useI18n, useTimeAgo } from "../lib/i18n";
import { useAuth } from "../lib/auth";
import type { Comment, Page, Post } from "../lib/types";
import { ErrorBox, Spinner, UserLink } from "./ui";
import { ReportButton } from "./ReportButton";

export function Comments({ post }: { post: Post }) {
  const { t } = useI18n();
  const timeAgo = useTimeAgo();
  const { user } = useAuth();
  const qc = useQueryClient();
  const key = ["comments", post.id];
  const q = useQuery({ queryKey: key, queryFn: () => api<Page<Comment>>(`/posts/${post.id}/comments?limit=100`) });
  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const add = useMutation({
    mutationFn: () => api(`/posts/${post.id}/comments`, { body: { content: text, parentId: replyTo?.id } }),
    onSuccess: () => {
      setText("");
      setReplyTo(null);
      qc.invalidateQueries({ queryKey: key });
      qc.invalidateQueries({ queryKey: ["post", post.id] });
    },
  });
  const del = useMutation({
    mutationFn: (id: string) => api(`/posts/${post.id}/comments/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });

  const comments = q.data?.data ?? [];
  const roots = comments.filter((c) => !c.parentId);
  const replies = (id: string) => comments.filter((c) => c.parentId === id);

  const renderComment = (c: Comment, nested = false) => (
    <div key={c.id} className={`comment ${nested ? "nested" : ""}`}>
      <UserLink user={c.author} avatar={30} sub={timeAgo(c.createdAt)} />
      <p dir="auto">{c.content}</p>
      <div className="row gap-sm">
        {user && !nested && <button className="btn-link small" onClick={() => setReplyTo(c)}>{t("post.reply")}</button>}
        {user && (user.id === c.author.id || user.id === post.author.id || user.role !== "USER") ? (
          <button className="btn-link small danger" onClick={() => void askConfirm({ message: t("common.confirmDelete"), danger: true }).then((ok) => ok && del.mutate(c.id))}>{t("common.delete")}</button>
        ) : (
          <ReportButton targetType="COMMENT" targetId={c.id} />
        )}
      </div>
      {!nested && replies(c.id).map((r) => renderComment(r, true))}
    </div>
  );

  return (
    <section className="card" id="comments">
      <h2>{t("post.comments")}</h2>
      {user ? (
        <form className="stack mt" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
          {replyTo && (
            <div className="small muted row gap-sm">
              ↪ <bdi dir="ltr">@{replyTo.author.username}</bdi>
              <button type="button" className="btn-link small" onClick={() => setReplyTo(null)}>✕</button>
            </div>
          )}
          <textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder={t("post.writeComment")} maxLength={2000} />
          <ErrorBox error={add.error} />
          <div><button className="btn btn-primary" disabled={!text.trim() || add.isPending}>{t("post.comment")}</button></div>
        </form>
      ) : (
        <p className="muted"><Link to="/login">{t("nav.login")}</Link></p>
      )}
      {q.isLoading ? <Spinner kind="row" count={3} /> : <div className="stack mt">{roots.map((c) => renderComment(c))}</div>}
    </section>
  );
}

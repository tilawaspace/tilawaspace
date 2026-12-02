import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useI18n, useTimeAgo, type TKey } from "../lib/i18n";
import { useAuth } from "../lib/auth";
import type { Evaluation, Post } from "../lib/types";
import { ErrorBox, ScoreBar, Spinner, StarInput, UserLink } from "./ui";

const CRITERIA = ["pronunciation", "tajweed", "makharij", "fluency", "memorization", "overall"] as const;
type Scores = Record<(typeof CRITERIA)[number], number>;
type Summary = (Scores & { count: number }) | null;

export function Evaluations({ post }: { post: Post }) {
  const { t, fmtNum } = useI18n();
  const timeAgo = useTimeAgo();
  const { user } = useAuth();
  const qc = useQueryClient();
  const key = ["evaluations", post.id];
  const q = useQuery({
    queryKey: key,
    queryFn: () => api<{ evaluations: Evaluation[]; summary: { community: Summary; teachers: Summary } }>(`/posts/${post.id}/evaluations`),
  });
  const mine = q.data?.evaluations.find((e) => e.evaluator.id === user?.id);
  const [scores, setScores] = useState<Scores>({ pronunciation: 0, tajweed: 0, makharij: 0, fluency: 0, memorization: 0, overall: 0 });
  const [comment, setComment] = useState("");
  const [editing, setEditing] = useState(false);
  const submit = useMutation({
    mutationFn: () => api(`/posts/${post.id}/evaluations`, { method: "PUT", body: { ...scores, comment: comment || undefined } }),
    onSuccess: () => {
      setEditing(false);
      qc.invalidateQueries({ queryKey: key });
    },
  });
  const startEdit = () => {
    if (mine) {
      setScores({ pronunciation: mine.pronunciation, tajweed: mine.tajweed, makharij: mine.makharij, fluency: mine.fluency, memorization: mine.memorization, overall: mine.overall });
      setComment(mine.comment ?? "");
    }
    setEditing(true);
  };
  if (q.isLoading) return <Spinner kind="row" count={2} />;
  const { community, teachers } = q.data!.summary;
  const complete = CRITERIA.every((c) => scores[c] > 0);
  const isOwn = user?.id === post.author.id;

  return (
    <section className="card" id="evaluate">
      <h2>{t("eval.title")}</h2>
      {(community || teachers) && (
        <div className="grid-2 mt">
          {([["eval.teachers", teachers], ["eval.community", community]] as Array<[TKey, Summary]>).map(([label, s]) =>
            s ? (
              <div key={label} className="eval-summary">
                <h4>
                  {t(label)} <span className="muted small">({fmtNum(s.count)})</span>
                </h4>
                {CRITERIA.map((c) => <ScoreBar key={c} label={t(`eval.${c}` as TKey)} value={s[c]} />)}
              </div>
            ) : null,
          )}
        </div>
      )}

      {!user ? (
        <p className="muted mt"><Link to="/login">{t("eval.loginToEvaluate")}</Link></p>
      ) : isOwn ? (
        <p className="muted mt">{t("eval.own")}</p>
      ) : mine && !editing ? (
        <button className="btn btn-ghost mt" onClick={startEdit}>{t("eval.update")}</button>
      ) : (
        (editing || !mine) && (
          <form className="eval-form mt" onSubmit={(e) => { e.preventDefault(); submit.mutate(); }}>
            <p className="alert alert-info small">{t("eval.guidance")}</p>
            <div className="eval-grid">
              {CRITERIA.map((c) => (
                <div key={c} className="eval-row">
                  <span>{t(`eval.${c}` as TKey)}</span>
                  <StarInput value={scores[c]} onChange={(n) => setScores({ ...scores, [c]: n })} />
                </div>
              ))}
            </div>
            <textarea rows={3} placeholder={t("eval.comment")} value={comment} onChange={(e) => setComment(e.target.value)} maxLength={2000} />
            <ErrorBox error={submit.error} />
            <button className="btn btn-primary" disabled={!complete || submit.isPending}>{mine ? t("eval.update") : t("eval.submit")}</button>
          </form>
        )
      )}

      <div className="stack mt">
        {q.data!.evaluations.length === 0 && <p className="muted">{t("eval.none")}</p>}
        {q.data!.evaluations.map((e) => (
          <div key={e.id} className={`eval-item ${e.isTeacherReview ? "is-teacher" : ""}`}>
            <div className="row between wrap gap-sm">
              <UserLink user={e.evaluator} avatar={32} sub={timeAgo(e.createdAt)} />
              <span className="row gap-sm">
                {e.isTeacherReview && <span className="badge badge-teacher">{t("eval.teacherBadge")}</span>}
                <span className="score-pill">★ {fmtNum(e.overall)}/5</span>
              </span>
            </div>
            <div className="eval-mini">
              {CRITERIA.slice(0, 5).map((c) => (
                <span key={c} className="small muted">{t(`eval.${c}` as TKey)}: {fmtNum(e[c])}</span>
              ))}
            </div>
            {e.comment && <p dir="auto">{e.comment}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}

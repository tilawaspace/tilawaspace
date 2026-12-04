import { askConfirm } from "../components/ConfirmDialog";
import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Headphones, CheckCircle, Clock, Microphone, UploadSimple, Star, ChatCircleText, PaperPlaneTilt, Plus, Trash, ArrowCounterClockwise, X,
} from "@phosphor-icons/react";
import { api, kindOf, mediaUrl, uploadWithProgress, type UploadResult } from "../lib/api";
import { useI18n, useTimeAgo, type TKey } from "../lib/i18n";
import { useAuth } from "../lib/auth";
import { useSurahs } from "../lib/quran";
import type { UserSummary } from "../lib/types";
import { Avatar, Badges, Empty, ErrorBox, Field, Modal, PageHeader, ScoreBar, Spinner, StarInput, Stars, Tabs, UserLink, useToast } from "../components/ui";
import { SurahPicker, type Ref } from "../components/SurahPicker";
import { Recorder } from "../components/Recorder";
import { QuranRef } from "../components/PostCard";
import { useStartConversation } from "./Messages";
import { track } from "../lib/firebase";
import { AudioPlayer } from "../components/AudioPlayer";
import { Select } from "../components/Select";

type Service = "HIFZ_TEST" | "REVISION" | "CORRECTION";
const SERVICES: Service[] = ["HIFZ_TEST", "REVISION", "CORRECTION"];
const MISTAKE_TYPES = ["MEMORIZATION", "TAJWEED", "PRONUNCIATION", "MAKHRAJ", "WAQF", "OTHER"] as const;

interface ReviewerCard {
  user: UserSummary & { gender: string | null; city: string | null; teacherProfile: { headline: string | null; isVerified: boolean } | null };
  services: Service[]; audience: "ALL" | "MALE" | "FEMALE"; languages: string[]; note: string | null;
  completed: number; rating: number | null; ratingCount: number; isFull: boolean;
}
interface Mistake { ayah: number; type: string; note?: string }
export interface ReviewRequest {
  id: string; service: Service; status: "PENDING" | "ACCEPTED" | "SUBMITTED" | "COMPLETED" | "DECLINED" | "CANCELLED" | "EXPIRED";
  surahNumber: number; ayahFrom: number | null; ayahTo: number | null; message: string | null; declineReason: string | null;
  attempt: number; recordingUrl: string | null; recordingKind: "AUDIO" | "VIDEO" | null; memberNote: string | null; resubmitNote: string | null;
  feedbackText: string | null; feedbackAudioUrl: string | null; memorization: number | null; tajweed: number | null; fluency: number | null; overall: number | null;
  mistakes: Mistake[] | null; memberRating: number | null; memberThanks: string | null;
  createdAt: string; acceptedAt: string | null; submittedAt: string | null; completedAt: string | null;
  member: UserSummary; reviewer: UserSummary; memberId: string; reviewerId: string;
}

const invalidate = (qc: ReturnType<typeof useQueryClient>) => qc.invalidateQueries({ queryKey: ["review"] });

// ───────────── Find a reviewer ─────────────

function RequestModal({ r, onClose }: { r: ReviewerCard | null; onClose: () => void }) {
  const { t, tx } = useI18n();
  const qc = useQueryClient();
  const [service, setService] = useState<Service>("HIFZ_TEST");
  const [ref, setRef] = useState<Ref>({ surahNumber: null, ayahFrom: null, ayahTo: null });
  const [message, setMessage] = useState("");
  useEffect(() => { if (r) { setService(r.services[0]); setRef({ surahNumber: null, ayahFrom: null, ayahTo: null }); setMessage(""); } }, [r]);
  const m = useMutation({
    mutationFn: () => api<{ request: ReviewRequest }>("/review/requests", { body: { reviewerId: r!.user.id, service, ...ref, message: message || undefined } }),
    onSuccess: () => { track("review_request", { service }); invalidate(qc); onClose(); },
  });
  return (
    <Modal open={!!r} onClose={onClose} title={t("rv.requestTitle")}>
      {r && (
        <form className="stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
          <UserLink user={r.user} />
          <Field label={t("rv.service")}>
            <div className="row wrap gap-sm">
              {r.services.map((s) => (
                <button type="button" key={s} className={`pill ${service === s ? "active" : ""}`} onClick={() => setService(s)}>{tx("rv.svc", s)}</button>
              ))}
            </div>
            <span className="field-hint">{tx("rv.svcHint", service)}</span>
          </Field>
          <SurahPicker value={ref} onChange={setRef} required />
          <Field label={`${t("rv.message")} (${t("common.optional")})`}>
            <textarea rows={3} maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t("rv.messagePlaceholder")} dir="auto" />
          </Field>
          <p className="muted small">{t("rv.howItWorks")}</p>
          <ErrorBox error={m.error} />
          <button className="btn btn-primary" disabled={!ref.surahNumber || m.isPending}><PaperPlaneTilt size={18} /> {t("rv.send")}</button>
        </form>
      )}
    </Modal>
  );
}

function FindReviewers() {
  const { t, tx, fmtNum } = useI18n();
  const [service, setService] = useState<Service | "">("");
  const [target, setTarget] = useState<ReviewerCard | null>(null);
  const q = useQuery({
    queryKey: ["review", "reviewers", service],
    queryFn: () => api<{ data: ReviewerCard[] }>(`/review/reviewers${service ? `?service=${service}` : ""}`),
  });
  return (
    <div className="stack">
      <div className="row wrap gap-sm">
        <button className={`pill ${!service ? "active" : ""}`} onClick={() => setService("")}>{t("common.all")}</button>
        {SERVICES.map((s) => <button key={s} className={`pill ${service === s ? "active" : ""}`} onClick={() => setService(s)}>{tx("rv.svc", s)}</button>)}
      </div>
      {q.isLoading ? <Spinner /> : !q.data?.data.length ? <Empty>{t("rv.noReviewers")}</Empty> : (
        <div className="grid-cards">
          {q.data.data.map((r) => (
            <div key={r.user.id}>
              <div className={`card reviewer-card ${r.isFull ? "is-full" : ""}`}>
                <div className="row gap">
                  <Avatar user={r.user} size={56} />
                  <div className="grow">
                    <Link to={`/u/${r.user.username}`}><strong>{r.user.displayName}</strong></Link> <Badges user={r.user} />
                    {r.user.teacherProfile?.headline && <div className="small muted clamp-2">{r.user.teacherProfile.headline}</div>}
                    <div className="row gap-sm small">
                      {r.rating != null ? <Stars value={r.rating} count={r.ratingCount} /> : <span className="muted">{t("rv.new")}</span>}
                      <span className="muted">· {fmtNum(r.completed)} {t("rv.reviewsDone")}</span>
                    </div>
                  </div>
                </div>
                <div className="chips">{r.services.map((s) => <span key={s} className="chip">{tx("rv.svc", s)}</span>)}</div>
                <div className="row wrap gap-sm small">
                  {r.audience !== "ALL" && <span className="tag">{tx("rv.aud", r.audience)}</span>}
                  {r.languages.map((l) => <span key={l} className="tag">{l}</span>)}
                </div>
                {r.note && <p className="small clamp-3" dir="auto">{r.note}</p>}
                {r.isFull ? (
                  <span className="tag status-invited">{t("rv.full")}</span>
                ) : (
                  <button className="btn btn-primary btn-sm" onClick={() => setTarget(r)}><Headphones size={16} /> {t("rv.request")}</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      <RequestModal r={target} onClose={() => setTarget(null)} />
    </div>
  );
}

// ───────────── Request card (member & reviewer views) ─────────────

const STEPS: Array<{ key: ReviewRequest["status"]; label: TKey }> = [
  { key: "PENDING", label: "rv.step.requested" },
  { key: "ACCEPTED", label: "rv.step.accepted" },
  { key: "SUBMITTED", label: "rv.step.recorded" },
  { key: "COMPLETED", label: "rv.step.reviewed" },
];

function Timeline({ status }: { status: ReviewRequest["status"] }) {
  const { t } = useI18n();
  const idx = STEPS.findIndex((s) => s.key === status);
  if (idx < 0) return null;
  return (
    <ol className="timeline">
      {STEPS.map((s, i) => (
        <li key={s.key} className={i < idx ? "done" : i === idx ? "current" : ""}>
          <span className="dot">{i < idx || status === "COMPLETED" ? <CheckCircle size={18} weight="fill" /> : i === idx ? <Clock size={18} weight="fill" /> : null}</span>
          <span className="small">{t(s.label)}</span>
        </li>
      ))}
    </ol>
  );
}

/** Upload or record, with progress; returns the stored media. */
function MediaPicker({ accept, onReady, allowRecord = true }: { accept: string; onReady: (r: UploadResult | null) => void; allowRecord?: boolean }) {
  const { t } = useI18n();
  const [recording, setRecording] = useState(false);
  const [pct, setPct] = useState<number | null>(null);
  const [done, setDone] = useState<{ r: UploadResult; preview: string } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const upload = async (blob: Blob, name: string) => {
    setErr(null);
    const kind = kindOf(blob.type);
    if (kind !== "AUDIO" && kind !== "VIDEO") return setErr(t("upload.needAudio"));
    setRecording(false);
    setPct(0);
    try {
      const r = await uploadWithProgress(blob, name, (l, tot) => setPct(Math.round((l / tot) * 100))).promise;
      setDone({ r, preview: URL.createObjectURL(blob) });
      onReady(r);
    } catch (e) {
      setErr(e instanceof Error ? e.message : t("upload.failed"));
    } finally {
      setPct(null);
    }
  };
  if (done)
    return (
      <div className="card-inset stack-sm">
        {done.r.kind === "VIDEO" ? <video controls src={done.preview} /> : <AudioPlayer src={done.preview} preload="auto" />}
        <button type="button" className="btn-link small" onClick={() => { setDone(null); onReady(null); }}><X size={14} /> {t("composer.removeMedia")}</button>
      </div>
    );
  return (
    <div className="stack-sm">
      {recording ? (
        <Recorder onUse={upload} onCancel={() => setRecording(false)} />
      ) : (
        <div className="row wrap gap-sm">
          {allowRecord && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRecording(true)} disabled={pct != null}><Microphone size={16} /> {t("composer.record")}</button>}
          <label className="btn btn-ghost btn-sm">
            <UploadSimple size={16} /> {t("composer.attach")}
            <input type="file" hidden accept={accept} disabled={pct != null} onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f, f.name); e.target.value = ""; }} />
          </label>
        </div>
      )}
      {pct != null && <div className="progress-track"><div className="progress-fill uploading" style={{ width: `${pct}%` }} /></div>}
      {err && <p className="alert alert-error small">{err}</p>}
    </div>
  );
}

function SubmitRecording({ r }: { r: ReviewRequest }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [media, setMedia] = useState<UploadResult | null>(null);
  const [note, setNote] = useState("");
  const m = useMutation({
    mutationFn: () => api(`/review/requests/${r.id}/submit`, { body: { recordingUrl: media!.url, recordingKind: media!.kind, note: note || undefined } }),
    onSuccess: () => invalidate(qc),
  });
  return (
    <div className="review-action stack-sm">
      {r.resubmitNote && r.attempt > 1 && <p className="alert alert-info small"><strong>{t("rv.redoAsked")}:</strong> {r.resubmitNote}</p>}
      <strong>{t("rv.sendRecording")}</strong>
      <MediaPicker accept="audio/*,video/*" onReady={setMedia} />
      <input placeholder={`${t("rv.noteToReviewer")} (${t("common.optional")})`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} dir="auto" />
      <ErrorBox error={m.error} />
      <div><button className="btn btn-primary btn-sm" disabled={!media || m.isPending} onClick={() => m.mutate()}><PaperPlaneTilt size={16} /> {t("rv.submit")}</button></div>
    </div>
  );
}

function FeedbackView({ r }: { r: ReviewRequest }) {
  const { t, tx, fmtNum } = useI18n();
  return (
    <div className="feedback stack-sm">
      <div className="feedback-score"><span className="big">{fmtNum(r.overall ?? 0)}</span><span className="muted">/10 · {t("rv.overall")}</span></div>
      <div className="stack-sm">
        {r.memorization != null && <ScoreBar label={t("eval.memorization")} value={r.memorization} max={10} />}
        {r.tajweed != null && <ScoreBar label={t("eval.tajweed")} value={r.tajweed} max={10} />}
        {r.fluency != null && <ScoreBar label={t("eval.fluency")} value={r.fluency} max={10} />}
      </div>
      {r.feedbackText && <p className="pre feedback-text" dir="auto">{r.feedbackText}</p>}
      {r.feedbackAudioUrl && <div><span className="small muted">{t("rv.audioFeedback")}</span><AudioPlayer src={mediaUrl(r.feedbackAudioUrl)} /></div>}
      {!!r.mistakes?.length && (
        <div>
          <strong className="small">{t("rv.mistakes")} ({fmtNum(r.mistakes.length)})</strong>
          <ul className="mistakes">
            {r.mistakes.map((x, i) => (
              <li key={i}><span className="mistake-ayah">{t("post.ayah", { from: x.ayah })}</span><span className={`tag mk-${x.type.toLowerCase()}`}>{tx("rv.mk", x.type)}</span>{x.note && <span dir="auto">{x.note}</span>}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function RateReview({ r }: { r: ReviewRequest }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [rating, setRating] = useState(0);
  const [thanks, setThanks] = useState("");
  const m = useMutation({ mutationFn: () => api(`/review/requests/${r.id}/rate`, { body: { rating, thanks: thanks || undefined } }), onSuccess: () => invalidate(qc) });
  if (r.memberRating != null) return <p className="small muted">{t("rv.youRated")} <Stars value={r.memberRating} /></p>;
  return (
    <div className="review-action stack-sm">
      <strong className="small">{t("rv.rateReviewer")}</strong>
      <StarInput value={rating} onChange={setRating} />
      <input placeholder={`${t("rv.thanks")} (${t("common.optional")})`} value={thanks} onChange={(e) => setThanks(e.target.value)} maxLength={500} dir="auto" />
      <ErrorBox error={m.error} />
      <div><button className="btn btn-primary btn-sm" disabled={!rating || m.isPending} onClick={() => m.mutate()}><Star size={16} weight="fill" /> {t("common.submit")}</button></div>
    </div>
  );
}

function ReviewerFeedbackForm({ r }: { r: ReviewRequest }) {
  const { t, tx } = useI18n();
  const qc = useQueryClient();
  const { data: surahs } = useSurahs();
  const total = surahs?.[r.surahNumber - 1]?.ayahs ?? 1;
  const lo = r.ayahFrom ?? 1;
  const hi = r.ayahFrom ? (r.ayahTo ?? r.ayahFrom) : total;
  const [scores, setScores] = useState({ overall: "", memorization: "", tajweed: "", fluency: "" });
  const [text, setText] = useState("");
  const [audio, setAudio] = useState<UploadResult | null>(null);
  const [mistakes, setMistakes] = useState<Mistake[]>([]);
  const [redo, setRedo] = useState("");
  const [showRedo, setShowRedo] = useState(false);
  const n = (v: string) => (v === "" ? undefined : Number(v));
  const send = useMutation({
    mutationFn: () =>
      api(`/review/requests/${r.id}/feedback`, {
        body: { overall: Number(scores.overall), memorization: n(scores.memorization), tajweed: n(scores.tajweed), fluency: n(scores.fluency), feedbackText: text || undefined, feedbackAudioUrl: audio?.url, mistakes: mistakes.map((m) => ({ ...m, note: m.note || undefined })) },
      }),
    onSuccess: () => invalidate(qc),
  });
  const resubmit = useMutation({ mutationFn: () => api(`/review/requests/${r.id}/resubmit`, { body: { note: redo } }), onSuccess: () => invalidate(qc) });
  const ayahs = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  return (
    <div className="review-action stack">
      <div>
        <strong>{t("rv.listen")}</strong>
        {r.recordingKind === "VIDEO" ? <video controls src={mediaUrl(r.recordingUrl)} className="w-full" /> : <AudioPlayer src={mediaUrl(r.recordingUrl)} />}
        {r.memberNote && <p className="small muted" dir="auto">“{r.memberNote}”</p>}
      </div>
      <div className="grid-4">
        {(["overall", "memorization", "tajweed", "fluency"] as const).map((k) => (
          <Field key={k} label={`${k === "overall" ? t("rv.overall") : t(`eval.${k}` as TKey)} (0–10)${k === "overall" ? " *" : ""}`}>
            <input type="number" min={0} max={10} required={k === "overall"} value={scores[k]} onChange={(e) => setScores({ ...scores, [k]: e.target.value })} />
          </Field>
        ))}
      </div>
      <div className="stack-sm">
        <div className="row between"><strong className="small">{t("rv.mistakes")}</strong>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMistakes([...mistakes, { ayah: lo, type: "TAJWEED", note: "" }])}><Plus size={14} /> {t("rv.addMistake")}</button>
        </div>
        {mistakes.map((m, i) => (
          <div key={i} className="mistake-row">
            <Select value={m.ayah} onChange={(e) => setMistakes(mistakes.map((x, j) => (j === i ? { ...x, ayah: Number(e.target.value) } : x)))} aria-label={t("rv.ayah")}>
              {ayahs.map((a) => <option key={a} value={a}>{t("post.ayah", { from: a })}</option>)}
            </Select>
            <Select value={m.type} onChange={(e) => setMistakes(mistakes.map((x, j) => (j === i ? { ...x, type: e.target.value } : x)))} aria-label={t("rv.mistakeType")}>
              {MISTAKE_TYPES.map((k) => <option key={k} value={k}>{tx("rv.mk", k)}</option>)}
            </Select>
            <input placeholder={t("rv.mistakeNote")} value={m.note ?? ""} maxLength={300} onChange={(e) => setMistakes(mistakes.map((x, j) => (j === i ? { ...x, note: e.target.value } : x)))} dir="auto" />
            <button type="button" className="btn-icon" onClick={() => setMistakes(mistakes.filter((_, j) => j !== i))} aria-label={t("common.delete")}><Trash size={16} /></button>
          </div>
        ))}
      </div>
      <Field label={t("rv.writtenFeedback")}><textarea rows={4} maxLength={5000} value={text} onChange={(e) => setText(e.target.value)} dir="auto" placeholder={t("rv.feedbackPlaceholder")} /></Field>
      <div className="stack-sm"><span className="field-label">{t("rv.audioFeedback")} ({t("common.optional")})</span><MediaPicker accept="audio/*" onReady={setAudio} /></div>
      <ErrorBox error={send.error || resubmit.error} />
      <div className="row wrap gap-sm">
        <button className="btn btn-primary" disabled={scores.overall === "" || (!text.trim() && !audio) || send.isPending} onClick={() => send.mutate()}><PaperPlaneTilt size={18} /> {t("rv.sendFeedback")}</button>
        {r.attempt < 3 && <button className="btn btn-ghost" onClick={() => setShowRedo(!showRedo)}><ArrowCounterClockwise size={16} /> {t("rv.askRedo")}</button>}
      </div>
      {showRedo && (
        <div className="row wrap gap-sm">
          <input className="grow" placeholder={t("rv.redoPlaceholder")} value={redo} onChange={(e) => setRedo(e.target.value)} maxLength={1000} dir="auto" />
          <button className="btn btn-ghost btn-sm" disabled={redo.trim().length < 3 || resubmit.isPending} onClick={() => resubmit.mutate()}>{t("common.submit")}</button>
        </div>
      )}
      {(scores.overall === "" || (!text.trim() && !audio)) && <p className="muted small">{t("rv.feedbackNeeds")}</p>}
    </div>
  );
}

export function RequestCard({ r, role }: { r: ReviewRequest; role: "member" | "reviewer" }) {
  const { t, tx } = useI18n();
  const timeAgo = useTimeAgo();
  const qc = useQueryClient();
  const chat = useStartConversation();
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  const other = role === "member" ? r.reviewer : r.member;
  const act = useMutation({
    mutationFn: ({ action, body }: { action: string; body?: object }) => api(`/review/requests/${r.id}/${action}`, { body: body ?? {} }),
    onSuccess: () => invalidate(qc),
  });
  const closed = ["DECLINED", "CANCELLED", "EXPIRED"].includes(r.status);
  return (
    <article className={`card review-card st-${r.status.toLowerCase()}`} id={`req-${r.id}`}>
      <div className="row between wrap gap-sm">
        <UserLink user={other} sub={timeAgo(r.createdAt)} />
        <span className={`status-pill st-${r.status.toLowerCase()}`}>{tx("rv.st", r.status)}</span>
      </div>
      <div className="row wrap gap-sm">
        <span className="chip">{tx("rv.svc", r.service)}</span>
        <QuranRef surah={r.surahNumber} from={r.ayahFrom} to={r.ayahTo} />
        {r.attempt > 1 && <span className="tag">{t("rv.attempt", { n: r.attempt })}</span>}
      </div>
      {r.message && <p className="small" dir="auto">“{r.message}”</p>}
      {!closed && <Timeline status={r.status} />}
      {r.status === "DECLINED" && <p className="small muted">{t("rv.declined")}{r.declineReason ? `: ${r.declineReason}` : ""}</p>}
      {r.status === "EXPIRED" && <p className="small muted">{t("rv.expired")}</p>}

      {/* Member actions */}
      {role === "member" && r.status === "PENDING" && <p className="small muted">{t("rv.waitingAccept")}</p>}
      {role === "member" && r.status === "ACCEPTED" && <SubmitRecording r={r} />}
      {role === "member" && r.status === "SUBMITTED" && <p className="small muted">{t("rv.waitingReview")}</p>}
      {r.status === "COMPLETED" && <FeedbackView r={r} />}
      {role === "member" && r.status === "COMPLETED" && <RateReview r={r} />}
      {role === "reviewer" && r.status === "COMPLETED" && r.memberRating != null && (
        <p className="small"><Stars value={r.memberRating} /> {r.memberThanks && <span dir="auto">— “{r.memberThanks}”</span>}</p>
      )}

      {/* Reviewer actions */}
      {role === "reviewer" && r.status === "PENDING" && (
        <div className="row wrap gap-sm">
          <button className="btn btn-primary btn-sm" onClick={() => act.mutate({ action: "accept" })} disabled={act.isPending}><CheckCircle size={16} /> {t("learn.accept")}</button>
          <button className="btn btn-ghost btn-sm" onClick={() => setDeclining(!declining)}>{t("rv.decline")}</button>
        </div>
      )}
      {role === "reviewer" && r.status === "ACCEPTED" && <p className="small muted">{t("rv.waitingRecording")}</p>}
      {role === "reviewer" && r.status === "SUBMITTED" && <ReviewerFeedbackForm r={r} />}
      {declining && (
        <div className="row wrap gap-sm">
          <input className="grow" placeholder={`${t("rv.declineReason")} (${t("common.optional")})`} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} dir="auto" />
          <button className="btn btn-danger btn-sm" onClick={() => act.mutate({ action: "decline", body: { reason: reason || undefined } })}>{t("rv.decline")}</button>
        </div>
      )}

      <div className="row wrap gap-sm">
        {["ACCEPTED", "SUBMITTED", "COMPLETED"].includes(r.status) && (
          <button className="btn btn-ghost btn-sm" onClick={() => chat.mutate(other.id)}><ChatCircleText size={16} /> {t("chat.message")}</button>
        )}
        {role === "member" && (r.status === "PENDING" || r.status === "ACCEPTED") && (
          <button className="btn-link small danger" onClick={() => void askConfirm({ message: t("rv.confirmCancel"), danger: true }).then((ok) => ok && act.mutate({ action: "cancel" }))}>{t("rv.cancel")}</button>
        )}
        {role === "reviewer" && r.status === "ACCEPTED" && (
          <button className="btn-link small danger" onClick={() => setDeclining(true)}>{t("rv.withdraw")}</button>
        )}
      </div>
      <ErrorBox error={act.error || chat.error} />
    </article>
  );
}

function RequestList({ as }: { as: "member" | "reviewer" }) {
  const { t } = useI18n();
  const [status, setStatus] = useState<"open" | "closed">("open");
  const q = useQuery({
    queryKey: ["review", "requests", as, status],
    queryFn: () => api<{ data: ReviewRequest[] }>(`/review/requests?as=${as}&status=${status}`),
    refetchInterval: 30_000,
  });
  return (
    <div className="stack">
      <div className="row gap-sm">
        <button className={`pill ${status === "open" ? "active" : ""}`} onClick={() => setStatus("open")}>{t("rv.open")}</button>
        <button className={`pill ${status === "closed" ? "active" : ""}`} onClick={() => setStatus("closed")}>{t("rv.history")}</button>
      </div>
      {q.isLoading ? <Spinner /> : !q.data?.data.length ? (
        <Empty>{as === "member" ? t("rv.noRequests") : t("rv.noIncoming")}</Empty>
      ) : q.data.data.map((r) => <RequestCard key={r.id} r={r} role={as} />)}
    </div>
  );
}

// ───────────── Reviewer desk ─────────────

interface MyProfile { eligible: boolean; activeLoad: number; profile: { isAvailable: boolean; services: Service[]; audience: "ALL" | "MALE" | "FEMALE"; languages: string[]; maxOpen: number; note: string | null } | null }

function ReviewerSettings({ data }: { data: MyProfile }) {
  const { t, tx, fmtNum } = useI18n();
  const qc = useQueryClient();
  const toast = useToast();
  const p = data.profile;
  const [f, setF] = useState({
    isAvailable: p?.isAvailable ?? false, services: p?.services ?? (["HIFZ_TEST", "REVISION"] as Service[]), audience: p?.audience ?? "ALL",
    languages: (p?.languages ?? []).join(", "), maxOpen: String(p?.maxOpen ?? 5), note: p?.note ?? "",
  });
  const save = useMutation({
    mutationFn: (next: typeof f) =>
      api("/review/reviewers/me", {
        method: "PUT",
        body: { ...next, maxOpen: Number(next.maxOpen), languages: next.languages.split(/[,،]/).map((s) => s.trim()).filter(Boolean), note: next.note || null },
      }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["review"] }); toast.show(t("common.saved")); },
  });
  const toggle = () => { const next = { ...f, isAvailable: !f.isAvailable }; setF(next); save.mutate(next); };
  return (
    <div className="card stack">
      <div className="availability">
        <div>
          <strong>{f.isAvailable ? t("rv.availableOn") : t("rv.availableOff")}</strong>
          <p className="small muted">{t("rv.availabilityHint")} · {t("rv.load", { n: fmtNum(data.activeLoad), max: fmtNum(Number(f.maxOpen) || 0) })}</p>
        </div>
        <button type="button" role="switch" aria-checked={f.isAvailable} className={`switch ${f.isAvailable ? "on" : ""}`} onClick={toggle} disabled={save.isPending}><span /></button>
      </div>
      <Field label={t("rv.services")}>
        <div className="row wrap gap-sm">
          {SERVICES.map((s) => (
            <button type="button" key={s} className={`pill ${f.services.includes(s) ? "active" : ""}`} onClick={() => setF({ ...f, services: f.services.includes(s) ? f.services.filter((x) => x !== s) : [...f.services, s] })}>{tx("rv.svc", s)}</button>
          ))}
        </div>
      </Field>
      <div className="grid-2">
        <Field label={t("rv.audience")}>
          <Select value={f.audience} onChange={(e) => setF({ ...f, audience: e.target.value as typeof f.audience })}>
            {(["ALL", "MALE", "FEMALE"] as const).map((a) => <option key={a} value={a}>{tx("rv.aud", a)}</option>)}
          </Select>
        </Field>
        <Field label={t("rv.maxOpen")}><input type="number" min={1} max={30} value={f.maxOpen} onChange={(e) => setF({ ...f, maxOpen: e.target.value })} /></Field>
      </div>
      <Field label={t("settings.teachingLanguages")}><input value={f.languages} onChange={(e) => setF({ ...f, languages: e.target.value })} /></Field>
      <Field label={t("rv.publicNote")}><textarea rows={2} maxLength={1000} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} dir="auto" placeholder={t("rv.publicNotePlaceholder")} /></Field>
      <ErrorBox error={save.error} />
      <div><button className="btn btn-primary" onClick={() => save.mutate(f)} disabled={save.isPending}>{t("common.save")}</button></div>
      {toast.node}
    </div>
  );
}

function ReviewerDesk() {
  const { t } = useI18n();
  const q = useQuery({ queryKey: ["review", "me"], queryFn: () => api<MyProfile>("/review/reviewers/me") });
  if (q.isLoading) return <Spinner />;
  if (!q.data?.eligible)
    return (
      <Empty>
        {t("rv.notEligible")}<br />
        <Link to="/settings?tab=teacher">{t("settings.teacher")}</Link> · <Link to="/settings?tab=verification">{t("vr.tab")}</Link>
      </Empty>
    );
  return (
    <div className="stack">
      <ReviewerSettings data={q.data} />
      <h3>{t("rv.incoming")}</h3>
      <RequestList as="reviewer" />
    </div>
  );
}

// ───────────── Page ─────────────

type Tab = "find" | "mine" | "desk";

export function ReviewPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const tab = (params.get("tab") as Tab) || "find";
  const summary = useQuery({ queryKey: ["review", "summary"], queryFn: () => api<{ reviewer: { toAnswer: number; toReview: number }; member: { toRecord: number; feedbackReady: number } }>("/review/summary"), enabled: !!user });
  const single = useQuery({ queryKey: ["review", "one", id], queryFn: () => api<{ request: ReviewRequest }>(`/review/requests/${id}`), enabled: !!id });
  const deskCount = (summary.data?.reviewer.toAnswer ?? 0) + (summary.data?.reviewer.toReview ?? 0);
  const mineCount = (summary.data?.member.toRecord ?? 0) + (summary.data?.member.feedbackReady ?? 0);
  if (id) {
    if (single.isLoading) return <Spinner />;
    if (single.isError) return <ErrorBox error={single.error} />;
    const r = single.data!.request;
    return (
      <div className="narrow stack">
        <Link to={`/review?tab=${r.reviewerId === user?.id ? "desk" : "mine"}`} className="btn-link small">{t("rv.title")}</Link>
        <RequestCard r={r} role={r.reviewerId === user?.id ? "reviewer" : "member"} />
      </div>
    );
  }
  return (
    <div className="review-page">
      <PageHeader title={t("rv.title")} subtitle={t("rv.subtitle")} />
      <Tabs<Tab>
        value={tab}
        onChange={(v) => setParams({ tab: v })}
        items={[
          { value: "find", label: t("rv.find") },
          { value: "mine", label: <>{t("rv.mine")} {mineCount > 0 && <span className="tab-count">{mineCount}</span>}</> },
          { value: "desk", label: <>{t("rv.desk")} {deskCount > 0 && <span className="tab-count">{deskCount}</span>}</> },
        ]}
      />
      {tab === "find" && <FindReviewers />}
      {tab === "mine" && <RequestList as="member" />}
      {tab === "desk" && <ReviewerDesk />}
    </div>
  );
}

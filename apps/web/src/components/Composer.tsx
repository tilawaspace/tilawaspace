import { askConfirm } from "./ConfirmDialog";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ImageSquare, Medal, Microphone, Paperclip, X } from "@phosphor-icons/react";
import { api, kindOf, type UploadResult } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { useAuth } from "../lib/auth";
import { useSiteSettings } from "../lib/site";
import type { Post, PostType } from "../lib/types";
import { SurahPicker, type Ref } from "./SurahPicker";
import { Avatar, ErrorBox, useToast } from "./ui";
import { ProgressBar, useUploads, fmtBytes } from "./Uploads";
import { Recorder } from "./Recorder";
import { track } from "../lib/firebase";
import { AudioPlayer } from "./AudioPlayer";
import { Select } from "./Select";
import { CARD_THEMES, drawTextCard, fitsCard, textCardBlob, type CardTheme } from "../lib/textCard";

const TYPES: PostType[] = ["TEXT", "RECITATION", "ACHIEVEMENT", "ANNOUNCEMENT", "TEACHING_AD", "VIDEO", "IMAGE", "AUDIO"];

interface Media { taskId: string; kind: "AUDIO" | "VIDEO" | "IMAGE"; preview: string; name: string }

export function Composer({ onPosted, defaultType = "TEXT" }: { onPosted?: (p: Post) => void; defaultType?: PostType }) {
  const { t, tx } = useI18n();
  const { user } = useAuth();
  const { limits } = useSiteSettings();
  const uploads = useUploads();
  const qc = useQueryClient();
  const toast = useToast();
  const [type, setType] = useState<PostType>(defaultType);
  const [content, setContent] = useState("");
  const [ref, setRef] = useState<Ref>({ surahNumber: null, ayahFrom: null, ayahTo: null });
  const [media, setMedia] = useState<Media | null>(null);
  /** Photos 2…10 of a multi-photo post (the first one is `media`). */
  const [more, setMore] = useState<Media[]>([]);
  const MAX_PHOTOS = 10;
  const [recording, setRecording] = useState(false);
  const [visibility, setVisibility] = useState<"PUBLIC" | "FOLLOWERS" | "PRIVATE">("PUBLIC");
  const [allowEval, setAllowEval] = useState(true);
  const [expanded, setExpanded] = useState(defaultType !== "TEXT");
  const [fileError, setFileError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const task = uploads.get(media?.taskId);
  // Short text can be posted as a designed image card.
  const [asImage, setAsImage] = useState(false);
  const [cardTheme, setCardTheme] = useState<CardTheme>("green");
  const preview = useRef<HTMLCanvasElement>(null);
  const canBeCard = !media && !recording && type !== "RECITATION" && fitsCard(content);
  const asCard = asImage && canBeCard;
  const brand = user ? `\u200E@${user.username} · tilawaspace.com` : "tilawaspace.com";
  useEffect(() => {
    if (!asCard || !preview.current) return;
    const id = setTimeout(() => { if (preview.current) void drawTextCard(preview.current, content, cardTheme, brand); }, 120);
    return () => clearTimeout(id);
  }, [asCard, content, cardTheme, brand]);

  useEffect(() => () => { if (media) URL.revokeObjectURL(media.preview); }, [media]);

  /** Several photos picked at once (or added later): the first becomes the cover, the rest follow in order. */
  const attachPhotos = (files: File[]) => {
    setFileError(null);
    const room = MAX_PHOTOS - (media ? 1 + more.length : 0);
    if (files.length > room) setFileError(t("composer.maxPhotos", { max: MAX_PHOTOS }));
    const picked = files.slice(0, Math.max(0, room));
    const ok: Media[] = [];
    for (const f of picked) {
      if (kindOf(f.type) !== "IMAGE") continue;
      if (f.size > limits.IMAGE * 1024 * 1024) { setFileError(t("upload.tooBig", { max: limits.IMAGE, kind: tx("upload.kind", "IMAGE") })); continue; }
      ok.push({ taskId: uploads.start(f, f.name, "IMAGE"), kind: "IMAGE", preview: URL.createObjectURL(f), name: f.name });
    }
    if (!ok.length) return;
    if (!media) { setMedia(ok[0]); setMore(ok.slice(1)); } else setMore((m) => [...m, ...ok]);
    if (type === "TEXT") setType("IMAGE");
    setExpanded(true);
  };

  const removePhoto = (i: number) => {
    // 0 = the cover: the next photo takes its place.
    if (i === 0) {
      if (media) uploads.dismiss(media.taskId);
      const [first, ...rest] = more;
      setMedia(first ?? null); setMore(rest);
    } else {
      const p = more[i - 1];
      if (p) uploads.dismiss(p.taskId);
      setMore((m) => m.filter((_, k) => k !== i - 1));
    }
  };

  const attach = (blob: Blob, name: string) => {
    setFileError(null);
    const kind = kindOf(blob.type);
    if (!kind) return setFileError(t("upload.badType"));
    if (blob.size > limits[kind] * 1024 * 1024) return setFileError(t("upload.tooBig", { max: limits[kind], kind: tx("upload.kind", kind) }));
    if (blob.size === 0) return setFileError(t("upload.empty"));
    const taskId = uploads.start(blob, name, kind);
    setMedia({ taskId, kind, preview: URL.createObjectURL(blob), name });
    if (type === "TEXT") setType(kind === "AUDIO" ? "RECITATION" : kind === "VIDEO" ? "VIDEO" : "IMAGE");
    setRecording(false);
    setExpanded(true);
  };

  const removeMedia = () => {
    if (media) uploads.dismiss(media.taskId);
    more.forEach((p) => uploads.dismiss(p.taskId));
    setMedia(null);
    setMore([]);
  };

  const reset = () => {
    setContent("");
    setMedia(null);
    setMore([]);
    setRef({ surahNumber: null, ayahFrom: null, ayahTo: null });
    setType("TEXT");
    setExpanded(false);
    setRecording(false);
    setAsImage(false);
  };

  // Nothing typed or chosen yet: the composer can fold back without losing anything.
  const untouched = !content.trim() && !media && !recording && type === "TEXT" && !ref.surahNumber;
  const collapsible = defaultType === "TEXT";
  useEffect(() => {
    if (!expanded || !collapsible) return;
    const onDown = (e: MouseEvent) => {
      const el = e.target as Element;
      // Clicks in the composer itself or in a dropdown it opened (rendered elsewhere) don't count.
      if (formRef.current?.contains(el) || el.closest?.(".sel-list")) return;
      if (untouched) setExpanded(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [expanded, collapsible, untouched]);

  const cancel = async () => {
    if (!untouched && !(await askConfirm({ message: t("composer.discardConfirm"), danger: true }))) return;
    if (media) uploads.dismiss(media.taskId);
    reset();
    (document.activeElement as HTMLElement | null)?.blur();
  };

  const body = (m?: UploadResult, extra?: UploadResult[]) => ({
    type,
    content,
    mediaUrl: m?.url,
    mediaKind: m?.kind,
    ...(m && extra?.length ? { images: [m.url, ...extra.map((x) => x.url)] } : {}),
    ...ref,
    visibility,
    evaluationEnabled: type === "RECITATION" ? allowEval : undefined,
  });

  // Client-side checks mirror the server so problems show before the upload completes.
  const validationError = (() => {
    if (type === "RECITATION") {
      if (!media || media.kind === "IMAGE") return t("upload.needAudio");
      if (!ref.surahNumber) return t("upload.needSurah");
    }
    if (!content.trim() && !media) return null;
    return null;
  })();

  const publish = useMutation({
    mutationFn: async () => {
      if (asCard) {
        // The card image carries the text; it uploads in the background like any photo.
        const blob = await textCardBlob(content, cardTheme, brand);
        const taskId = uploads.start(blob, "text-card.jpg", "IMAGE");
        const cardBody = { ...body(), type: "IMAGE" as PostType, content: "" };
        uploads.publishWhenReady(taskId, async (m) => (await api<{ post: Post }>("/posts", { body: { ...cardBody, mediaUrl: m.url, mediaKind: m.kind } })).post);
        return null;
      }
      if (!media) return (await api<{ post: Post }>("/posts", { body: body() })).post;
      const payload = body;
      const extraTasks = media.kind === "IMAGE" ? more.map((p) => p.taskId) : [];
      // A multi-photo post waits for every photo before it is created.
      const send = async (m: UploadResult) => {
        const extra = await Promise.all(extraTasks.map((id) => uploads.whenUploaded(id)));
        return (await api<{ post: Post }>("/posts", { body: payload(m, extra) })).post;
      };
      if (task?.status === "uploaded" && task.result && extraTasks.every((id) => uploads.get(id)?.status === "uploaded")) return send(task.result);
      // Still uploading: hand over to the background manager and let the user keep browsing.
      uploads.publishWhenReady(media.taskId, send);
      return null;
    },
    onSuccess: (post) => {
      if (post) track("post_create", { post_type: post.type, has_media: !!post.mediaUrl });
      reset();
      if (post) {
        qc.invalidateQueries({ queryKey: ["posts"] });
        if (media) uploads.dismiss(media.taskId);
        more.forEach((p) => uploads.dismiss(p.taskId));
        onPosted?.(post);
        toast.show(t("upload.published"));
      } else toast.show(t("upload.willPublish"));
    },
  });

  if (!user) return null;
  const isRecitation = type === "RECITATION";
  const uploadFailed = task?.status === "error" || task?.status === "canceled";

  return (
    <form
      ref={formRef}
      className="card composer"
      onSubmit={(e) => { e.preventDefault(); publish.mutate(); }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && collapsible && untouched && expanded && !(e.target as Element).closest(".combo, .sel")) {
          setExpanded(false);
          (e.target as HTMLElement).blur?.();
        }
      }}
    >
      <div className="row gap">
        <Link to={`/u/${user.username}`} className="composer-avatar" aria-label={t("nav.profile")}><Avatar user={user} size={44} /></Link>
        <div className="composer-field grow">
          <textarea
            className={expanded ? "" : "composer-collapsed"}
            rows={expanded ? 3 : 1}
            placeholder={expanded ? t("composer.placeholder") : ""}
            aria-label={t("composer.placeholder")}
            value={content}
            onFocus={() => setExpanded(true)}
            onChange={(e) => setContent(e.target.value)}
            maxLength={5000}
            dir="auto"
          />
          {!expanded && !content && <ComposerHint hints={t("composer.hints").split("|")} />}
        </div>
      </div>
      {expanded && (
        <div className="stack mt">
          <div className="row wrap gap-sm">
            {TYPES.map((tp) => (
              <button type="button" key={tp} className={`pill ${type === tp ? "active" : ""}`} onClick={() => setType(tp)}>
                {tx("postType", tp)}
              </button>
            ))}
            {/* A competition has its own form (dates, places, joining rules…). */}
            <Link className="pill pill-comp" to="/competitions/new"><Medal size={16} weight="duotone" /> {tx("postType", "COMPETITION")}</Link>
          </div>
          <SurahPicker value={ref} onChange={setRef} required={isRecitation} />

          {media ? (
            <div className="media-preview card-inset">
              <div className="row between gap-sm">
                <span className="small">{media.kind === "IMAGE" && more.length > 0
                  ? <strong>{t("composer.photosCount", { n: 1 + more.length })}</strong>
                  : <><strong>{tx("upload.kind", media.kind)}</strong> · {media.name} {task && <span className="muted">({fmtBytes(task.size)})</span>}</>}</span>
                <button type="button" className="btn-icon" onClick={removeMedia} aria-label={t("composer.removeMedia")} title={t("composer.removeMedia")}><X size={18} /></button>
              </div>
              {media.kind === "AUDIO" && <AudioPlayer src={media.preview} preload="auto" />}
              {media.kind === "VIDEO" && <video controls src={media.preview} playsInline />}
              {media.kind === "IMAGE" && (
                <div className="photo-grid-edit">
                  {[media, ...more].map((p, i) => {
                    const pt = uploads.get(p.taskId);
                    return (
                      <div key={p.taskId} className="photo-tile">
                        <img src={p.preview} alt="" />
                        {i === 0 && more.length > 0 && <span className="photo-cover">{t("composer.cover")}</span>}
                        {pt && pt.status === "uploading" && <span className="photo-progress" style={{ width: `${Math.round((pt.loaded / Math.max(1, pt.size)) * 100)}%` }} />}
                        {pt?.status === "error" && <span className="photo-failed">!</span>}
                        <button type="button" className="photo-x" onClick={() => removePhoto(i)} aria-label={t("composer.removeMedia")}><X size={14} /></button>
                      </div>
                    );
                  })}
                  {1 + more.length < MAX_PHOTOS && (
                    <label className="photo-add">
                      <input type="file" hidden multiple accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => { attachPhotos(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
                      <ImageSquare size={22} />
                      <span>{t("composer.addPhoto")}</span>
                      <span className="muted small">{1 + more.length}/{MAX_PHOTOS}</span>
                    </label>
                  )}
                </div>
              )}
              {task && media.kind !== "IMAGE" && <ProgressBar task={task} />}
              {uploadFailed && <button type="button" className="btn btn-ghost btn-sm" onClick={() => { const m = media; removeMedia(); fileRef.current?.click(); void m; }}>{t("upload.chooseAgain")}</button>}
            </div>
          ) : recording ? (
            <Recorder onUse={attach} onCancel={() => setRecording(false)} />
          ) : (
            <div className="row wrap gap-sm">
              <input
                ref={fileRef}
                type="file"
                hidden
                multiple
                accept="audio/*,video/*,image/jpeg,image/png,image/webp,image/gif"
                onChange={(e) => {
                  const fs = Array.from(e.target.files ?? []);
                  // Photos: up to 10 in one post. Audio or video: one file.
                  if (fs.length && fs.every((f) => kindOf(f.type) === "IMAGE")) attachPhotos(fs);
                  else if (fs[0]) attach(fs[0], fs[0].name);
                  e.target.value = "";
                }}
              />
              <button type="button" className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
                <Paperclip size={18} /> {t("composer.attach")}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setRecording(true)}>
                <Microphone size={18} /> {t("composer.record")}
              </button>
              <span className="muted small">{t("upload.limits", { img: limits.IMAGE, audio: limits.AUDIO, video: limits.VIDEO })}</span>
            </div>
          )}
          {fileError && <p className="alert alert-error small">{fileError}</p>}

          {canBeCard && (
            <div className="text-card-opt card-inset">
              <label className="row gap-sm">
                <input type="checkbox" checked={asImage} onChange={(e) => setAsImage(e.target.checked)} />
                <ImageSquare size={18} />
                <span><strong>{t("composer.asImage")}</strong> <span className="muted small">— {t("composer.asImageHint")}</span></span>
              </label>
              {asImage && (
                <div className="text-card-body">
                  <canvas ref={preview} className="text-card-preview" width={1080} height={1080} aria-label={t("composer.asImage")} />
                  <div className="text-card-themes" role="radiogroup" aria-label={t("composer.cardStyle")}>
                    {(Object.keys(CARD_THEMES) as CardTheme[]).map((k) => (
                      <button
                        type="button" key={k} role="radio" aria-checked={cardTheme === k} aria-label={k}
                        className={`swatch ${cardTheme === k ? "on" : ""}`}
                        style={{ background: CARD_THEMES[k].bg[0], borderColor: CARD_THEMES[k].accent }}
                        onClick={() => setCardTheme(k)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="row wrap gap between">
            <div className="row wrap gap-sm">
              <label className="row gap-sm small">
                {t("composer.visibility")}
                <Select value={visibility} onChange={(e) => setVisibility(e.target.value as typeof visibility)}>
                  {(["PUBLIC", "FOLLOWERS", "PRIVATE"] as const).map((v) => <option key={v} value={v}>{tx("visibility", v)}</option>)}
                </Select>
              </label>
              {isRecitation && (
                <label className="row gap-sm small">
                  <input type="checkbox" checked={allowEval} onChange={(e) => setAllowEval(e.target.checked)} />
                  {t("composer.allowEvaluation")}
                </label>
              )}
            </div>
            <div className="row gap-sm">
              {collapsible && (
                <button type="button" className="btn btn-ghost" onClick={cancel}>{t("common.cancel")}</button>
              )}
              <button
                className="btn btn-primary"
                disabled={publish.isPending || recording || uploadFailed || !!validationError || (!content.trim() && !media)}
                title={validationError ?? undefined}
              >
                {task?.status === "uploading" ? t("upload.publishWhenDone") : t("composer.publish")}
              </button>
            </div>
          </div>
          {validationError && (content.trim() || media) && <p className="small muted">{validationError}</p>}
          <ErrorBox error={publish.error} />
        </div>
      )}
      {toast.node}
    </form>
  );
}

/** Folded composer prompt: short hints that take turns, sliding up — each fits a narrow phone on one line. */
function ComposerHint({ hints }: { hints: string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (hints.length < 2 || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setI((n) => (n + 1) % hints.length), 3200);
    return () => window.clearInterval(id);
  }, [hints.length]);
  return (
    <span className="composer-hint" aria-hidden>
      <span key={i} className="composer-hint-text">{hints[i % hints.length]}</span>
    </span>
  );
}

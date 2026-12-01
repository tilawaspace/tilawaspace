import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, mediaUrl, uploadFile } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { useAuth } from "../lib/auth";
import type { Post, PostType } from "../lib/types";
import { SurahPicker, type Ref } from "./SurahPicker";
import { Avatar, ErrorBox } from "./ui";

const TYPES: PostType[] = ["TEXT", "RECITATION", "ACHIEVEMENT", "ANNOUNCEMENT", "TEACHING_AD", "VIDEO", "IMAGE", "AUDIO"];

/** In-browser audio recorder using MediaRecorder. */
function useRecorder(onDone: (blob: Blob) => void) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const rec = useRef<MediaRecorder | null>(null);
  useEffect(() => {
    if (!recording) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [recording]);
  const start = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mime = ["audio/webm", "audio/mp4", "audio/ogg"].find((m) => MediaRecorder.isTypeSupported(m)) ?? "";
    const r = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const chunks: Blob[] = [];
    r.ondataavailable = (e) => chunks.push(e.data);
    r.onstop = () => {
      stream.getTracks().forEach((tr) => tr.stop());
      onDone(new Blob(chunks, { type: (r.mimeType || "audio/webm").split(";")[0] }));
    };
    r.start();
    rec.current = r;
    setSeconds(0);
    setRecording(true);
  };
  const stop = () => {
    rec.current?.stop();
    setRecording(false);
  };
  return { recording, seconds, start, stop, supported: typeof window !== "undefined" && "MediaRecorder" in window };
}

export function Composer({ onPosted, defaultType = "TEXT" }: { onPosted?: (p: Post) => void; defaultType?: PostType }) {
  const { t, tx } = useI18n();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [type, setType] = useState<PostType>(defaultType);
  const [content, setContent] = useState("");
  const [ref, setRef] = useState<Ref>({ surahNumber: null, ayahFrom: null, ayahTo: null });
  const [media, setMedia] = useState<{ url: string; kind: "AUDIO" | "VIDEO" | "IMAGE" } | null>(null);
  const [visibility, setVisibility] = useState<"PUBLIC" | "FOLLOWERS" | "PRIVATE">("PUBLIC");
  const [allowEval, setAllowEval] = useState(true);
  const [expanded, setExpanded] = useState(defaultType !== "TEXT");
  const fileRef = useRef<HTMLInputElement>(null);

  const upload = useMutation({
    mutationFn: ({ blob, name }: { blob: Blob; name: string }) => uploadFile(blob, name),
    onSuccess: (r) => {
      setMedia({ url: r.url, kind: r.kind });
      if (r.kind === "AUDIO" && type === "TEXT") setType("RECITATION");
      if (r.kind === "VIDEO" && type === "TEXT") setType("VIDEO");
      if (r.kind === "IMAGE" && type === "TEXT") setType("IMAGE");
    },
  });
  const recorder = useRecorder((blob) => upload.mutate({ blob, name: `recitation.${blob.type.split("/")[1] || "webm"}` }));

  const publish = useMutation({
    mutationFn: () =>
      api<{ post: Post }>("/posts", {
        body: {
          type,
          content,
          mediaUrl: media?.url,
          mediaKind: media?.kind,
          ...ref,
          visibility,
          evaluationEnabled: type === "RECITATION" ? allowEval : undefined,
        },
      }),
    onSuccess: ({ post }) => {
      setContent("");
      setMedia(null);
      setRef({ surahNumber: null, ayahFrom: null, ayahTo: null });
      setType("TEXT");
      setExpanded(false);
      qc.invalidateQueries({ queryKey: ["posts"] });
      onPosted?.(post);
    },
  });

  if (!user) return null;
  const isRecitation = type === "RECITATION";

  return (
    <form className="card composer" onSubmit={(e) => { e.preventDefault(); publish.mutate(); }}>
      <div className="row gap">
        <Avatar user={user} size={44} />
        <textarea
          className="grow"
          rows={expanded ? 3 : 1}
          placeholder={t("composer.placeholder")}
          value={content}
          onFocus={() => setExpanded(true)}
          onChange={(e) => setContent(e.target.value)}
          maxLength={5000}
        />
      </div>
      {expanded && (
        <div className="stack mt">
          <div className="row wrap gap-sm">
            {TYPES.map((tp) => (
              <button type="button" key={tp} className={`pill ${type === tp ? "active" : ""}`} onClick={() => setType(tp)}>
                {tx("postType", tp)}
              </button>
            ))}
          </div>
          <SurahPicker value={ref} onChange={setRef} required={isRecitation} />
          {media ? (
            <div className="media-preview">
              {media.kind === "AUDIO" && <audio controls src={mediaUrl(media.url)} />}
              {media.kind === "VIDEO" && <video controls src={mediaUrl(media.url)} />}
              {media.kind === "IMAGE" && <img src={mediaUrl(media.url)} alt="" />}
              <button type="button" className="btn-link small" onClick={() => setMedia(null)}>{t("composer.removeMedia")}</button>
            </div>
          ) : (
            <div className="row wrap gap-sm">
              <input
                ref={fileRef}
                type="file"
                hidden
                accept="audio/*,video/*,image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) upload.mutate({ blob: f, name: f.name });
                  e.target.value = "";
                }}
              />
              <button type="button" className="btn btn-ghost" onClick={() => fileRef.current?.click()} disabled={upload.isPending || recorder.recording}>
                📎 {t("composer.attach")}
              </button>
              {recorder.supported &&
                (recorder.recording ? (
                  <button type="button" className="btn btn-danger" onClick={recorder.stop}>
                    ⏹ {t("composer.stop")} · {Math.floor(recorder.seconds / 60)}:{String(recorder.seconds % 60).padStart(2, "0")}
                  </button>
                ) : (
                  <button type="button" className="btn btn-ghost" onClick={() => recorder.start().catch((e) => alert(e.message))} disabled={upload.isPending}>
                    🎙 {t("composer.record")}
                  </button>
                ))}
              {upload.isPending && <span className="muted small">{t("composer.uploading")}</span>}
            </div>
          )}
          <div className="row wrap gap between">
            <div className="row wrap gap-sm">
              <label className="row gap-sm small">
                {t("composer.visibility")}
                <select value={visibility} onChange={(e) => setVisibility(e.target.value as typeof visibility)}>
                  {(["PUBLIC", "FOLLOWERS", "PRIVATE"] as const).map((v) => <option key={v} value={v}>{tx("visibility", v)}</option>)}
                </select>
              </label>
              {isRecitation && (
                <label className="row gap-sm small">
                  <input type="checkbox" checked={allowEval} onChange={(e) => setAllowEval(e.target.checked)} />
                  {t("composer.allowEvaluation")}
                </label>
              )}
            </div>
            <button className="btn btn-primary" disabled={publish.isPending || upload.isPending || recorder.recording || (!content.trim() && !media)}>
              {t("composer.publish")}
            </button>
          </div>
          <ErrorBox error={upload.error || publish.error} />
        </div>
      )}
    </form>
  );
}

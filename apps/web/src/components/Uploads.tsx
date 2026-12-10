import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle, CloudArrowUp, WarningCircle, X, ArrowClockwise } from "@phosphor-icons/react";
import { ApiError, uploadWithProgress, type UploadResult } from "../lib/api";
import { useI18n } from "../lib/i18n";
import type { Post } from "../lib/types";

export type UploadStatus = "uploading" | "uploaded" | "publishing" | "published" | "error" | "canceled";

export interface UploadTask {
  id: string;
  name: string;
  kind: "AUDIO" | "VIDEO" | "IMAGE";
  size: number;
  loaded: number;
  speed: number; // bytes/s
  status: UploadStatus;
  result?: UploadResult;
  error?: string;
  /** When set, the post is created automatically as soon as the upload finishes. */
  queuedPost?: (media: UploadResult) => Promise<Post>;
  post?: Post;
}

interface Ctx {
  tasks: UploadTask[];
  start: (file: Blob, name: string, kind: UploadTask["kind"]) => string;
  get: (id: string | null | undefined) => UploadTask | undefined;
  /** Publish now if uploaded, otherwise publish automatically when the upload completes. */
  publishWhenReady: (id: string, publish: (media: UploadResult) => Promise<Post>) => void;
  cancel: (id: string) => void;
  dismiss: (id: string) => void;
  /** Resolves with the upload's result once it has finished (rejects if it fails or is canceled). */
  whenUploaded: (id: string) => Promise<UploadResult>;
}

const UploadCtx = createContext<Ctx | null>(null);
export const useUploads = () => {
  const c = useContext(UploadCtx);
  if (!c) throw new Error("useUploads outside provider");
  return c;
};

let seq = 0;

export function UploadProvider({ children }: { children: ReactNode }) {
  const [tasks, setTasks] = useState<UploadTask[]>([]);
  const files = useRef(new Map<string, { file: Blob; name: string; abort?: () => void }>());
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;
  const qc = useQueryClient();

  const patch = useCallback((id: string, p: Partial<UploadTask>) => setTasks((ts) => ts.map((t) => (t.id === id ? { ...t, ...p } : t))), []);

  const runPublish = useCallback(
    async (id: string, publish: (m: UploadResult) => Promise<Post>, media: UploadResult) => {
      patch(id, { status: "publishing" });
      try {
        const post = await publish(media);
        patch(id, { status: "published", post, queuedPost: undefined });
        qc.invalidateQueries({ queryKey: ["posts"] });
      } catch (e) {
        patch(id, { status: "error", error: e instanceof Error ? e.message : String(e) });
      }
    },
    [patch, qc],
  );

  const upload = useCallback(
    (id: string) => {
      const f = files.current.get(id);
      if (!f) return;
      let last = { t: performance.now(), loaded: 0 };
      const { promise, abort } = uploadWithProgress(f.file, f.name, (loaded) => {
        const now = performance.now();
        const dt = (now - last.t) / 1000;
        if (dt >= 0.4) {
          const speed = (loaded - last.loaded) / dt;
          last = { t: now, loaded };
          patch(id, { loaded, speed });
        } else patch(id, { loaded });
      });
      f.abort = abort;
      patch(id, { status: "uploading", loaded: 0, error: undefined });
      promise
        .then((result) => {
          const task = tasksRef.current.find((t) => t.id === id);
          patch(id, { status: "uploaded", loaded: f.file.size, result });
          if (task?.queuedPost) runPublish(id, task.queuedPost, result);
        })
        .catch((e: ApiError) => {
          if (e.code === "ABORTED") patch(id, { status: "canceled" });
          else patch(id, { status: "error", error: e.message });
        });
    },
    [patch, runPublish],
  );

  const start = useCallback(
    (file: Blob, name: string, kind: UploadTask["kind"]) => {
      const id = `u${Date.now()}${seq++}`;
      files.current.set(id, { file, name });
      setTasks((ts) => [...ts, { id, name, kind, size: file.size, loaded: 0, speed: 0, status: "uploading" }]);
      setTimeout(() => upload(id));
      return id;
    },
    [upload],
  );

  const publishWhenReady = useCallback(
    (id: string, publish: (m: UploadResult) => Promise<Post>) => {
      const t = tasksRef.current.find((x) => x.id === id);
      // A task started in this same tick is not rendered yet: queue on the pending state update.
      if (!t) return patch(id, { queuedPost: publish });
      if (t.status === "uploaded" && t.result) runPublish(id, publish, t.result);
      else patch(id, { queuedPost: publish });
    },
    [patch, runPublish],
  );

  const whenUploaded = useCallback((id: string) => new Promise<UploadResult>((resolve, reject) => {
    const check = () => {
      const t = tasksRef.current.find((x) => x.id === id);
      if (t?.status === "uploaded" && t.result) return resolve(t.result);
      if (!t || t.status === "error" || t.status === "canceled") return reject(new Error(t?.error ?? "Upload failed"));
      setTimeout(check, 300);
    };
    setTimeout(check, 0);
  }), []);

  const cancel = useCallback((id: string) => files.current.get(id)?.abort?.(), []);
  const dismiss = useCallback((id: string) => {
    files.current.get(id)?.abort?.();
    files.current.delete(id);
    setTasks((ts) => ts.filter((t) => t.id !== id));
  }, []);
  const retry = useCallback((id: string) => {
    const t = tasksRef.current.find((x) => x.id === id);
    if (t?.result && t.queuedPost) runPublish(id, t.queuedPost, t.result);
    else upload(id);
  }, [runPublish, upload]);

  // Warn before leaving the site while an upload is still running.
  useEffect(() => {
    const busy = tasks.some((t) => t.status === "uploading" || t.status === "publishing");
    if (!busy) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [tasks]);

  return (
    <UploadCtx.Provider value={{ tasks, start, get: (id) => tasks.find((t) => t.id === id), publishWhenReady, cancel, dismiss, whenUploaded }}>
      {children}
      <UploadDock tasks={tasks.filter((t) => t.queuedPost || t.status === "publishing" || t.status === "published" || (t.status === "error" && t.queuedPost))} onCancel={cancel} onDismiss={dismiss} onRetry={retry} />
    </UploadCtx.Provider>
  );
}

export const fmtBytes = (n: number) =>
  n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`;

export function ProgressBar({ task }: { task: UploadTask }) {
  const { t } = useI18n();
  const pct = task.size ? Math.min(100, Math.round((task.loaded / task.size) * 100)) : 0;
  const eta = task.speed > 0 ? Math.max(0, Math.round((task.size - task.loaded) / task.speed)) : null;
  const done = task.status !== "uploading";
  return (
    <div className="progress-wrap" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={done ? 100 : pct}>
      <div className="progress-track">
        <div className={`progress-fill ${task.status}`} style={{ width: `${done && task.status !== "error" && task.status !== "canceled" ? 100 : pct}%` }} />
      </div>
      <div className="progress-meta small muted">
        {task.status === "uploading" && (
          <>
            <span dir="ltr">{pct}% · {fmtBytes(task.loaded)} / {fmtBytes(task.size)}</span>
            {task.speed > 0 && <span dir="ltr">{fmtBytes(task.speed)}/s{eta != null && eta > 0 ? ` · ${t("upload.eta", { s: eta })}` : ""}</span>}
          </>
        )}
        {task.status === "uploaded" && <span>✓ {t("upload.uploaded")} · {fmtBytes(task.size)}</span>}
        {task.status === "publishing" && <span>{t("upload.publishing")}</span>}
        {task.status === "published" && <span>✓ {t("upload.published")}</span>}
        {task.status === "canceled" && <span>{t("upload.canceled")}</span>}
        {task.status === "error" && <span className="danger">{task.error}</span>}
      </div>
    </div>
  );
}

/** Floating panel that follows the user across pages while queued posts upload & publish. */
function UploadDock({ tasks, onCancel, onDismiss, onRetry }: { tasks: UploadTask[]; onCancel: (id: string) => void; onDismiss: (id: string) => void; onRetry: (id: string) => void }) {
  const { t } = useI18n();
  useEffect(() => {
    // Auto-hide successfully published items after a while.
    const done = tasks.filter((x) => x.status === "published");
    if (!done.length) return;
    const id = setTimeout(() => done.forEach((d) => onDismiss(d.id)), 12000);
    return () => clearTimeout(id);
  }, [tasks, onDismiss]);
  if (!tasks.length) return null;
  return (
    <div className="upload-dock" role="status" aria-live="polite">
      {tasks.map((task) => (
        <div key={task.id} className={`upload-item ${task.status}`}>
          <span className="upload-ico">
            {task.status === "published" ? <CheckCircle size={22} weight="fill" /> : task.status === "error" ? <WarningCircle size={22} weight="fill" /> : <CloudArrowUp size={22} weight="duotone" className={task.status === "uploading" ? "pulse" : ""} />}
          </span>
          <div className="grow">
            <div className="upload-title">
              {task.status === "published" ? t("upload.postLive") : task.status === "error" ? t("upload.failed") : t("upload.postingInBackground")}
            </div>
            <ProgressBar task={task} />
          </div>
          <div className="upload-actions">
            {task.status === "published" && task.post && <Link to={`/p/${task.post.id}`} className="btn btn-primary btn-sm" onClick={() => onDismiss(task.id)}>{t("upload.view")}</Link>}
            {task.status === "error" && <button className="btn-icon" onClick={() => onRetry(task.id)} aria-label={t("upload.retry")} title={t("upload.retry")}><ArrowClockwise size={18} /></button>}
            {task.status === "uploading" ? (
              <button className="btn-icon" onClick={() => onCancel(task.id)} aria-label={t("common.cancel")} title={t("common.cancel")}><X size={18} /></button>
            ) : (
              task.status !== "publishing" && <button className="btn-icon" onClick={() => onDismiss(task.id)} aria-label={t("common.close")}><X size={18} /></button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}


import { useBackClose } from "../lib/useBackClose";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellRinging, Microphone, ShareFat, Trash, LockSimple } from "@phosphor-icons/react";
import { api, mediaUrl, uploadWithProgress } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { PageHeader, Spinner, ErrorBox, useToast } from "../components/ui";
import { Recorder } from "../components/Recorder";
import { AudioPlayer } from "../components/AudioPlayer";
import { askConfirm } from "../components/ConfirmDialog";
import type { Post } from "../lib/types";

interface VoiceAdhan { id: string; title: string; url: string; durationSec: number; fajr: boolean; postId: string | null; createdAt: string }

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** Duration of a recorded blob (0 when the browser can't tell). */
function durationOf(blob: Blob): Promise<number> {
  return new Promise((resolve) => {
    const a = new Audio(); const url = URL.createObjectURL(blob);
    const done = (v: number) => { URL.revokeObjectURL(url); resolve(Number.isFinite(v) ? Math.round(v) : 0); };
    a.preload = "metadata"; a.onloadedmetadata = () => done(a.duration); a.onerror = () => done(0); a.src = url;
    setTimeout(() => done(0), 4000);
  });
}

/**
 * "My adhan": record the adhan in your own voice. The recordings are private (only you see this page);
 * share one as an audio post, or delete it. In the app it can also play at prayer time.
 */
export function MyAdhanPage() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const L = (a: string, e: string) => (ar ? a : e);
  const qc = useQueryClient();
  const toast = useToast();
  const list = useQuery({ queryKey: ["my-adhans"], queryFn: () => api<{ adhans: VoiceAdhan[] }>("/me/adhans") });
  const [recording, setRecording] = useState(false);
  const [draft, setDraft] = useState<{ blob: Blob; name: string; url: string } | null>(null);
  const [title, setTitle] = useState("");
  const [fajr, setFajr] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [sharing, setSharing] = useState<VoiceAdhan | null>(null);

  const save = useMutation({
    mutationFn: async () => {
      if (!draft) return;
      const secs = await durationOf(draft.blob);
      const up = await uploadWithProgress(draft.blob, draft.name, (l, t) => setProgress(t ? l / t : 0)).promise;
      const name = title.trim() || (fajr ? L("أذان الفجر بصوتي", "My Fajr adhan") : L("أذاني بصوتي", "My adhan"));
      await api("/me/adhans", { body: { url: up.url, title: name, durationSec: secs, fajr } });
    },
    onSuccess: () => {
      setDraft(null); setTitle(""); setFajr(false); setProgress(null);
      qc.invalidateQueries({ queryKey: ["my-adhans"] });
      toast.show(L("حُفظ في حسابك ✓", "Saved to your account ✓"));
    },
    onError: () => setProgress(null),
  });

  const del = useMutation({
    mutationFn: (id: string) => api(`/me/adhans/${id}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["my-adhans"] }); toast.show(L("حُذف التسجيل", "Recording deleted")); },
  });

  return (
    <div className="page my-adhan">
      <PageHeader title={L("أذاني بصوتي", "My adhan")} subtitle={L("سجّل الأذان بصوتك — تسجيلاتك خاصة بك 🔒", "Record the adhan in your own voice — your recordings are private 🔒")} />

      <section className="ma-hero">
        <h2>{L("سجّل الأذان بصوتك", "Record the adhan in your voice")}</h2>
        <p>{L("في مكان هادئ، والميكروفون على بُعد شبر من فمك. لا يظهر التسجيل لأحد إلا إذا نشرته.", "Somewhere quiet, a hand-span from the microphone. Nobody sees a recording unless you share it.")}</p>
        {!recording && !draft && (
          <button className="ma-mic" onClick={() => setRecording(true)} aria-label={L("ابدأ التسجيل", "Start recording")}><Microphone size={40} weight="fill" /></button>
        )}
      </section>

      {recording && (
        <div className="card mt">
          <Recorder
            onUse={(blob, name) => { setRecording(false); setDraft({ blob, name: name.replace(/^recitation/, "adhan"), url: URL.createObjectURL(blob) }); }}
            onCancel={() => setRecording(false)}
          />
        </div>
      )}

      {draft && (
        <div className="card mt stack">
          <strong>{L("التسجيل الجديد", "New recording")}</strong>
          <AudioPlayer src={draft.url} preload="auto" />
          <label className="field">
            <span>{L("الاسم (اختياري)", "Name (optional)")}</span>
            <input value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} placeholder={L("مثال: أذان الظهر", "e.g. Dhuhr adhan")} />
          </label>
          <label className="row gap-sm">
            <input type="checkbox" checked={fajr} onChange={(e) => setFajr(e.target.checked)} />
            <span>{L("هذا أذان الفجر (فيه «الصلاة خير من النوم»)", "This is a Fajr adhan (with \"As-salatu khayrun min an-nawm\")")}</span>
          </label>
          {progress != null && <div className="tk-bar"><span style={{ width: `${Math.round(progress * 100)}%` }} /></div>}
          <ErrorBox error={save.error} />
          <div className="row gap-sm">
            <button className="btn btn-primary" disabled={save.isPending} onClick={() => save.mutate()}>{save.isPending ? L("جارٍ الحفظ…", "Saving…") : L("حفظ في حسابي", "Save to my account")}</button>
            <button className="btn btn-ghost" disabled={save.isPending} onClick={() => { setDraft(null); setRecording(true); }}>{L("إعادة التسجيل", "Record again")}</button>
          </div>
        </div>
      )}

      <div className="row between mt">
        <h3>{L("تسجيلاتي", "My recordings")}</h3>
        <span className="muted small"><LockSimple size={14} /> {L("خاصة بك", "Only you")}</span>
      </div>
      {list.isLoading && <Spinner />}
      <ErrorBox error={list.error || del.error} />
      {list.data && list.data.adhans.length === 0 && (
        <p className="muted center mt">{L("لا توجد تسجيلات بعد. سجّل أذانك الأول.", "No recordings yet. Record your first adhan.")}</p>
      )}
      <div className="stack mt-sm">
        {list.data?.adhans.map((a) => (
          <div key={a.id} className="card ma-item">
            <div className="row between gap-sm">
              <div>
                <strong>{a.title || L("أذاني", "My adhan")}</strong>
                <div className="muted small">{[a.durationSec ? clock(a.durationSec) : null, a.createdAt.slice(0, 10)].filter(Boolean).join(" · ")}</div>
              </div>
              <div className="row gap-sm wrap">
                {a.fajr && <span className="tk-badge gold">{L("أذان الفجر", "Fajr adhan")}</span>}
                {a.postId && <span className="tk-badge">{L("منشور", "Shared")}</span>}
              </div>
            </div>
            <AudioPlayer src={mediaUrl(a.url)} />
            <div className="row gap-sm wrap">
              {a.postId
                ? <Link className="btn btn-ghost btn-sm" to={`/p/${a.postId}`}>{L("عرض المنشور", "View post")}</Link>
                : <button className="btn btn-ghost btn-sm" onClick={() => setSharing(a)}><ShareFat size={16} /> {L("مشاركة كمنشور", "Share as a post")}</button>}
              <button
                className="btn btn-ghost btn-sm danger-text"
                onClick={async () => {
                  const ok = await askConfirm({
                    message: L(`حذف «${a.title}» نهائيًا؟`, `Delete "${a.title}"?`) + (a.postId ? L(" المنشور الذي شاركته يبقى كما هو.", " The post you shared stays.") : ""),
                    danger: true,
                  });
                  if (ok) del.mutate(a.id);
                }}
              ><Trash size={16} /> {L("حذف", "Delete")}</button>
            </div>
          </div>
        ))}
      </div>
      <p className="small muted center mt"><BellRinging size={14} /> {L("في تطبيق TilawaSpace يمكنك اختيار تسجيلك ليُرفع في وقت الصلاة.", "In the TilawaSpace app you can choose your recording to play at prayer time.")}</p>

      {sharing && <ShareDialog adhan={sharing} onClose={() => setSharing(null)} onShared={() => { setSharing(null); qc.invalidateQueries({ queryKey: ["my-adhans"] }); qc.invalidateQueries({ queryKey: ["posts"] }); toast.show(L("تم النشر ✓", "Shared ✓")); }} />}
    </div>
  );
}

/** Share a recording as an audio post: a preview, the caption and who can see it. */
function ShareDialog({ adhan, onClose, onShared }: { adhan: VoiceAdhan; onClose: () => void; onShared: () => void }) {
  useBackClose(true, onClose);
  const { lang } = useI18n();
  const ar = lang === "ar";
  const L = (a: string, e: string) => (ar ? a : e);
  const [caption, setCaption] = useState(L(`🕌 أذان بصوتي — ${adhan.title}`, `🕌 The adhan in my voice — ${adhan.title}`));
  const [visibility, setVisibility] = useState<"PUBLIC" | "FOLLOWERS">("PUBLIC");
  const share = useMutation({
    mutationFn: async () => {
      const { post } = await api<{ post: Post }>("/posts", { body: { type: "AUDIO", content: caption.trim(), visibility, mediaUrl: adhan.url, mediaKind: "AUDIO" } });
      await api(`/me/adhans/${adhan.id}`, { method: "PATCH", body: { postId: post.id } }).catch(() => {});
      return post;
    },
    onSuccess: onShared,
  });
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal card stack" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480, width: "calc(100% - 32px)" }}>
        <h3>{L("مشاركة أذانك", "Share your adhan")}</h3>
        <div className="ma-preview">
          <span className="ma-preview-icon">🕌</span>
          <div><strong>{adhan.title}</strong><div className="small">{L("صوت", "Audio")}{adhan.durationSec ? ` · ${clock(adhan.durationSec)}` : ""}</div></div>
        </div>
        <label className="field"><span>{L("نص المنشور", "Caption")}</span><textarea rows={2} value={caption} maxLength={500} onChange={(e) => setCaption(e.target.value)} /></label>
        <div className="row gap-sm">
          <button className={`pill ${visibility === "PUBLIC" ? "active" : ""}`} onClick={() => setVisibility("PUBLIC")}>🌍 {L("للجميع", "Everyone")}</button>
          <button className={`pill ${visibility === "FOLLOWERS" ? "active" : ""}`} onClick={() => setVisibility("FOLLOWERS")}>👥 {L("المتابعون", "Followers")}</button>
        </div>
        <p className="small muted">{L("يُنشر تحت «صوت» في حسابك، ويبقى التسجيل في «أذاني بصوتي».", "Posted under \"Audio\" on your profile; the recording also stays in \"My adhan\".")}</p>
        <ErrorBox error={share.error} />
        <div className="row end gap-sm">
          <button className="btn btn-ghost" onClick={onClose}>{L("إلغاء", "Cancel")}</button>
          <button className="btn btn-primary" disabled={share.isPending} onClick={() => share.mutate()}><ShareFat size={16} /> {share.isPending ? L("جارٍ النشر…", "Sharing…") : L("نشر", "Share")}</button>
        </div>
      </div>
    </div>
  );
}

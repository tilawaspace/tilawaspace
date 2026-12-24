import { useBackClose } from "../lib/useBackClose";
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { siFacebook, siMessenger, siTelegram, siWhatsapp, siX, type SimpleIcon } from "simple-icons";
import { Check, DotsThreeOutline, DownloadSimple, EnvelopeSimple, LinkSimple, X as Close } from "@phosphor-icons/react";
import { mediaUrl } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { useSurahName } from "../lib/quran";
import type { Post } from "../lib/types";

/**
 * Share a post: a preview of exactly what people will see (the post's own image or its generated card),
 * then one-tap targets — WhatsApp, Telegram, Facebook, Messenger, X, e-mail, copy link, save the image,
 * or the device's own share menu (with the image attached where the browser supports it).
 */
export function ShareSheet({ post, onClose }: { post: Post; onClose: () => void }) {
  useBackClose(true, onClose);
  const { lang } = useI18n();
  const ar = lang === "ar";
  const surahName = useSurahName();
  const [copied, setCopied] = useState(false);
  const url = `${location.origin}/p/${post.id}`;
  const preview = post.mediaKind === "IMAGE" && post.mediaUrl ? mediaUrl(post.mediaUrl)! : `/api/v1/og/post/${post.id}.png`;
  const surah = post.surahNumber ? `${ar ? "سورة " : ""}${surahName(post.surahNumber)}` : "";
  const headline = [post.author.displayName, surah].filter(Boolean).join(" · ");
  const excerpt = (post.content || "").replace(/\s+/g, " ").slice(0, 140);
  const text = [headline, excerpt].filter(Boolean).join("\n");
  const enc = encodeURIComponent;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [onClose]);

  const open = (href: string) => window.open(href, "_blank", "noopener,noreferrer,width=640,height=640");
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); } catch { /* old browsers */ }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };
  const native = async () => {
    try {
      // Attach the preview image when the browser can share files (most phones).
      const blob = await fetch(preview).then((r) => r.blob());
      const file = new File([blob], `tilawaspace-${post.id}.png`, { type: blob.type || "image/png" });
      if (navigator.canShare?.({ files: [file] })) return void (await navigator.share({ files: [file], text: `${text}\n${url}`, title: headline }));
    } catch { /* fall back to a link share */ }
    await navigator.share?.({ url, text, title: headline }).catch(() => {});
  };
  const download = async () => {
    const blob = await fetch(preview).then((r) => r.blob());
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `tilawaspace-${post.id}.png`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  const brand = (icon: SimpleIcon, label: string, href: string) => ({ key: label, label, color: `#${icon.hex}`, icon: <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden><path d={icon.path} fill="#fff" /></svg>, run: () => open(href) });
  const targets: Array<{ key: string; label: string; color: string; icon: ReactNode; run: () => void }> = [
    brand(siWhatsapp, "WhatsApp", `https://api.whatsapp.com/send?text=${enc(`${text}\n${url}`)}`),
    brand(siTelegram, "Telegram", `https://t.me/share/url?url=${enc(url)}&text=${enc(text)}`),
    brand(siFacebook, "Facebook", `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`),
    ...(/Android|iPhone|iPad/i.test(navigator.userAgent) ? [brand(siMessenger, "Messenger", `fb-messenger://share/?link=${enc(url)}`)] : []),
    brand(siX, "X", `https://twitter.com/intent/tweet?url=${enc(url)}&text=${enc(text.slice(0, 200))}`),
    { key: "email", label: ar ? "البريد" : "Email", color: "#6b7280", icon: <EnvelopeSimple size={24} color="#fff" weight="bold" />, run: () => { location.href = `mailto:?subject=${enc(headline)}&body=${enc(`${text}\n\n${url}`)}`; } },
  ];

  return createPortal(
    <div className="share-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="share-sheet" role="dialog" aria-modal="true" aria-label={ar ? "مشاركة المنشور" : "Share post"}>
        <div className="share-grip" aria-hidden />
        <div className="share-head">
          <h3>{ar ? "مشاركة المنشور" : "Share post"}</h3>
          <button type="button" className="btn-icon" onClick={onClose} aria-label={ar ? "إغلاق" : "Close"}><Close size={20} /></button>
        </div>
        {/* What the link preview will look like */}
        <div className="share-preview">
          <img src={preview} alt="" loading="eager" decoding="async" onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = "/brand/tilawaspace-cover-1200x630.png"; }} />
          <div className="share-preview-meta">
            <small dir="ltr">tilawaspace.com</small>
            <strong dir="auto">{headline}</strong>
            {excerpt && <span dir="auto">{excerpt}</span>}
          </div>
        </div>
        <div className="share-targets">
          {targets.map((x) => (
            <button key={x.key} type="button" className="share-target" onClick={x.run}>
              <span className="share-ico" style={{ background: x.color }}>{x.icon}</span>
              <span>{x.label}</span>
            </button>
          ))}
        </div>
        <div className="share-link">
          <LinkSimple size={18} />
          <input readOnly value={url} dir="ltr" onFocus={(e) => e.currentTarget.select()} aria-label={ar ? "رابط المنشور" : "Post link"} />
          <button type="button" className={`btn btn-sm ${copied ? "btn-ghost" : "btn-primary"}`} onClick={() => void copy()}>
            {copied ? <><Check size={16} weight="bold" /> {ar ? "تم النسخ" : "Copied"}</> : (ar ? "نسخ" : "Copy")}
          </button>
        </div>
        <div className="share-more">
          <button type="button" className="btn btn-ghost" onClick={() => void download()}><DownloadSimple size={18} /> {ar ? "حفظ الصورة" : "Save image"}</button>
          {"share" in navigator && <button type="button" className="btn btn-ghost" onClick={() => void native()}><DotsThreeOutline size={18} /> {ar ? "المزيد" : "More"}</button>}
        </div>
      </div>
    </div>,
    document.body,
  );
}

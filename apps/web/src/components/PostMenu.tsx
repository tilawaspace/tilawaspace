import { useEffect, useRef, useState } from "react";
import { DotsThree, Flag, LinkSimple, Trash } from "@phosphor-icons/react";
import { useI18n } from "../lib/i18n";
import { useAuth } from "../lib/auth";
import { ErrorBox, Modal } from "./ui";
import { ReportDialog } from "./ReportButton";
import { BottomSheet } from "./BottomSheet";

const isSmall = () => typeof window !== "undefined" && window.matchMedia("(max-width: 760px)").matches;

/**
 * "⋯" menu on a post: copy link, report (others' posts) and delete (own posts, or staff).
 * A dropdown on desktop and a swipeable bottom sheet on phones.
 */
export function PostMenu({ postId, authorId, onCopied, onDelete, deleting, deleteError }: {
  postId: string;
  authorId: string;
  onCopied: () => void;
  onDelete: () => void;
  deleting?: boolean;
  deleteError?: unknown;
}) {
  const { t } = useI18n();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [report, setReport] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const canDelete = !!user && (user.id === authorId || user.role !== "USER");
  const canReport = !!user && user.id !== authorId;

  useEffect(() => {
    if (!open || isSmall()) return;
    const onDoc = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const copy = async () => {
    setOpen(false);
    await navigator.clipboard?.writeText(`${location.origin}/p/${postId}`).catch(() => {});
    onCopied();
  };

  const items = (
    <div className="pm-items" role="menu">
      <button role="menuitem" onClick={copy}><LinkSimple size={20} /> {t("post.copyLink")}</button>
      {canReport && <button role="menuitem" onClick={() => { setOpen(false); setReport(true); }}><Flag size={20} /> {t("post.reportPost")}</button>}
      {canDelete && <button role="menuitem" className="danger-item" onClick={() => { setOpen(false); setConfirmDel(true); }}><Trash size={20} /> {t("post.deletePost")}</button>}
    </div>
  );

  return (
    <div className="pm-wrap" ref={wrap}>
      <button className="pm-btn" onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open} aria-label={t("post.moreActions")} title={t("post.moreActions")}>
        <DotsThree size={22} weight="bold" />
      </button>
      {open && (isSmall() ? <BottomSheet onClose={() => setOpen(false)} label={t("post.moreActions")}>{items}</BottomSheet> : <div className="pm-dropdown">{items}</div>)}
      {canReport && <ReportDialog open={report} onClose={() => setReport(false)} targetType="POST" targetId={postId} />}
      <Modal open={confirmDel} onClose={() => setConfirmDel(false)} title={t("post.deletePost")}>
        <div className="stack">
          <p>{t("post.deleteConfirm")}</p>
          <ErrorBox error={deleteError} />
          <div className="row gap-sm">
            <button className="btn btn-danger" disabled={deleting} onClick={onDelete}><Trash size={16} /> {t("common.delete")}</button>
            <button className="btn btn-ghost" onClick={() => setConfirmDel(false)}>{t("common.cancel")}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

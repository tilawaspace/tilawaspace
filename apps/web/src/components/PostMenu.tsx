import { useState } from "react";
import { DownloadSimple, Flag, LinkSimple, Trash } from "@phosphor-icons/react";
import { mediaUrl } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { useAuth } from "../lib/auth";
import { ErrorBox, Modal } from "./ui";
import { ReportDialog } from "./ReportButton";
import { MoreMenu, type MoreItem } from "./MoreMenu";


/**
 * "⋯" menu on a post: copy link, report (others' posts) and delete (own posts, or staff).
 * A dropdown on desktop and a swipeable bottom sheet on phones.
 */
export function PostMenu({ postId, authorId, onCopied, onDelete, deleting, deleteError, media }: {
  postId: string;
  /** The post's image, audio or video, offered as "Download". */
  media?: { url: string; kind: "AUDIO" | "VIDEO" | "IMAGE" } | null;
  authorId: string;
  onCopied: () => void;
  onDelete: () => void;
  deleting?: boolean;
  deleteError?: unknown;
}) {
  const { t } = useI18n();
  const { user } = useAuth();
  const [report, setReport] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const canDelete = !!user && (user.id === authorId || user.role !== "USER");
  const canReport = !!user && user.id !== authorId;

  const copy = async () => {
    await navigator.clipboard?.writeText(`${location.origin}/p/${postId}`).catch(() => {});
    onCopied();
  };
  const download = () => {
    if (!media) return;
    const url = mediaUrl(media.url)!;
    const a = document.createElement("a");
    a.href = url + (url.includes("?") ? "&" : "?") + "download=1";
    a.download = `tilawaspace-${url.split("/").pop()?.split("?")[0] ?? postId}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };
  const items: MoreItem[] = [
    { key: "copy", icon: <LinkSimple size={20} />, label: t("post.copyLink"), onSelect: copy },
    ...(media ? [{ key: "download", icon: <DownloadSimple size={20} />, label: t(`post.download${media.kind}` as "post.downloadIMAGE"), onSelect: download }] : []),
    ...(canReport ? [{ key: "report", icon: <Flag size={20} />, label: t("post.reportPost"), onSelect: () => setReport(true) }] : []),
    ...(canDelete ? [{ key: "delete", icon: <Trash size={20} />, label: t("post.deletePost"), onSelect: () => setConfirmDel(true), danger: true }] : []),
  ];

  return (
    <>
      <MoreMenu label={t("post.moreActions")} items={items} />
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
    </>
  );
}

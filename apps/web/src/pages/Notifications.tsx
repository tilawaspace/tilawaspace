import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useI18n, useTimeAgo } from "../lib/i18n";
import type { Notification } from "../lib/types";
import { Avatar, InfiniteList, PageHeader } from "../components/ui";
import { LogoMark } from "../components/Logo";

function target(n: Notification): string {
  // Updates about a parent's child open the child's page in the Kids section.
  const childId = typeof n.data?.childId === "string" ? n.data.childId : null;
  if (childId && n.type !== "CERTIFICATE") return `/kids/${childId}`;
  switch (n.type) {
    case "GUARDIAN_INVITATION": return "/kids";
    case "GUARDIAN_LINKED": case "GUARDIAN_DECLINED": case "GUARDIAN_UNLINKED": return `/workspace/students/${n.entityId}`;
    case "FOLLOW": return n.actor ? `/u/${n.actor.username}` : "#";
    case "LIKE": case "COMMENT": case "REPLY": case "EVALUATION": return `/p/${n.entityId}`;
    case "REVIEW": return "/settings";
    case "INVITATION": case "LESSON_SCHEDULED": case "LESSON_UPDATED": case "LESSON_CANCELLED": case "LESSON_REMINDER":
    case "ABSENCE": case "STUDENT_OF_MONTH": return "/learning";
    case "ASSESSMENT": return `/learning/${n.entityId}`;
    case "INVITATION_ACCEPTED": case "INVITATION_DECLINED": return `/workspace/students/${n.entityId}`;
    case "CERTIFICATE": return `/certificates/${n.entityId}`;
    case "VERIFICATION_APPROVED": case "VERIFICATION_REJECTED": return "/settings?tab=verification";
    case "REVIEW_REQUESTED": case "REVIEW_ACCEPTED": case "REVIEW_DECLINED": case "REVIEW_CANCELLED": case "REVIEW_SUBMITTED":
    case "REVIEW_COMPLETED": case "REVIEW_RESUBMIT": case "REVIEW_RATED": return `/review/${n.entityId}`;
    default: return "#";
  }
}

export function NotificationsPage() {
  const { t, tx, fmtDate, lang } = useI18n();
  const timeAgo = useTimeAgo();
  const qc = useQueryClient();
  const markAll = useMutation({
    mutationFn: () => api("/notifications/read", { body: {} }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
      qc.invalidateQueries({ queryKey: ["unread"] });
    },
  });
  return (
    <div className="narrow">
      <PageHeader title={t("notif.title")} actions={<button className="btn btn-ghost" onClick={() => markAll.mutate()}>{t("notif.markAll")}</button>} />
      <InfiniteList<Notification>
        queryKey={["notifications"]}
        path="/notifications"
        className="card list"
        render={(n) => {
          if (n.type === "ANNOUNCEMENT") {
            const d = (n.data ?? {}) as Record<string, string | null | undefined>;
            const title = (lang === "en" && d.titleEn) || d.titleAr;
            const body = (lang === "en" && d.bodyEn) || d.bodyAr;
            const inner = (
              <>
                <span className="avatar announce-avatar"><LogoMark size={26} /></span>
                <span className="grow">
                  <span className="announce-tag small">{t("push.announcement")}</span>
                  <strong className="d-block">{title}</strong>
                  <span className="d-block">{body}</span>
                  <span className="muted small d-block">{timeAgo(n.createdAt)}</span>
                </span>
              </>
            );
            const link = d.link ?? "";
            return /^https:\/\//.test(link)
              ? <a href={link} target="_blank" rel="noopener noreferrer" className={`notif ${n.readAt ? "" : "unread"}`}>{inner}</a>
              : <Link to={link.startsWith("/") ? link : "/notifications"} className={`notif ${n.readAt ? "" : "unread"}`}>{inner}</Link>;
          }
          return (
          <Link to={target(n)} className={`notif ${n.readAt ? "" : "unread"}`}>
            {n.actor ? <Avatar user={n.actor} size={38} /> : <span className="avatar avatar-fallback">🔔</span>}
            <span className="grow">
              <strong>{n.actor?.displayName}</strong> {tx("notif", n.type)}
              {typeof n.data?.studentName === "string" && <> · <strong>{n.data.studentName}</strong></>}
              {typeof n.data?.title === "string" && <> — “{n.data.title}”</>}
              {typeof n.data?.startsAt === "string" && <span className="muted"> · {fmtDate(n.data.startsAt, { dateStyle: "medium", timeStyle: "short" })}</span>}
              <span className="muted small d-block">{timeAgo(n.createdAt)}</span>
            </span>
          </Link>
          );
        }}
      />
    </div>
  );
}

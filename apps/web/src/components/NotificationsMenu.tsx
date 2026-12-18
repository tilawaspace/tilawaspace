import { useBackClose } from "../lib/useBackClose";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, Checks } from "@phosphor-icons/react";
import { api } from "../lib/api";
import { markNotificationsSeen } from "../lib/notifSeen";
import { useI18n } from "../lib/i18n";
import type { Notification, Page } from "../lib/types";
import { NotifRow } from "../pages/Notifications";

/**
 * Bell in the top bar: opens a dropdown with the latest notifications; tapping the bell again
 * (or outside, or Escape) closes it. "See all" opens the full page with paging and delete.
 */
export function NotificationsMenu({ unread }: { unread: number }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const loc = useLocation();
  const [open, setOpen] = useState(false);
  useBackClose(open, () => setOpen(false));
  const wrap = useRef<HTMLDivElement>(null);
  const latest = useQuery({
    queryKey: ["notifications", "latest"],
    queryFn: () => api<Page<Notification>>("/notifications?limit=8"),
    enabled: open,
    staleTime: 0,
  });
  const markAll = useMutation({
    mutationFn: () => api("/notifications/read", { body: {} }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["notifications"] }); qc.invalidateQueries({ queryKey: ["unread"] }); },
  });
  useEffect(() => setOpen(false), [loc.pathname]);
  // Opened and the latest are on screen: they count as seen (badge clears).
  useEffect(() => { if (open && latest.isSuccess) markNotificationsSeen(qc); }, [open, latest.isSuccess]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown, { passive: true });
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("touchstart", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);
  const items = latest.data?.data ?? [];
  return (
    <div className="menu-wrap notif-menu" ref={wrap}>
      <button type="button" className={`btn-icon bell ${open ? "on" : ""}`} onClick={() => setOpen((o) => !o)} aria-label={t("nav.notifications")} aria-expanded={open} aria-haspopup="dialog">
        <Bell size={22} weight={open || loc.pathname === "/notifications" ? "fill" : "regular"} aria-hidden />
        {unread ? <span className="dot">{unread > 99 ? "99+" : unread}</span> : null}
      </button>
      {open && (
        <div className="notif-pop" role="dialog" aria-label={t("notif.title")}>
          <div className="notif-pop-head">
            <strong>{t("notif.title")}</strong>
            {unread > 0 && <button type="button" className="btn-link small" onClick={() => markAll.mutate()}><Checks size={15} /> {t("notif.markAll")}</button>}
          </div>
          <div className="notif-pop-list">
            {latest.isLoading ? <p className="muted small center">{t("common.loading")}</p>
              : items.length ? items.map((n) => <NotifRow key={n.id} n={n} onOpen={() => setOpen(false)} />)
              : <p className="muted small center notif-empty">{t("notif.none")}</p>}
          </div>
          <Link to="/notifications" className="notif-pop-all" onClick={() => setOpen(false)}>{t("notif.viewAll")}</Link>
        </div>
      )}
    </div>
  );
}

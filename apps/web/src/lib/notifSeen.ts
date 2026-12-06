import type { QueryClient } from "@tanstack/react-query";
import { api } from "./api";

/**
 * Opening the notifications (the bell menu or the page) counts them as seen: the badge clears at once and
 * the server marks them read. The list on screen is left as it is, so the new ones stay highlighted while
 * they are being looked at.
 */
export function markNotificationsSeen(qc: QueryClient) {
  const had = (qc.getQueryData<{ count: number }>(["unread"])?.count ?? 0) > 0;
  qc.setQueryData(["unread"], { count: 0 });
  if (!had) return;
  api("/notifications/read", { body: {} }).catch(() => qc.invalidateQueries({ queryKey: ["unread"] }));
}

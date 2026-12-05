import { useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { askConfirm } from "../components/ConfirmDialog";
import { InfiniteList, Tabs, UserLink } from "../components/ui";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useI18n } from "../lib/i18n";
import type { UserSummary } from "../lib/types";

/**
 * My followers and the people I follow — visible to me only (others see just the counts on my profile).
 * Remove a follower (they are not told) or unfollow someone.
 */
export function ConnectionsPage() {
  const { user } = useAuth();
  const { t, lang } = useI18n();
  const ar = lang === "ar";
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "following" ? "following" : "followers";
  const [gone, setGone] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  if (!user) return <Navigate to="/login" replace />;

  const act = async (u: UserSummary) => {
    const removing = tab === "followers";
    const ok = await askConfirm({
      title: removing ? (ar ? "إزالة متابع" : "Remove follower") : (ar ? "إلغاء المتابعة" : "Unfollow"),
      message: removing
        ? (ar ? `سيتوقف ${u.displayName} عن متابعتك، ولن يُبلَّغ بذلك.` : `${u.displayName} will stop following you. They won't be told.`)
        : (ar ? `هل تريد إلغاء متابعة ${u.displayName}؟` : `Unfollow ${u.displayName}?`),
      confirmLabel: removing ? (ar ? "إزالة" : "Remove") : (ar ? "إلغاء المتابعة" : "Unfollow"),
      danger: true,
    });
    if (!ok) return;
    setBusy(u.id);
    try {
      await api(removing ? `/users/me/followers/${u.id}` : `/users/${u.id}/follow`, { method: "DELETE" });
      setGone((s) => new Set(s).add(`${tab}:${u.id}`));
    } finally { setBusy(null); }
  };

  return (
    <div className="narrow stack">
      <div className="row between wrap gap-sm">
        <h1>{ar ? "المتابِعون والمتابَعون" : "Followers & following"}</h1>
        <Link to={`/u/${user.username}`} className="btn btn-ghost btn-sm">{ar ? "ملفي الشخصي" : "My profile"}</Link>
      </div>
      <Tabs
        value={tab}
        onChange={(v) => setParams(v === "following" ? { tab: "following" } : {}, { replace: true })}
        items={[{ value: "followers", label: t("profile.followers") }, { value: "following", label: t("profile.following") }]}
      />
      <p className="small muted">{ar ? "هذه القائمة تظهر لك وحدك." : "Only you can see this list."}</p>
      <InfiniteList<UserSummary>
        key={tab}
        queryKey={["connections", user.username, tab]}
        path={`/users/${user.username}/${tab}`}
        skeleton="row"
        empty={tab === "followers" ? (ar ? "لا يتابعك أحد بعد." : "No followers yet.") : (ar ? "لا تتابع أحدًا بعد." : "You don't follow anyone yet.")}
        render={(u) => gone.has(`${tab}:${u.id}`) ? null : (
          <div className="card row between gap-sm connection-row">
            <UserLink user={u} avatar={44} />
            <button type="button" className="btn btn-ghost btn-sm" disabled={busy === u.id} onClick={() => void act(u)}>
              {tab === "followers" ? (ar ? "إزالة" : "Remove") : (ar ? "إلغاء المتابعة" : "Unfollow")}
            </button>
          </div>
        )}
      />
    </div>
  );
}

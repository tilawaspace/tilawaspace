import { siApple, siGoogleplay, siHuawei } from "simple-icons";
import { DeviceMobile } from "@phosphor-icons/react";
import { useI18n } from "../lib/i18n";
import { useSiteSettings } from "../lib/site";

const STORES = [
  { key: "android", icon: siGoogleplay, small: "store.getItOn", name: "store.name.android" },
  { key: "ios", icon: siApple, small: "store.downloadOn", name: "store.name.ios" },
  { key: "huawei", icon: siHuawei, small: "store.exploreOn", name: "store.name.huawei" },
] as const;

/**
 * App download buttons. Links come from the admin dashboard; a store without a link is
 * hidden, and if no store is available yet a "coming soon" note is shown instead.
 */
export function AppBadges({ variant = "row", title = true }: { variant?: "row" | "card" | "compact" | "links"; title?: boolean }) {
  const { t } = useI18n();
  const { links, isLoading } = useSiteSettings();
  if (isLoading || !links) return null;
  const available = STORES.filter((s) => links.apps[s.key]);
  // Footer: plain store names (the full buttons already appear elsewhere on the page).
  if (variant === "links") {
    if (!available.length) return null;
    return (
      <div className="app-section">
        {title && <h4>{t("store.title")}</h4>}
        <p className="store-links">
          {available.map((s, i) => (
            <span key={s.key}>
              {i > 0 && <span className="sep" aria-hidden> · </span>}
              <a href={links.apps[s.key]} target="_blank" rel="noreferrer noopener">{t(s.name)}</a>
            </span>
          ))}
        </p>
      </div>
    );
  }
  const body = available.length ? (
    <div className={`store-badges variant-${variant}`}>
      {available.map((s) => (
        <a key={s.key} className="store-badge" href={links.apps[s.key]} target="_blank" rel="noreferrer noopener" aria-label={`${t(s.small)} ${t(s.name)}`}>
          <span className={`store-ico ${s.key}`}><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden><path d={s.icon.path} fill="currentColor" /></svg></span>
          <span className="store-text">
            <small>{t(s.small)}</small>
            <strong>{t(s.name)}</strong>
          </span>
        </a>
      ))}
    </div>
  ) : (
    <p className="muted small">{t("store.soon")}</p>
  );
  if (variant !== "card") return <div className="app-section">{title && <h4>{t("store.title")}</h4>}{body}</div>;
  return (
    <div className="card app-card">
      <div className="row gap-sm">
        <span className="app-card-ico"><DeviceMobile size={26} weight="duotone" /></span>
        <div>
          <h3>{t("store.title")}</h3>
          <p className="small muted">{t("store.text")}</p>
        </div>
      </div>
      {body}
    </div>
  );
}

import { siApple, siGoogleplay, siHuawei } from "simple-icons";
import { useEffect, useState } from "react";
import { DeviceMobile, X } from "@phosphor-icons/react";
import { useI18n } from "../lib/i18n";
import { useSiteSettings } from "../lib/site";
import { BrandQr } from "./QrCode";

const STORES = [
  { key: "android", icon: siGoogleplay, small: "store.getItOn", name: "store.name.android" },
  { key: "ios", icon: siApple, small: "store.downloadOn", name: "store.name.ios" },
  { key: "huawei", icon: siHuawei, small: "store.exploreOn", name: "store.name.huawei" },
] as const;

/**
 * App download buttons. Links come from the admin dashboard; a store without a link is
 * hidden, and if no store is available yet a "coming soon" note is shown instead.
 */
/** Desktop only: scan with the phone camera; /app opens the right store for that phone. */
export function AppQr({ compact = false }: { compact?: boolean }) {
  const { t } = useI18n();
  const url = `${window.location.origin}/app`;
  return (
    <div className={`app-qr ${compact ? "compact" : ""}`}>
      <div className="app-qr-code"><BrandQr value={url} size={compact ? 136 : 176} label={t("store.qrLabel")} logo="/brand/tilawaspace-icon-512.png" /></div>
      <div className="app-qr-text">
        <strong>{t("store.qrTitle")}</strong>
        <span className="small muted">{t("store.qrText")}</span>
        <span className="app-qr-stores" aria-hidden>
          {STORES.map((st) => <StoreIcon key={st.key} s={st} size={15} />)}
        </span>
      </div>
    </div>
  );
}

type Store = (typeof STORES)[number];

const StoreIcon = ({ s, size = 18 }: { s: Store; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden><path d={s.icon.path} fill="currentColor" /></svg>
);

/** Shown when a store has no real link yet: the app is coming, the website already does it all. */
function ComingSoon({ store, onClose }: { store: Store; onClose: () => void }) {
  const { t } = useI18n();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const name = t(store.name);
  return (
    <div className="modal-backdrop soon-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="soon-card" role="dialog" aria-modal="true" aria-labelledby="soon-title">
        <button type="button" className="btn-icon soon-close" onClick={onClose} aria-label={t("common.close")}><X size={18} /></button>
        <span className={`soon-ico store-ico ${store.key}`}><StoreIcon s={store} size={30} /></span>
        <span className="soon-badge">{t("store.soonBadge")}</span>
        <h3 id="soon-title">{t("store.soonTitle", { store: name })}</h3>
        <p className="muted">{t("store.soonText", { store: name })}</p>
        <button type="button" className="btn btn-primary soon-cta" onClick={onClose} autoFocus>{t("store.soonCta")}</button>
      </div>
    </div>
  );
}

/**
 * App download buttons. Links come from the admin dashboard; a store without a real link
 * still shows its button, which opens a "coming soon" message instead of a fake link.
 */
export function AppBadges({ variant = "row", title = true }: { variant?: "row" | "card" | "compact" | "links"; title?: boolean }) {
  const { t } = useI18n();
  const { links, isLoading } = useSiteSettings();
  const [soon, setSoon] = useState<Store | null>(null);
  if (isLoading || !links) return null;
  const hasAny = STORES.some((s) => links.apps[s.key]);
  const dialog = soon && <ComingSoon store={soon} onClose={() => setSoon(null)} />;
  // Footer: plain store names (the full buttons already appear elsewhere on the page).
  if (variant === "links") {
    return (
      <div className="app-section">
        {title && <h4>{t("store.title")}</h4>}
        <p className="store-links">
          {STORES.map((s, i) => (
            <span key={s.key}>
              {i > 0 && <span className="sep" aria-hidden> · </span>}
              {links.apps[s.key]
                ? <a href={links.apps[s.key]} target="_blank" rel="noreferrer noopener">{t(s.name)}</a>
                : <button type="button" className="btn-link" onClick={() => setSoon(s)}>{t(s.name)}</button>}
            </span>
          ))}
        </p>
        {dialog}
      </div>
    );
  }
  const inner = (s: Store) => (
    <>
      <span className={`store-ico ${s.key}`}><StoreIcon s={s} /></span>
      <span className="store-text">
        <small>{t(s.small)}</small>
        <strong>{t(s.name)}</strong>
      </span>
    </>
  );
  const body = (
    <div className={`store-badges variant-${variant}`}>
      {STORES.map((s) => links.apps[s.key] ? (
        <a key={s.key} className="store-badge" href={links.apps[s.key]} target="_blank" rel="noreferrer noopener" aria-label={`${t(s.small)} ${t(s.name)}`}>{inner(s)}</a>
      ) : (
        <button key={s.key} type="button" className="store-badge" onClick={() => setSoon(s)} aria-label={`${t(s.name)}: ${t("store.soonBadge")}`}>{inner(s)}</button>
      ))}
    </div>
  );
  if (variant !== "card") return <div className="app-section">{title && <h4>{t("store.title")}</h4>}{body}{dialog}</div>;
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
      {hasAny && <AppQr compact />}
      {dialog}
    </div>
  );
}

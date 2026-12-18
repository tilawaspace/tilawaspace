import { useBackClose } from "../lib/useBackClose";
import { createPortal } from "react-dom";
import { siAndroid, siApple, siGoogleplay, siHuawei } from "simple-icons";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { DeviceMobile, Export, PlusSquare, X } from "@phosphor-icons/react";
import { useInstall } from "../lib/install";
import { isAndroidApp } from "../lib/nativeApp";
import { useI18n } from "../lib/i18n";
import { useSiteSettings } from "../lib/site";
import { BrandQr } from "./QrCode";

const STORES = [
  { key: "android", icon: siGoogleplay, small: "store.getItOn", name: "store.name.android" },
  { key: "ios", icon: siApple, small: "store.downloadOn", name: "store.name.ios" },
  { key: "huawei", icon: siHuawei, small: "store.exploreOn", name: "store.name.huawei" },
  { key: "apk", icon: siAndroid, small: "store.directDownload", name: "store.name.apk" },
] as const;

/** Desktop only: scan with the phone camera; /app opens the right store for that phone. */
export function AppQr({ compact = false }: { compact?: boolean }) {
  const { t } = useI18n();
  if (isAndroidApp) return null;
  const url = `${window.location.origin}/app`;
  return (
    <div className={`app-qr ${compact ? "compact" : ""}`}>
      <div className="app-qr-code"><BrandQr value={url} size={compact ? 136 : 176} label={t("store.qrLabel")} logo="/brand/tilawaspace-mark-512.png" /></div>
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
  useBackClose(true, onClose);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const name = t(store.name);
  // Rendered at the end of <body>: inside the "More" sheet (which is animated with a transform) a fixed
  // overlay would be positioned and clipped by the sheet, making the close button and backdrop hard to hit.
  return createPortal(
    <div className="modal-backdrop soon-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="soon-card" role="dialog" aria-modal="true" aria-labelledby="soon-title">
        <button type="button" className="btn-icon soon-close" onClick={onClose} aria-label={t("common.close")}><X size={18} /></button>
        <span className={`soon-ico store-ico ${store.key}`}><StoreIcon s={store} size={30} /></span>
        <span className="soon-badge">{t("store.soonBadge")}</span>
        <h3 id="soon-title">{t("store.soonTitle", { store: name })}</h3>
        <p className="muted">{t("store.soonText", { store: name })}</p>
        <button type="button" className="btn btn-primary soon-cta" onClick={onClose} autoFocus>{t("store.soonCta")}</button>
      </div>
    </div>,
    document.body,
  );
}

/** "Add to home screen" button: the browser's install dialog, or the steps on iPhone. */
export function InstallButton() {
  const { t } = useI18n();
  const { mode, install } = useInstall();
  const [steps, setSteps] = useState(false);
  useBackClose(steps, () => setSteps(false));
  if (!mode || isAndroidApp) return null;
  return (
    <>
      <button type="button" className="store-badge install-badge" onClick={() => (mode === "prompt" ? void install() : setSteps(true))}>
        <span className="store-ico pwa"><PlusSquare size={20} weight="bold" /></span>
        <span className="store-text"><small>{t("install.small")}</small><strong>{t("install.name")}</strong></span>
      </button>
      {steps && createPortal(
        <div className="modal-backdrop soon-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setSteps(false)}>
          <div className="soon-card" role="dialog" aria-modal="true" aria-labelledby="ios-title">
            <button type="button" className="btn-icon soon-close" onClick={() => setSteps(false)} aria-label={t("common.close")}><X size={18} /></button>
            <span className="soon-ico store-ico pwa"><PlusSquare size={30} weight="bold" /></span>
            <h3 id="ios-title">{t("install.iosTitle")}</h3>
            <ol className="apk-steps">
              <li>{t("install.ios1")} <Export size={18} style={{ verticalAlign: "-3px" }} /></li>
              <li>{t("install.ios2")}</li>
              <li>{t("install.ios3")}</li>
            </ol>
            <button type="button" className="btn btn-primary soon-cta" onClick={() => setSteps(false)}>{t("install.ok")}</button>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

/**
 * App download buttons. Links come from the admin dashboard; a store without a real link
 * still shows its button, which opens a "coming soon" message instead of a fake link.
 */
export function AppBadges({ variant = "row", title = true, exclude = [] }: { variant?: "row" | "card" | "compact" | "links"; title?: boolean; exclude?: string[] }) {
  const { t } = useI18n();
  const { links, isLoading } = useSiteSettings();
  const [soon, setSoon] = useState<Store | null>(null);
  // Already in the app: no "download the app" buttons.
  if (isLoading || !links || isAndroidApp) return null;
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
              {s.key === "apk"
                ? <Link to="/download-apk">{t(s.name)}</Link>
                : links.apps[s.key]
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
      {STORES.filter((s) => !exclude.includes(s.key)).map((s) => s.key === "apk" ? (
        <Link key={s.key} className="store-badge" to="/download-apk" aria-label={`${t(s.small)} ${t(s.name)}`}>{inner(s)}</Link>
      ) : links.apps[s.key] ? (
        <a key={s.key} className="store-badge" href={links.apps[s.key]} target="_blank" rel="noreferrer noopener" aria-label={`${t(s.small)} ${t(s.name)}`}>{inner(s)}</a>
      ) : (
        <button key={s.key} type="button" className="store-badge" onClick={() => setSoon(s)} aria-label={`${t(s.name)}: ${t("store.soonBadge")}`}>{inner(s)}</button>
      ))}
      {!exclude.includes("install") && <InstallButton />}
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

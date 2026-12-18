import { useBackClose } from "../lib/useBackClose";
import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { Question, Warning, Info } from "@phosphor-icons/react";
import { useI18n } from "../lib/i18n";

/**
 * Site-styled replacement for window.confirm / window.alert.
 *   if (await askConfirm({ message: t("x"), danger: true })) …
 *   await showNotice({ message: t("done") })
 * <ConfirmHost /> is mounted once at the app root.
 */
export type ConfirmOptions = {
  title?: ReactNode;
  message: ReactNode;
  confirmLabel?: ReactNode;
  cancelLabel?: ReactNode;
  /** Red confirm button (deletions, blocking, signing out of everything…). */
  danger?: boolean;
  /** Only an OK button (notice instead of a question). */
  notice?: boolean;
};

type Pending = ConfirmOptions & { resolve: (ok: boolean) => void };
let current: Pending | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function askConfirm(opts: ConfirmOptions | string): Promise<boolean> {
  const o = typeof opts === "string" ? { message: opts } : opts;
  current?.resolve(false);
  return new Promise((resolve) => { current = { ...o, resolve }; emit(); });
}

export const showNotice = (opts: Omit<ConfirmOptions, "notice"> | string) =>
  askConfirm({ ...(typeof opts === "string" ? { message: opts } : opts), notice: true }).then(() => undefined);

function close(ok: boolean) {
  const p = current;
  current = null;
  emit();
  p?.resolve(ok);
}

export function ConfirmHost() {
  const { t } = useI18n();
  const p = useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => current);
  const okRef = useRef<HTMLButtonElement>(null);
  useBackClose(!!p, () => close(false));
  useEffect(() => {
    if (!p) return;
    okRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [p]);
  if (!p) return null;
  const Icon = p.notice ? Info : p.danger ? Warning : Question;
  return (
    <div className="modal-backdrop confirm-backdrop" onMouseDown={(e) => e.target === e.currentTarget && close(false)}>
      <div className={`modal confirm ${p.danger ? "confirm-danger" : ""}`} role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-msg">
        <div className="confirm-icon" aria-hidden><Icon size={28} weight="duotone" /></div>
        <h3 id="confirm-title">{p.title ?? (p.notice ? t("common.notice") : t("common.areYouSure"))}</h3>
        <div id="confirm-msg" className="confirm-msg">{p.message}</div>
        <div className="confirm-actions">
          {!p.notice && <button className="btn btn-ghost" onClick={() => close(false)}>{p.cancelLabel ?? t("common.cancel")}</button>}
          <button ref={okRef} className={`btn ${p.danger ? "btn-danger" : "btn-primary"}`} onClick={() => close(true)}>
            {p.confirmLabel ?? (p.notice ? t("common.ok") : t("common.confirm"))}
          </button>
        </div>
      </div>
    </div>
  );
}

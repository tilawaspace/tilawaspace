import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { BellRinging, X } from "@phosphor-icons/react";
import { useI18n } from "../lib/i18n";
import { useAuth } from "../lib/auth";
import { dismissPrompt, enablePush, promptDismissed, pushState } from "../lib/push";
import { track } from "../lib/firebase";

/**
 * A gentle, dismissible invitation to turn on notifications. Browsers only allow the
 * permission dialog after a click, so we never ask on page load.
 */
export function PushPrompt() {
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    if (!user || promptDismissed()) return;
    let alive = true;
    pushState().then((s) => alive && setShow(s === "off" && Notification.permission === "default"));
    return () => { alive = false; };
  }, [user]);

  if (!show) return null;
  const close = () => { dismissPrompt(); setShow(false); track("push_prompt_dismissed"); };
  const enable = async () => {
    setBusy(true);
    try {
      const s = await enablePush(lang);
      if (s === "on") setShow(false);
      else if (s === "denied") setDenied(true);
    } catch {
      setDenied(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="push-prompt card" role="region" aria-label={t("push.promptTitle")}>
      <div className="push-prompt-ico"><BellRinging size={26} weight="duotone" /></div>
      <div className="grow">
        <strong>{t("push.promptTitle")}</strong>
        <p className="small muted">{denied ? t("push.denied") : t("push.promptText")}</p>
        {!denied && (
          <div className="row gap-sm push-actions">
            <button className="btn btn-primary btn-sm" onClick={enable} disabled={busy}>{t("push.enable")}</button>
            <button className="btn btn-ghost btn-sm" onClick={close}>{t("push.later")}</button>
          </div>
        )}
      </div>
      <button className="icon-btn" aria-label={t("common.close")} onClick={close}><X size={18} /></button>
    </div>
  );
}

/** While the site is open, pushes arrive here (not as system notifications): refresh counters and show a toast. */
export function usePushMessages(onMessage: (title: string, body: string, link: string) => void) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const handler = (ev: MessageEvent) => {
      if (ev.data?.type !== "tilawa:push") return;
      const p = ev.data.payload ?? {};
      qc.invalidateQueries({ queryKey: ["unread"] });
      qc.invalidateQueries({ queryKey: ["messages"] });
      qc.invalidateQueries({ queryKey: ["notifications"] });
      if (document.visibilityState === "visible") onMessage(String(p.title ?? ""), String(p.body ?? ""), String(p.link ?? "/"));
    };
    navigator.serviceWorker.addEventListener("message", handler);
    return () => navigator.serviceWorker.removeEventListener("message", handler);
  }, [qc, onMessage]);
}

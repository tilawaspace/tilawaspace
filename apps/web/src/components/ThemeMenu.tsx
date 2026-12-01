import { useEffect, useRef, useState } from "react";
import { Sun, Moon, Desktop, Check } from "@phosphor-icons/react";
import { useI18n } from "../lib/i18n";
import { useTheme, type ThemePref } from "../lib/theme";

const OPTIONS: Array<{ value: ThemePref; Icon: typeof Sun; label: "theme.light" | "theme.dark" | "theme.system" }> = [
  { value: "light", Icon: Sun, label: "theme.light" },
  { value: "dark", Icon: Moon, label: "theme.dark" },
  { value: "system", Icon: Desktop, label: "theme.system" },
];

/** Top-bar appearance switcher: Light (default) · Dark · Automatic. */
export function ThemeMenu() {
  const { t } = useI18n();
  const { pref, resolved, setPref } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  const Current = pref === "system" ? Desktop : resolved === "dark" ? Moon : Sun;
  return (
    <div className="menu-wrap" ref={ref}>
      <button className="btn-icon lang" onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open} aria-label={t("theme.title")} title={t("theme.title")}>
        <Current size={18} weight="bold" />
      </button>
      {open && (
        <div className="menu theme-menu" role="menu">
          <span className="menu-title">{t("theme.title")}</span>
          {OPTIONS.map(({ value, Icon, label }) => (
            <button key={value} role="menuitemradio" aria-checked={pref === value} onClick={() => { setPref(value); setOpen(false); }}>
              <Icon size={16} /> <span className="grow">{t(label)}</span> {pref === value && <Check size={14} weight="bold" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Inline segmented control (used in Settings). */
export function ThemeSegmented() {
  const { t } = useI18n();
  const { pref, setPref } = useTheme();
  return (
    <div className="segmented" role="radiogroup" aria-label={t("theme.title")}>
      {OPTIONS.map(({ value, Icon, label }) => (
        <button type="button" key={value} role="radio" aria-checked={pref === value} className={pref === value ? "active" : ""} onClick={() => setPref(value)}>
          <Icon size={16} /> {t(label)}
        </button>
      ))}
    </div>
  );
}

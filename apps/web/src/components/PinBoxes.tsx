import { useEffect, useRef, useState } from "react";
import { Eye, EyeSlash } from "@phosphor-icons/react";
import { useI18n } from "../lib/i18n";

/**
 * A PIN entry made of digit boxes. One real (transparent) input sits on top so the
 * phone's number pad, paste and password managers all work; focus is taken on open.
 */
export function PinBoxes({ value, onChange, length = 4, maxLength = length, autoFocus = true, label, autoComplete = "off" }: {
  value: string; onChange: (v: string) => void; length?: number; maxLength?: number; autoFocus?: boolean; label?: string; autoComplete?: string;
}) {
  // PINs are 4 digits; when checking, an older 5–6 digit PIN can still be typed (a box per extra digit).
  const boxes = Math.min(Math.max(value.length, length), maxLength);
  const { lang } = useI18n();
  const ref = useRef<HTMLInputElement>(null);
  const [show, setShow] = useState(false);
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!autoFocus) return;
    const id = setTimeout(() => ref.current?.focus(), 60); // after the dialog's open animation
    return () => clearTimeout(id);
  }, [autoFocus]);
  return (
    <div className="pin-wrap">
      <div className="pin-boxes" dir="ltr" onClick={() => ref.current?.focus()}>
        {Array.from({ length: boxes }, (_, i) => {
          const ch = value[i];
          const active = focused && (i === value.length || (value.length === boxes && i === boxes - 1));
          return (
            <span key={i} className={`pin-box${ch ? " filled" : ""}${active ? " active" : ""}`} aria-hidden>
              {ch ? (show ? ch : "●") : ""}
            </span>
          );
        })}
        <input
          ref={ref}
          className="pin-input"
          inputMode="numeric"
          pattern="[0-9]*"
          // A plain text field (the digits are masked in the boxes; this input is transparent): browsers then
          // don't offer saved account passwords here, nor to save the PIN as one.
          type="text"
          name="tilawa-pin"
          maxLength={maxLength}
          autoComplete={autoComplete === "new-password" ? "off" : autoComplete}
          autoCorrect="off"
          spellCheck={false}
          data-lpignore="true"
          data-1p-ignore="true"
          data-form-type="other"
          value={value}
          aria-label={label}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, maxLength))}
        />
      </div>
      <button type="button" className="btn-link small pin-eye" aria-pressed={show} onClick={() => { setShow((s) => !s); ref.current?.focus(); }}>
        {show ? <EyeSlash size={18} weight="bold" aria-hidden /> : <Eye size={18} weight="bold" aria-hidden />}
        {show ? (lang === "ar" ? "إخفاء الأرقام" : "Hide digits") : (lang === "ar" ? "إظهار الأرقام" : "Show digits")}
      </button>
    </div>
  );
}

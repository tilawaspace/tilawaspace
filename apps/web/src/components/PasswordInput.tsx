import { useState, type InputHTMLAttributes } from "react";
import { Eye, EyeSlash } from "@phosphor-icons/react";
import { useI18n } from "../lib/i18n";

/** Password field with a show / hide toggle. Takes the same props as <input>. */
export function PasswordInput(props: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const { lang } = useI18n();
  const [shown, setShown] = useState(false);
  const label = shown ? (lang === "ar" ? "إخفاء كلمة المرور" : "Hide password") : (lang === "ar" ? "إظهار كلمة المرور" : "Show password");
  return (
    <span className="pw-wrap">
      <input {...props} type={shown ? "text" : "password"} />
      <button type="button" className="pw-toggle" onClick={() => setShown((s) => !s)} aria-label={label} title={label} aria-pressed={shown}>
        {shown ? <EyeSlash size={20} /> : <Eye size={20} />}
      </button>
    </span>
  );
}

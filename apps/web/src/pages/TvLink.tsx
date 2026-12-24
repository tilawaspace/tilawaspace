import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { CheckCircle, Television, ArrowSquareOut } from "@phosphor-icons/react";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useI18n } from "../lib/i18n";
import { ErrorBox } from "../components/ui";

/**
 * tilawaspace.com/tv — sign in on a TV with this phone: the TV shows a code, the member (signed in here)
 * types it, and the TV signs in to the same account. No password typed with a remote.
 */
export function TvLinkPage() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [code, setCode] = useState(() => (params.get("code") ?? "").toUpperCase());
  useEffect(() => { document.title = ar ? "تسجيل الدخول على التلفاز · مجتمع تلاوة" : "Sign in on your TV · TilawaSpace"; }, [ar]);
  const link = useMutation({ mutationFn: () => api("/auth/tv/approve", { body: { code } }) });
  const clean = code.replace(/[^A-Za-z0-9]/g, "");
  const autoApproved = useRef(false);
  useEffect(() => {
    if (user && clean.length >= 6 && !autoApproved.current && !link.isSuccess && !link.isPending && !link.isError) {
      autoApproved.current = true;
      link.mutate();
    }
  }, [user, clean]);

  return (
    <div className="tv-link card">
      <Television size={56} weight="duotone" className="tv-link-ico" aria-hidden />
      <h1>{ar ? "تسجيل الدخول على التلفزيون" : "Sign in on your TV"}</h1>
      {link.isSuccess ? (
        <div className="tv-link-done" role="status">
          <CheckCircle size={44} weight="fill" aria-hidden />
          <p>{ar ? `تم! التلفزيون الآن مسجّل بحساب ${user?.displayName ?? ""}.` : `Done! The TV is now signed in as ${user?.displayName ?? ""}.`}</p>
        </div>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); if (clean.length >= 6) link.mutate(); }}>
          <p className="muted">
            {ar
              ? `اكتب الرمز الظاهر على شاشة التلفزيون ليُسجَّل الدخول بحسابك (${user?.displayName ?? ""}).`
              : `Type the code shown on the TV to sign it in to your account (${user?.displayName ?? ""}).`}
          </p>
          <input
            className="tv-link-code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 9))}
            placeholder="ABC-123"
            autoCapitalize="characters"
            autoComplete="one-time-code"
            spellCheck={false}
            dir="ltr"
            aria-label={ar ? "الرمز" : "Code"}
            autoFocus
          />
          {link.isError && <ErrorBox error={link.error} />}
          <button className="btn btn-primary" disabled={clean.length < 6 || link.isPending}>
            {ar ? "تسجيل الدخول على التلفزيون" : "Sign in the TV"}
          </button>
        </form>
      )}
      <div className="tv-try-link">
        <Link to="/tv-app" className="btn btn-ghost">
          <ArrowSquareOut size={18} /> {ar ? "جرّب نسخة التلفزيون" : "Try the TV version"}
        </Link>
      </div>
    </div>
  );
}

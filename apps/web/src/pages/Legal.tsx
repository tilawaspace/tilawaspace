import { Link, useSearchParams } from "react-router-dom";
import { useI18n } from "../lib/i18n";
import { LAST_UPDATED, PRIVACY, TERMS, type LegalDoc } from "./legal-content";

function LegalDocView({ doc, other }: { doc: LegalDoc; other: { to: string; label: string } }) {
  const { t, fmtDate } = useI18n();
  return (
    <article className="legal card">
      <h1>{doc.title}</h1>
      <p className="muted small">{doc.title === "隐私政策" ? "最后更新" : t("legal.updated")}: {doc.title === "隐私政策" ? LAST_UPDATED : fmtDate(LAST_UPDATED, { dateStyle: "long" })}</p>
      <p className="legal-intro">{doc.intro}</p>
      {doc.sections.map((s) => (
        <section key={s.h} className={s.h.includes("٢.") || s.h.startsWith("2.") ? "legal-highlight" : undefined}>
          <h2>{s.h}</h2>
          {s.p.map((p, i) => <p key={i}>{p}</p>)}
        </section>
      ))}
      <p className="muted small mt">
        <Link to={other.to}>{other.label}</Link> · <Link to="/contact">{t("footer.contact")}</Link>
      </p>
    </article>
  );
}

export function TermsPage() {
  const { lang, t } = useI18n();
  return <div className="narrow"><LegalDocView doc={TERMS[lang]} other={{ to: "/privacy", label: t("legal.privacy") }} /></div>;
}

/**
 * The privacy policy in Arabic, English or Simplified Chinese: the site language by default, Chinese for a
 * Chinese browser, or as asked (/privacy?lang=zh — the link given to AppGallery for the Chinese mainland).
 */
export function PrivacyPage() {
  const { lang, t } = useI18n();
  const [params, setParams] = useSearchParams();
  const asked = params.get("lang");
  const doc: "ar" | "en" | "zh" =
    asked === "zh" || asked === "ar" || asked === "en" ? asked
      : typeof navigator !== "undefined" && /^zh/i.test(navigator.language) ? "zh" : lang;
  const tabs: Array<["ar" | "en" | "zh", string]> = [["ar", "العربية"], ["en", "English"], ["zh", "简体中文"]];
  return (
    <div className="narrow">
      <div className="legal-langs" role="tablist" aria-label="Language">
        {tabs.map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={doc === k} className={`chip ${doc === k ? "active" : ""}`} onClick={() => setParams({ lang: k }, { replace: true })}>{label}</button>
        ))}
      </div>
      <div className="legal-doc" dir={doc === "ar" ? "rtl" : "ltr"} lang={doc}>
        <LegalDocView doc={PRIVACY[doc]} other={{ to: "/terms", label: t("legal.terms") }} />
      </div>
    </div>
  );
}

/** Public page explaining how to delete an account and its data (linked from Google Play's data-deletion field). */
export function DeleteAccountPage() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  return (
    <div className="narrow">
      <article className="legal card">
        <h1>{ar ? "حذف الحساب والبيانات — مجتمع تلاوة" : "Delete your account and data — TilawaSpace"}</h1>
        <p className="legal-intro">
          {ar
            ? "يمكنك حذف حسابك في «مجتمع تلاوة» وكل بياناته في أي وقت، من التطبيق أو من الموقع، دون الحاجة إلى التواصل معنا."
            : "You can delete your TilawaSpace account and all of its data at any time, from the app or the website, without contacting us."}
        </p>
        <section>
          <h2>{ar ? "من التطبيق" : "In the app"}</h2>
          <p>{ar ? "حسابي ← الإعدادات (⚙) ← الأمان ← «حذف الحساب نهائيًا»، ثم أكّد بكلمة المرور (أو اسم المستخدم لحسابات Google)." : "Profile → Settings (⚙) → Security → “Delete account permanently”, then confirm with your password (or your username for Google accounts)."}</p>
        </section>
        <section>
          <h2>{ar ? "من الموقع" : "On the website"}</h2>
          <p>
            {ar ? "سجّل الدخول ثم افتح " : "Sign in, open "}
            <Link to="/settings">{ar ? "الإعدادات" : "Settings"}</Link>
            {ar ? " واضغط «حذف الحساب» أسفل الصفحة." : " and choose “Delete account” at the bottom of the page."}
          </p>
        </section>
        <section>
          <h2>{ar ? "ما الذي يُحذف" : "What is deleted"}</h2>
          <p>{ar ? "يُحذف فورًا: ملفك الشخصي، ومنشوراتك وتسجيلاتك الصوتية والمرئية وصورك، وتعليقاتك وإعجاباتك، ورسائلك، ومتابعاتك، وملفات أطفالك، ورموز الإشعارات." : "Deleted immediately: your profile, posts, audio/video recordings and images, comments and likes, messages, follows, your children's profiles and push-notification tokens."}</p>
          <p>{ar ? "قد نحتفظ بسجلات محدودة (مثل البلاغات المتعلقة بإساءة الاستخدام) لمدة أقصاها ٩٠ يومًا عند الحاجة لحماية المستخدمين أو للالتزام بالقانون، ثم تُحذف." : "We may keep limited records (such as abuse reports) for up to 90 days where needed to protect users or comply with the law, then they are deleted."}</p>
        </section>
        <section>
          <h2>{ar ? "لا تستطيع الدخول إلى حسابك؟" : "Can't sign in?"}</h2>
          <p>
            {ar ? "أرسل طلب الحذف من صفحة " : "Send a deletion request from the "}
            <Link to="/contact?subject=SUPPORT">{ar ? "تواصل معنا" : "Contact us"}</Link>
            {ar ? " مع البريد الإلكتروني المسجّل، وسننفّذه خلال ٧ أيام." : " page with your registered email and we will complete it within 7 days."}
          </p>
        </section>
        <p className="muted small mt"><Link to="/privacy">{ar ? "سياسة الخصوصية" : "Privacy policy"}</Link></p>
      </article>
    </div>
  );
}

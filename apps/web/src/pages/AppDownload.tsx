import { SecureApkDownload } from "../components/SecureApkDownload";
import { useEffect, useState } from "react";
import { useI18n } from "../lib/i18n";
import { useSiteSettings } from "../lib/site";
import { AppBadges, AppQr } from "../components/AppBadges";
import { LogoMark } from "../components/Logo";
import { Spinner } from "../components/ui";
import { siAndroid } from "simple-icons";
import { DownloadSimple, Television, ArrowUpRight } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import { KidIcon } from "./kids/KidIcon";

/** Same rules as the server's /app redirect (apps/api/src/modules/settings.ts). */
export function storeFor(ua: string, apps: { android: string; ios: string; huawei: string; apk?: string }): string | null {
  const isHuawei = /HuaweiBrowser|HMSCore|HarmonyOS|OpenHarmony|\bHUAWEI\b|\bHONOR\b/i.test(ua);
  const isAndroid = /Android/i.test(ua) || isHuawei;
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  if (isHuawei && apps.huawei) return apps.huawei;
  if (isAndroid) return apps.android || apps.apk || null;
  if (isIOS) return apps.ios || null;
  return null;
}

/**
 * tilawaspace.com/app — one link to share everywhere. Phones go straight to their store
 * (the server usually redirects before this page loads); computers see every available store.
 */
export function AppDownloadPage() {
  const { t } = useI18n();
  const { links, isLoading } = useSiteSettings();
  const [redirecting, setRedirecting] = useState(false);
  useEffect(() => {
    if (!links) return;
    const url = storeFor(navigator.userAgent, links.apps);
    if (url) { setRedirecting(true); window.location.replace(url); }
  }, [links]);
  if (isLoading || redirecting) return <div className="narrow app-download"><Spinner /><p className="muted small">{t("store.redirecting")}</p></div>;
  return (
    <div className="narrow app-download">
      <div className="card stack app-download-card">
        <LogoMark size={72} />
        <h1>{t("store.title")}</h1>
        <p className="muted">{t("store.text")}</p>
        <AppBadges variant="row" title={false} />
        {(links?.apps.android || links?.apps.ios || links?.apps.huawei || links?.apps.apk) && <AppQr />}
      </div>
    </div>
  );
}

/**
 * tilawaspace.com/download-apk — direct Android download (for phones without Google Play,
 * or before the store listing is live), with simple install steps.
 */
export function ApkPage() {
  const { t, lang } = useI18n();
  const { links, apk, isLoading } = useSiteSettings();
  if (isLoading) return <div className="narrow app-download"><Spinner /></div>;
  const url = links?.apps.apk;
  const sizeMb = apk ? (apk.size / 1024 / 1024).toFixed(1) : null;
  const updated = apk?.builtAt ? new Date(apk.builtAt).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB", { day: "numeric", month: "long", year: "numeric" }) : null;
  return (
    <div className="narrow app-download">
      <div className="card stack app-download-card apk-card">
        <span className="store-ico apk soon-ico"><svg viewBox="0 0 24 24" width="32" height="32" aria-hidden><path d={siAndroid.path} fill="currentColor" /></svg></span>
        <h1>{t("apk.title")}</h1>
        <p className="muted">{t("apk.text")}</p>
        {url ? (
          <>
            {/* Our own build: protected download (countdown + reCAPTCHA + one-time link). A link set by hand stays direct. */}
            {url.endsWith("/download-apk")
              ? <SecureApkDownload sizeMb={sizeMb} />
              : <a className="btn btn-primary apk-btn" href={url} download rel="noopener"><DownloadSimple size={20} weight="bold" /> {t("apk.download")}{sizeMb ? ` · ${sizeMb} MB` : ""}</a>}
            {apk && (
              <dl className="apk-info">
                {apk.versionName && <div><dt>{t("apk.version")}</dt><dd dir="ltr">{apk.versionName}{apk.versionCode != null ? ` (${apk.versionCode})` : ""}</dd></div>}
                {sizeMb && <div><dt>{t("apk.size")}</dt><dd dir="ltr">{sizeMb} MB</dd></div>}
                {updated && <div><dt>{t("apk.updated")}</dt><dd>{updated}</dd></div>}
              </dl>
            )}
            <ol className="apk-steps">
              <li>{t("apk.step1")}</li>
              <li>{t("apk.step2")}</li>
              <li>{t("apk.step3")}</li>
            </ol>
            <p className="small muted">{t("apk.safety")}</p>
          </>
        ) : (
          <>
            <span className="soon-badge">{t("store.soonBadge")}</span>
            <p>{t("apk.soon")}</p>
          </>
        )}
      </div>
      <div className="card stack app-download-card">
        <h2>{t("apk.otherStores")}</h2>
        <p className="small muted">{t("apk.otherStoresText")}</p>
        <AppBadges variant="row" title={false} exclude={["apk"]} />
      </div>
      <TvCard />
    </div>
  );
}

/** The third card: TilawaSpace on the TV — what it does there, and on which TVs. */
function TvCard() {
  const { lang } = useI18n();
  const { links } = useSiteSettings();
  const ar = lang === "ar";
  const features: Array<[string, string, string]> = [
    ["mushaf", ar ? "المصحف المعلّم للأطفال" : "Teaching mushaf for kids", ar ? "الشيخ يقرأ والأطفال يردّدون خلفه" : "The sheikh reads, children repeat"],
    ["listen", ar ? "القرآن الكريم" : "The Holy Quran", ar ? "بأصوات كبار القرّاء" : "With renowned reciters"],
    ["stories", ar ? "قصص مصوّرة للأطفال" : "Illustrated kids' stories", ar ? "الأنبياء والسيرة وتعلّم الدين" : "Prophets, Seerah and learning"],
    ["seerah", ar ? "مواقيت الصلاة والأذان" : "Prayer times & adhan", ar ? "الصلاة القادمة على الشاشة" : "The next prayer on screen"],
    ["kid", ar ? "وضع الأطفال" : "Kids mode", ar ? "ألعاب ونجوم وملف لكل طفل" : "Games, stars, a profile per child"],
    ["star", ar ? "حساب واحد لكل الأجهزة" : "One account everywhere", ar ? "سجّل الدخول بـ QR من هاتفك" : "Sign in with a QR from your phone"],
  ];
  const tvs: Array<[string, string | null]> = [
    ["Android TV · Google TV", links?.apps.android || null],
    ["LG webOS", null],
    ["Samsung Tizen", null],
  ];
  return (
    <div className="card app-download-card tv-promo" dir={ar ? "rtl" : "ltr"}>
      <div className="tv-promo-art" aria-hidden>
        <div className="tv-promo-screen">
          <div className="tv-promo-top"><span className="tv-promo-logo" /><span>{ar ? "مجتمع تلاوة" : "TilawaSpace"}</span></div>
          <div className="tv-promo-tiles">
            {["mushaf", "stories", "kid", "listen"].map((n, i) => <span key={n} className={`tv-promo-tile t${i}`}><KidIcon name={n} size={34} /></span>)}
          </div>
        </div>
        <span className="tv-promo-stand" />
      </div>
      <span className="tv-promo-badge"><Television size={18} weight="fill" /> {ar ? "جديد على التلفاز" : "New on TV"}</span>
      <h2>{ar ? "مجتمع تلاوة على شاشة التلفاز" : "TilawaSpace on your TV"}</h2>
      <p className="muted">{ar ? "نزّل التطبيق على تلفازك، واجمع العائلة حول القرآن على الشاشة الكبيرة، وتحكّم بكل شيء بالريموت." : "Install the app on your TV, gather the family around the Quran on the big screen, and control everything with the remote."}</p>
      <ul className="tv-promo-features">
        {features.map(([ic, t, s]) => (
          <li key={ic}><KidIcon name={ic} size={44} /><span><strong>{t}</strong><small>{s}</small></span></li>
        ))}
      </ul>
      <div className="tv-promo-platforms">
        {tvs.map(([name, href]) => href
          ? <a key={name} className="tv-promo-chip on" href={href} target="_blank" rel="noopener">{name} <ArrowUpRight size={14} weight="bold" /></a>
          : <span key={name} className="tv-promo-chip">{name} <small>{ar ? "قريبًا في المتجر" : "Store soon"}</small></span>)}
      </div>
      <Link className="btn btn-primary tv-promo-btn" to="/tv-app"><Television size={20} weight="fill" /> {ar ? "جرّب نسخة التلفاز الآن" : "Try the TV version now"}</Link>
      <p className="small muted">{ar ? "أو افتح tilawaspace.com/tv-app من متصفّح التلفاز." : "Or open tilawaspace.com/tv-app in your TV's browser."}</p>
    </div>
  );
}

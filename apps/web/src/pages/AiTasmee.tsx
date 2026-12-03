import { Link } from "react-router-dom";
import { CheckCircle, Headphones, Microphone, Sparkle, Waveform } from "@phosphor-icons/react";
import { useI18n } from "../lib/i18n";

/** Coming soon: an automatic (AI) tasmee' that listens to a recitation and points out mistakes. */
export function AiTasmeePage() {
  const { t } = useI18n();
  const features = ["ai.f1", "ai.f2", "ai.f3", "ai.f4"] as const;
  return (
    <div className="narrow ai-page">
      <section className="ai-hero">
        <span className="ai-hero-ico"><Sparkle size={34} weight="fill" /></span>
        <span className="soon-badge">{t("store.soonBadge")}</span>
        <h1>{t("ai.title")}</h1>
        <p>{t("ai.text")}</p>
        <div className="ai-wave" aria-hidden><Microphone size={22} weight="fill" /><Waveform size={46} /><Waveform size={46} /><CheckCircle size={22} weight="fill" /></div>
      </section>
      <section className="card stack">
        <h2>{t("ai.whatTitle")}</h2>
        <ul className="ai-features">
          {features.map((k) => <li key={k}><CheckCircle size={20} weight="fill" /> {t(k)}</li>)}
        </ul>
        <p className="small muted">{t("ai.note")}</p>
        <Link to="/review" className="btn btn-primary"><Headphones size={18} /> {t("ai.now")}</Link>
      </section>
    </div>
  );
}

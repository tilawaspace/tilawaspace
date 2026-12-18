import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CalendarBlank, CheckCircle, Clock, Gift, Globe, Lock, MapPin, Trophy, UserCircle, Users, X } from "@phosphor-icons/react";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useI18n } from "../lib/i18n";
import { useSurahName } from "../lib/quran";
import type { Competition } from "../lib/types";
import { askConfirm } from "./ConfirmDialog";
import { ErrorBox, UserLink } from "./ui";

export type Phase = Competition["phase"];

/** The organizer's map link, or a maps search for the venue. */
export function mapLink(c: Pick<Competition, "mapUrl" | "location" | "city" | "country">) {
  return c.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([c.location, c.city, c.country].filter(Boolean).join(", "))}`;
}

const PHASE: Record<Phase, { ar: string; en: string; cls: string }> = {
  OPEN: { ar: "التسجيل مفتوح", en: "Registration open", cls: "ok" },
  FULL: { ar: "اكتمل العدد", en: "All places taken", cls: "warn" },
  CLOSED: { ar: "انتهى التسجيل", en: "Registration closed", cls: "muted" },
  STARTED: { ar: "بدأت المسابقة", en: "Started", cls: "info" },
  FINISHED: { ar: "أُعلنت النتائج", en: "Results published", cls: "gold" },
  CANCELLED: { ar: "أُلغيت", en: "Cancelled", cls: "danger" },
};

export function useCompetitionText() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const surahName = useSurahName();
  const fmt = (iso: string) =>
    new Date(iso).toLocaleString(ar ? "ar-EG" : "en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" });
  const scope = (c: Pick<Competition, "scope" | "juz" | "surahs">) => {
    if (c.scope === "WHOLE") return ar ? "القرآن الكريم كاملًا" : "The whole Quran";
    if (c.scope === "ANY") return ar ? "غير محدد — أي مقدار من القرآن يختاره المتسابق" : "Open — any amount of the Quran, chosen by each participant";
    if (c.scope === "JUZ") {
      const list = c.juz.join(ar ? "، " : ", ");
      return ar ? (c.juz.length === 1 ? `الجزء ${list}` : `الأجزاء: ${list}`) : (c.juz.length === 1 ? `Juz' ${list}` : `Juz' ${list}`);
    }
    const names = c.surahs.slice(0, 6).map((n) => surahName(n));
    const more = c.surahs.length > 6 ? (ar ? ` و${c.surahs.length - 6} أخرى` : ` and ${c.surahs.length - 6} more`) : "";
    return names.join(ar ? "، " : ", ") + more;
  };
  const mode = (m: Competition["mode"]) =>
    m === "ONLINE" ? (ar ? "أونلاين — من أي مكان" : "Online — from anywhere") : m === "IN_PERSON" ? (ar ? "حضوري" : "In person") : (ar ? "أونلاين وحضوري" : "Online and in person");
  const age = (c: Pick<Competition, "ageMin" | "ageMax">) =>
    c.ageMin == null && c.ageMax == null ? (ar ? "كل الأعمار" : "All ages")
      : c.ageMin != null && c.ageMax != null ? (ar ? `من ${c.ageMin} إلى ${c.ageMax} سنة` : `${c.ageMin}–${c.ageMax} years`)
      : c.ageMin != null ? (ar ? `${c.ageMin} سنة فأكثر` : `${c.ageMin}+ years`) : (ar ? `حتى ${c.ageMax} سنة` : `Up to ${c.ageMax} years`);
  const infoLabel = (f: Competition["requiredInfo"][number]) => ({
    FULL_NAME: ar ? "الاسم الكامل" : "Full name", AGE: ar ? "السن" : "Age", COUNTRY: ar ? "الدولة/المنطقة" : "Country/Region", CITY: ar ? "المدينة / العنوان" : "City / address", PHONE: ar ? "رقم الهاتف" : "Phone",
  })[f];
  return { ar, fmt, scope, mode, age, infoLabel, phase: (p: Phase) => PHASE[p][ar ? "ar" : "en"], phaseCls: (p: Phase) => PHASE[p].cls };
}

/** The competition inside a post (feed and post page) — details, places and the join button. */
export function CompetitionCard({ competition, organizerId, full = false }: { competition: Competition; organizerId: string; full?: boolean }) {
  const { user } = useAuth();
  const nav = useNavigate();
  const tx = useCompetitionText();
  const { ar } = tx;
  const [c, setC] = useState(competition);
  useEffect(() => setC(competition), [competition]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const isOrganizer = user?.id === organizerId;
  const placesLeft = c.maxParticipants != null ? Math.max(0, c.maxParticipants - c.approvedCount) : null;

  const call = async (fn: () => Promise<{ competition: Competition }>) => {
    setBusy(true); setError(null);
    try { setC((await fn()).competition); } catch (e) { setError(e); } finally { setBusy(false); }
  };
  // When the organizer asks for details (name, age, city…), a short form opens first.
  const [asking, setAsking] = useState(false);
  const [info, setInfo] = useState<Record<string, string>>({});
  const join = () => {
    if (!user) return nav("/login");
    if (c.requiredInfo?.length) { setInfo((s) => ({ FULL_NAME: s.FULL_NAME ?? user.displayName, ...s })); setAsking(true); return; }
    void call(() => api(`/competitions/${c.id}/join`, { method: "POST", body: {} }));
  };
  const sendJoin = async () => {
    await call(() => api(`/competitions/${c.id}/join`, { method: "POST", body: { info } }));
    setAsking(false);
  };
  const leave = async () => {
    const withdrawing = c.myStatus === "APPROVED";
    if (!(await askConfirm({
      message: withdrawing ? (ar ? "هل تريد الانسحاب من المسابقة؟" : "Withdraw from the competition?") : (ar ? "هل تريد إلغاء طلب الانضمام؟" : "Cancel your join request?"),
      danger: true,
    }))) return;
    void call(() => api(`/competitions/${c.id}/join`, { method: "DELETE" }));
  };

  const action = (() => {
    if (isOrganizer) return <Link className="btn btn-primary btn-sm" to={`/competitions/${c.id}`}>{ar ? "إدارة المسابقة" : "Manage"}</Link>;
    if (c.myStatus === "APPROVED") return (
      <div className="row gap-sm wrap">
        <span className="comp-state ok"><CheckCircle size={16} weight="fill" /> {ar ? "أنت مشترك" : "You're in"}</span>
        {(c.phase === "OPEN" || c.phase === "FULL" || c.phase === "CLOSED") && <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => void leave()}>{ar ? "انسحاب" : "Withdraw"}</button>}
      </div>
    );
    if (c.myStatus === "PENDING") return (
      <div className="row gap-sm wrap">
        <span className="comp-state warn"><Clock size={16} /> {ar ? "طلبك بانتظار موافقة المنظِّم" : "Waiting for the organizer"}</span>
        <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => void leave()}>{ar ? "إلغاء الطلب" : "Cancel request"}</button>
      </div>
    );
    if (c.myStatus === "REJECTED" || c.myStatus === "REMOVED") return <span className="comp-state muted">{ar ? "لم يُقبل اشتراكك في هذه المسابقة" : "Your participation was not accepted"}</span>;
    if (c.phase !== "OPEN") return null;
    if (c.followersOnly && user && !c.followsCreator) return <span className="comp-state muted"><Lock size={16} /> {ar ? "للمتابعين فقط — تابع المنظِّم لتنضم" : "Followers only — follow the organizer to join"}</span>;
    return (
      <button className="btn btn-primary btn-sm" disabled={busy} onClick={join}>
        {c.joinPolicy === "OPEN" ? (ar ? "انضم الآن" : "Join now") : (ar ? "طلب انضمام" : "Ask to join")}
      </button>
    );
  })();

  return (
    <section className={`comp ${full ? "comp-full" : ""}`}>
      <div className="comp-head">
        <span className="comp-ico"><Trophy size={22} weight="fill" /></span>
        <div className="grow">
          <h3 className="comp-title" dir="auto">{c.title}</h3>
          <span className={`comp-phase ${tx.phaseCls(c.phase)}`}>{tx.phase(c.phase)}</span>
        </div>
      </div>
      {c.description && (full ? <p className="pre" dir="auto">{c.description}</p> : <p className="comp-desc" dir="auto">{c.description}</p>)}
      <ul className="comp-facts">
        <li><span>📖</span><div><small>{ar ? "المقرّر" : "Scope"}</small>{tx.scope(c)}</div></li>
        <li><UserCircle size={18} /><div><small>{ar ? "السن" : "Age"}</small>{tx.age(c)}</div></li>
        <li><CalendarBlank size={18} /><div><small>{ar ? "موعد المسابقة" : "Date"}</small>{tx.fmt(c.startsAt)}</div></li>
        <li><Clock size={18} /><div><small>{ar ? "آخر موعد للانضمام" : "Join by"}</small>{tx.fmt(c.joinDeadline)}</div></li>
        <li>{c.mode === "ONLINE" ? <Globe size={18} /> : <MapPin size={18} />}<div><small>{ar ? "طريقة المشاركة" : "How"}</small>{tx.mode(c.mode)}</div></li>
        {c.mode !== "ONLINE" && c.location && (
          <li><MapPin size={18} /><div><small>{ar ? "مكان المسابقة" : "Place"}</small>
            <span dir="auto">{c.location}</span>
            {(c.city || c.country) && <span className="comp-sub" dir="auto">{[c.city, c.country].filter(Boolean).join(ar ? "، " : ", ")}</span>}
            <a className="comp-link" href={mapLink(c)} target="_blank" rel="noopener noreferrer">{ar ? "افتح على الخريطة" : "Open in maps"}</a>
          </div></li>
        )}
        {c.mode !== "IN_PERSON" && (
          <li><Globe size={18} /><div><small>{ar ? "رابط المشاركة أونلاين" : "Online link"}</small>
            {c.onlineLink
              ? <a className="comp-link" href={c.onlineLink} target="_blank" rel="noopener noreferrer" dir="ltr">{c.onlineLink.replace(/^https?:\/\//, "")}</a>
              : <span className="muted">{c.hasOnlineLink
                ? (ar ? "يظهر في صفحة المسابقة للمشاركين المقبولين" : "Shown on the competition page to accepted participants")
                : (ar ? "سيضيفه المنظِّم قبل الموعد" : "The organizer will add it before the date")}</span>}
          </div></li>
        )}
        <li><Users size={18} /><div><small>{ar ? "المشاركون" : "Participants"}</small>
          {c.maxParticipants != null ? `${c.approvedCount} / ${c.maxParticipants}` : c.approvedCount}
          {placesLeft != null && c.phase === "OPEN" ? (ar ? ` · متبقٍّ ${placesLeft}` : ` · ${placesLeft} left`) : ""}
          {c.joinPolicy === "APPROVAL" ? (ar ? " · بموافقة المنظِّم" : " · organizer approves") : ""}
          {c.followersOnly ? (ar ? " · للمتابعين فقط" : " · followers only") : ""}
        </div></li>
        {c.prizes && <li><Gift size={18} /><div><small>{ar ? "الجوائز" : "Prizes"}</small><span className="pre" dir="auto">{c.prizes}</span></div></li>}
      </ul>
      {c.winners.length > 0 && (
        <div className="comp-results">
          <h4><Trophy size={18} weight="fill" /> {ar ? "النتائج" : "Results"}</h4>
          <ol>
            {c.winners.map((w) => (
              <li key={w.user.id}>
                <span className={`comp-rank r${Math.min(w.rank, 4)}`}>{w.rank}</span>
                <UserLink user={w.user} avatar={32} sub={w.note ? <span className="small muted">{w.note}</span> : undefined} />
              </li>
            ))}
          </ol>
        </div>
      )}
      <div className="comp-foot">
        {action}
        {!full && <Link className="btn btn-ghost btn-sm" to={`/competitions/${c.id}`}>{ar ? "التفاصيل" : "Details"}</Link>}
      </div>
      {error ? <ErrorBox error={error} /> : null}
      {asking && (
        <div className="comp-ask card-inset stack-sm">
          <div className="row between"><strong>{ar ? "بيانات يطلبها المنظِّم للانضمام" : "Details the organizer asks for"}</strong>
            <button type="button" className="btn-icon" aria-label={ar ? "إغلاق" : "Close"} onClick={() => setAsking(false)}><X size={16} /></button></div>
          <form className="stack-sm" onSubmit={(e) => { e.preventDefault(); void sendJoin(); }}>
            {c.requiredInfo.map((f) => (
              <label key={f} className="field"><span className="field-label">{tx.infoLabel(f)}</span>
                <input required dir="auto" value={info[f] ?? ""} onChange={(e) => setInfo({ ...info, [f]: e.target.value })}
                  type={f === "AGE" ? "number" : f === "PHONE" ? "tel" : "text"} min={f === "AGE" ? (c.ageMin ?? 3) : undefined} max={f === "AGE" ? (c.ageMax ?? 120) : undefined}
                  maxLength={f === "PHONE" ? 30 : 120} />
              </label>
            ))}
            <p className="small muted">{ar ? "تظهر هذه البيانات للمنظِّم فقط." : "Only the organizer sees these details."}</p>
            <button className="btn btn-primary" disabled={busy}>{c.joinPolicy === "OPEN" ? (ar ? "انضم الآن" : "Join now") : (ar ? "إرسال طلب الانضمام" : "Send request")}</button>
          </form>
        </div>
      )}
    </section>
  );
}

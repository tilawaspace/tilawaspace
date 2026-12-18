import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Trophy, X } from "@phosphor-icons/react";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useSurahs } from "../lib/quran";
import type { Competition, UserSummary } from "../lib/types";
import { CompetitionCard, useCompetitionText } from "../components/Competition";
import { askConfirm } from "../components/ConfirmDialog";
import { ErrorBox, Spinner, Tabs, UserLink } from "../components/ui";

interface Participant { user: UserSummary; status: "PENDING" | "APPROVED" | "REJECTED" | "REMOVED"; message: string | null; info: Record<string, string | number> | null; createdAt: string }

/** The details a participant gave (visible to the organizer). */
function InfoLine({ p }: { p: Participant }) {
  const { infoLabel } = useCompetitionText();
  if (!p.info || !Object.keys(p.info).length) return null;
  return <div className="comp-info small">{Object.entries(p.info).map(([k, v]) => <span key={k}><b>{infoLabel(k as Competition["requiredInfo"][number])}:</b> {String(v)}</span>)}</div>;
}

/** /competitions/:id — the competition, and for its organizer: requests, participants, results, edit, cancel. */
export function CompetitionPage() {
  const { id = "" } = useParams();
  const { user } = useAuth();
  const { ar } = useCompetitionText();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["competition", id], queryFn: () => api<{ competition: Competition }>(`/competitions/${id}`).then((r) => r.competition) });
  const c = q.data;
  const isOrganizer = !!c && user?.id === c.creatorId;
  if (q.isLoading) return <div className="narrow"><Spinner /></div>;
  if (q.isError || !c) return <div className="narrow"><ErrorBox error={q.error ?? new Error("not found")} /></div>;
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["competition", id] }); void qc.invalidateQueries({ queryKey: ["posts"] }); };
  return (
    <div className="narrow stack">
      <div className="row between wrap gap-sm">
        <h1 className="row gap-sm"><Trophy size={26} weight="fill" className="gold-text" /> {ar ? "مسابقة قرآنية" : "Quran competition"}</h1>
        <Link className="btn btn-ghost btn-sm" to={`/p/${c.postId}`}>{ar ? "المنشور والتعليقات" : "Post & comments"}</Link>
      </div>
      <div className="card"><CompetitionCard competition={c} organizerId={c.creatorId} full /></div>
      {isOrganizer && <Manage c={c} onChange={refresh} />}
    </div>
  );
}

function Manage({ c, onChange }: { c: Competition; onChange: () => void }) {
  const { ar } = useCompetitionText();
  const nav = useNavigate();
  const [tab, setTab] = useState<"requests" | "participants" | "results">(c.phase === "STARTED" || c.phase === "FINISHED" ? "results" : "requests");
  const list = useQuery({ queryKey: ["competition", c.id, "participants"], queryFn: () => api<{ participants: Participant[] }>(`/competitions/${c.id}/participants`).then((r) => r.participants) });
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const pending = (list.data ?? []).filter((p) => p.status === "PENDING");
  const approved = (list.data ?? []).filter((p) => p.status === "APPROVED");
  const decide = async (userId: string, action: "approve" | "reject" | "remove") => {
    if (action === "remove" && !(await askConfirm({ message: ar ? "إزالة هذا المشارك من المسابقة؟" : "Remove this participant?", danger: true }))) return;
    setBusy(userId); setError(null);
    try { await api(`/competitions/${c.id}/participants/${userId}`, { method: "POST", body: { action } }); await list.refetch(); onChange(); }
    catch (e) { setError(e); } finally { setBusy(null); }
  };
  const cancel = async () => {
    if (!(await askConfirm({ title: ar ? "إلغاء المسابقة" : "Cancel competition", message: ar ? "سيُبلَّغ كل المشاركين وأصحاب الطلبات بالإلغاء. لا يمكن التراجع." : "Everyone taking part or waiting will be told. This can't be undone.", danger: true }))) return;
    try { await api(`/competitions/${c.id}/cancel`, { method: "POST", body: {} }); onChange(); } catch (e) { setError(e); }
  };
  const open = c.status === "OPEN";
  return (
    <section className="card stack">
      <div className="row between wrap gap-sm">
        <h2>{ar ? "إدارة المسابقة" : "Manage"}</h2>
        {open && (
          <div className="row gap-sm">
            {c.phase !== "STARTED" && <button className="btn btn-ghost btn-sm" onClick={() => nav(`/competitions/${c.id}/edit`)}>{ar ? "تعديل" : "Edit"}</button>}
            <button className="btn btn-ghost btn-sm danger-text" onClick={() => void cancel()}>{ar ? "إلغاء المسابقة" : "Cancel"}</button>
          </div>
        )}
      </div>
      <Tabs value={tab} onChange={setTab} items={[
        { value: "requests", label: `${ar ? "طلبات الانضمام" : "Requests"}${pending.length ? ` (${pending.length})` : ""}` },
        { value: "participants", label: `${ar ? "المشاركون" : "Participants"} (${approved.length})` },
        { value: "results", label: ar ? "النتائج" : "Results" },
      ]} />
      <ErrorBox error={error} />
      {list.isLoading && <Spinner />}
      {tab === "requests" && (
        pending.length === 0 ? <p className="muted">{c.joinPolicy === "OPEN" ? (ar ? "الانضمام مباشر بدون موافقة، لذلك لا توجد طلبات." : "Joining is instant, so there are no requests.") : (ar ? "لا توجد طلبات جديدة." : "No new requests.")}</p> : (
          <ul className="comp-people">
            {pending.map((p) => (
              <li key={p.user.id}>
                <div className="grow"><UserLink user={p.user} avatar={40} sub={p.message ? <span className="small muted" dir="auto">{p.message}</span> : undefined} /><InfoLine p={p} /></div>
                {open && <div className="row gap-sm">
                  <button className="btn btn-primary btn-sm" disabled={busy === p.user.id} onClick={() => void decide(p.user.id, "approve")}><Check size={16} /> {ar ? "قبول" : "Accept"}</button>
                  <button className="btn btn-ghost btn-sm" disabled={busy === p.user.id} onClick={() => void decide(p.user.id, "reject")}><X size={16} /> {ar ? "اعتذار" : "Decline"}</button>
                </div>}
              </li>
            ))}
          </ul>
        )
      )}
      {tab === "participants" && (
        approved.length === 0 ? <p className="muted">{ar ? "لا يوجد مشاركون بعد." : "No participants yet."}</p> : (
          <ul className="comp-people">
            {approved.map((p) => (
              <li key={p.user.id}>
                <div className="grow"><UserLink user={p.user} avatar={40} /><InfoLine p={p} /></div>
                {open && c.phase !== "STARTED" && <button className="btn btn-ghost btn-sm" disabled={busy === p.user.id} onClick={() => void decide(p.user.id, "remove")}>{ar ? "إزالة" : "Remove"}</button>}
              </li>
            ))}
          </ul>
        )
      )}
      {tab === "results" && <ResultsEditor c={c} approved={approved} onSaved={onChange} />}
    </section>
  );
}

/** Pick any number of winners from the participants, with their rank and an optional note. */
function ResultsEditor({ c, approved, onSaved }: { c: Competition; approved: Participant[]; onSaved: () => void }) {
  const { ar } = useCompetitionText();
  const [rows, setRows] = useState<Array<{ userId: string; rank: number; note: string }>>(
    c.winners.length ? c.winners.map((w) => ({ userId: w.user.id, rank: w.rank, note: w.note ?? "" })) : [],
  );
  const [error, setError] = useState<unknown>(null);
  const [saving, setSaving] = useState(false);
  if (c.status === "CANCELLED") return <p className="muted">{ar ? "المسابقة ملغاة." : "The competition was cancelled."}</p>;
  if (new Date(c.startsAt) > new Date()) return <p className="muted">{ar ? "يمكنك إعلان النتائج بعد بدء موعد المسابقة." : "You can publish results once the competition has started."}</p>;
  if (!approved.length) return <p className="muted">{ar ? "لا يوجد مشاركون لاختيار الفائزين منهم." : "No participants to choose winners from."}</p>;
  const used = new Set(rows.map((r) => r.userId));
  const add = () => {
    const next = approved.find((p) => !used.has(p.user.id));
    if (next) setRows([...rows, { userId: next.user.id, rank: rows.length + 1, note: "" }]);
  };
  const save = async () => {
    setSaving(true); setError(null);
    try {
      await api(`/competitions/${c.id}/results`, { method: "PUT", body: { winners: rows.map((r) => ({ userId: r.userId, rank: r.rank, note: r.note.trim() || null })) } });
      onSaved();
    } catch (e) { setError(e); } finally { setSaving(false); }
  };
  return (
    <div className="stack">
      <p className="small muted">{ar ? "اختر الفائزين من المشاركين ورتّبهم (أي عدد). عند النشر يُبلَّغ الفائزون وباقي المشاركين، وتظهر النتائج للجميع." : "Pick winners from the participants and rank them (any number). Publishing tells the winners and the other participants, and shows the results to everyone."}</p>
      {rows.map((r, i) => (
        <div key={i} className="row gap-sm wrap comp-winner-row">
          <input className="comp-rank-input" type="number" min={1} value={r.rank} aria-label={ar ? "المركز" : "Rank"} onChange={(e) => setRows(rows.map((x, k) => (k === i ? { ...x, rank: Math.max(1, Number(e.target.value) || 1) } : x)))} />
          <select value={r.userId} onChange={(e) => setRows(rows.map((x, k) => (k === i ? { ...x, userId: e.target.value } : x)))}>
            {approved.filter((p) => p.user.id === r.userId || !used.has(p.user.id)).map((p) => <option key={p.user.id} value={p.user.id}>{p.user.displayName} (@{p.user.username})</option>)}
          </select>
          <input className="grow" placeholder={ar ? "ملاحظة (اختياري) — مثل: ممتاز" : "Note (optional)"} value={r.note} maxLength={200} onChange={(e) => setRows(rows.map((x, k) => (k === i ? { ...x, note: e.target.value } : x)))} />
          <button className="btn-icon" aria-label={ar ? "حذف" : "Remove"} onClick={() => setRows(rows.filter((_, k) => k !== i))}><X size={16} /></button>
        </div>
      ))}
      <div className="row gap-sm wrap">
        {used.size < approved.length && <button className="btn btn-ghost btn-sm" onClick={add}>+ {ar ? "إضافة فائز" : "Add a winner"}</button>}
        <button className="btn btn-primary" disabled={!rows.length || saving} onClick={() => void save()}>{c.status === "FINISHED" ? (ar ? "تحديث النتائج" : "Update results") : (ar ? "نشر النتائج" : "Publish results")}</button>
      </div>
      <ErrorBox error={error} />
    </div>
  );
}

// ───────────────────────────── Create / edit ─────────────────────────────

const toLocal = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

/** /competitions/new and /competitions/:id/edit */
export function CompetitionFormPage() {
  const { id } = useParams();
  const editing = !!id;
  const { ar } = useCompetitionText();
  const nav = useNavigate();
  const qc = useQueryClient();
  const surahs = useSurahs();
  const existing = useQuery({ queryKey: ["competition", id], enabled: editing, queryFn: () => api<{ competition: Competition }>(`/competitions/${id}`).then((r) => r.competition) });
  const week = Date.now() + 7 * 86_400_000;
  const [f, setF] = useState({
    title: "", description: "", scope: "WHOLE" as Competition["scope"], juz: [] as number[], surahs: [] as number[],
    mode: "ONLINE" as Competition["mode"], location: "", country: "", city: "", mapUrl: "", onlineLink: "", startsAt: toLocal(new Date(week + 3 * 86_400_000)), joinDeadline: toLocal(new Date(week)),
    limit: "", joinPolicy: "APPROVAL" as Competition["joinPolicy"], followersOnly: false, prizes: "", reminder: "3",
    anyAge: true, ageMin: "", ageMax: "", requiredInfo: [] as Competition["requiredInfo"],
  });
  useEffect(() => {
    const c = existing.data;
    if (!c) return;
    setF({
      title: c.title, description: c.description, scope: c.scope, juz: c.juz, surahs: c.surahs, mode: c.mode, location: c.location ?? "",
      country: c.country ?? "", city: c.city ?? "", mapUrl: c.mapUrl ?? "", onlineLink: c.onlineLink ?? "",
      startsAt: toLocal(new Date(c.startsAt)), joinDeadline: toLocal(new Date(c.joinDeadline)), limit: c.maxParticipants?.toString() ?? "",
      joinPolicy: c.joinPolicy, followersOnly: c.followersOnly, prizes: c.prizes ?? "", reminder: c.reminderDays?.toString() ?? "",
      anyAge: c.ageMin == null && c.ageMax == null, ageMin: c.ageMin?.toString() ?? "", ageMax: c.ageMax?.toString() ?? "", requiredInfo: c.requiredInfo ?? [],
    });
  }, [existing.data]);
  const [surahQuery, setSurahQuery] = useState("");
  const [error, setError] = useState<unknown>(null);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }));
  const toggle = (k: "juz" | "surahs", n: number) => set(k, f[k].includes(n) ? f[k].filter((x) => x !== n) : [...f[k], n].sort((a, b) => a - b));
  const shownSurahs = useMemo(() => (surahs.data ?? []).filter((s) => !surahQuery.trim() || s.nameAr.includes(surahQuery.trim()) || s.nameTranslit.toLowerCase().includes(surahQuery.trim().toLowerCase()) || String(s.number) === surahQuery.trim()), [surahs.data, surahQuery]);

  const submit = async () => {
    setSaving(true); setError(null);
    const body = {
      title: f.title, description: f.description, scope: f.scope, juz: f.juz, surahs: f.surahs, mode: f.mode,
      location: f.mode === "ONLINE" ? null : f.location, country: f.mode === "ONLINE" ? null : f.country || null,
      city: f.mode === "ONLINE" ? null : f.city, mapUrl: f.mode === "ONLINE" ? null : f.mapUrl.trim() || null,
      onlineLink: f.mode === "IN_PERSON" ? null : f.onlineLink.trim() || null, startsAt: new Date(f.startsAt).toISOString(), joinDeadline: new Date(f.joinDeadline).toISOString(),
      maxParticipants: f.limit ? Number(f.limit) : null, joinPolicy: f.joinPolicy, followersOnly: f.followersOnly, prizes: f.prizes || null,
      reminderDays: f.reminder ? Number(f.reminder) : null,
      ageMin: !f.anyAge && f.ageMin ? Number(f.ageMin) : null, ageMax: !f.anyAge && f.ageMax ? Number(f.ageMax) : null,
      requiredInfo: f.requiredInfo,
    };
    try {
      const r = await api<{ competition: Competition }>(editing ? `/competitions/${id}` : "/competitions", { method: editing ? "PATCH" : "POST", body });
      void qc.invalidateQueries({ queryKey: ["posts"] });
      void qc.invalidateQueries({ queryKey: ["competition", r.competition.id] });
      nav(`/competitions/${r.competition.id}`, { replace: true });
    } catch (e) { setError(e); } finally { setSaving(false); }
  };

  if (editing && existing.isLoading) return <div className="narrow"><Spinner /></div>;
  return (
    <div className="narrow stack">
      <h1 className="row gap-sm"><Trophy size={26} weight="fill" className="gold-text" /> {editing ? (ar ? "تعديل المسابقة" : "Edit competition") : (ar ? "مسابقة قرآنية جديدة" : "New Quran competition")}</h1>
      <form className="card stack comp-form" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <label className="field"><span className="field-label">{ar ? "عنوان المسابقة" : "Title"}</span>
          <input required minLength={3} maxLength={120} value={f.title} onChange={(e) => set("title", e.target.value)} placeholder={ar ? "مثال: مسابقة حفظ جزء عمّ" : "e.g. Juz' Amma memorization"} dir="auto" /></label>
        <label className="field"><span className="field-label">{ar ? "الوصف والشروط (اختياري)" : "Description and rules (optional)"}</span>
          <textarea rows={4} maxLength={3000} value={f.description} onChange={(e) => set("description", e.target.value)} dir="auto" /></label>

        <fieldset className="stack-sm"><legend className="field-label">{ar ? "المقرّر" : "Scope"}</legend>
          <div className="row wrap gap-sm">
            {(["WHOLE", "JUZ", "SURAHS", "ANY"] as const).map((s) => (
              <button type="button" key={s} className={`pill ${f.scope === s ? "active" : ""}`} onClick={() => set("scope", s)}>
                {s === "WHOLE" ? (ar ? "القرآن كاملًا" : "Whole Quran") : s === "JUZ" ? (ar ? "أجزاء محددة" : "Chosen juz'") : s === "SURAHS" ? (ar ? "سور محددة" : "Chosen surahs") : (ar ? "غير محدد — أي مقدار" : "Open — any amount")}
              </button>
            ))}
          </div>
          {f.scope === "JUZ" && (
            <div className="comp-grid">{Array.from({ length: 30 }, (_, i) => i + 1).map((n) => (
              <button type="button" key={n} className={`pill ${f.juz.includes(n) ? "active" : ""}`} onClick={() => toggle("juz", n)}>{n}</button>
            ))}</div>
          )}
          {f.scope === "SURAHS" && (
            <div className="stack-sm">
              <input placeholder={ar ? "ابحث عن سورة…" : "Search a surah…"} value={surahQuery} onChange={(e) => setSurahQuery(e.target.value)} />
              {f.surahs.length > 0 && <p className="small muted">{ar ? `تم اختيار ${f.surahs.length} سورة` : `${f.surahs.length} selected`}</p>}
              <div className="comp-surahs">{shownSurahs.map((s) => (
                <button type="button" key={s.number} className={`pill ${f.surahs.includes(s.number) ? "active" : ""}`} onClick={() => toggle("surahs", s.number)}>
                  {s.number}. {ar ? s.nameAr : s.nameTranslit}
                </button>
              ))}</div>
            </div>
          )}
        </fieldset>

        <div className="grid-2">
          <label className="field"><span className="field-label">{ar ? "موعد المسابقة" : "Competition date"}</span>
            <input type="datetime-local" required value={f.startsAt} onChange={(e) => set("startsAt", e.target.value)} /></label>
          <label className="field"><span className="field-label">{ar ? "آخر موعد للانضمام" : "Join deadline"}</span>
            <input type="datetime-local" required value={f.joinDeadline} max={f.startsAt} onChange={(e) => set("joinDeadline", e.target.value)} /></label>
        </div>

        <fieldset className="stack-sm"><legend className="field-label">{ar ? "طريقة المشاركة" : "How people take part"}</legend>
          <div className="row wrap gap-sm">
            {(["ONLINE", "IN_PERSON", "BOTH"] as const).map((m) => (
              <button type="button" key={m} className={`pill ${f.mode === m ? "active" : ""}`} onClick={() => set("mode", m)}>
                {m === "ONLINE" ? (ar ? "أونلاين من أي مكان" : "Online, anywhere") : m === "IN_PERSON" ? (ar ? "حضوري" : "In person") : (ar ? "الاثنان" : "Both")}
              </button>
            ))}
          </div>
          {f.mode !== "ONLINE" && (
            <div className="comp-place stack-sm">
              <div className="comp-two">
                <label className="field"><span className="field-label">{ar ? "الدولة/المنطقة" : "Country/Region"}</span>
                  <input maxLength={80} value={f.country} onChange={(e) => set("country", e.target.value)} placeholder={ar ? "مثال: مصر" : "e.g. Egypt"} dir="auto" /></label>
                <label className="field"><span className="field-label">{ar ? "المدينة" : "City"}</span>
                  <input required maxLength={80} value={f.city} onChange={(e) => set("city", e.target.value)} placeholder={ar ? "مثال: القاهرة" : "e.g. Cairo"} dir="auto" /></label>
              </div>
              <label className="field"><span className="field-label">{ar ? "المكان بالتفصيل" : "Venue and address"}</span>
                <input required maxLength={200} value={f.location} onChange={(e) => set("location", e.target.value)} placeholder={ar ? "اسم المسجد / المركز والعنوان" : "Mosque / center name and address"} dir="auto" /></label>
              <label className="field"><span className="field-label">{ar ? "رابط الموقع على الخريطة (اختياري)" : "Map link (optional)"}</span>
                <input type="url" maxLength={500} value={f.mapUrl} onChange={(e) => set("mapUrl", e.target.value)} placeholder="https://maps.google.com/…" dir="ltr" /></label>
            </div>
          )}
          {f.mode !== "IN_PERSON" && (
            <label className="field"><span className="field-label">{ar ? "رابط المشاركة أونلاين — Zoom أو Meet… (اختياري، تقدر تضيفه لاحقًا)" : "Online link — Zoom, Meet… (optional, you can add it later)"}</span>
              <input type="url" maxLength={500} value={f.onlineLink} onChange={(e) => set("onlineLink", e.target.value)} placeholder="https://…" dir="ltr" />
              <small className="muted">{ar ? "يظهر لك وللمشاركين المقبولين فقط." : "Only you and accepted participants see it."}</small></label>
          )}
        </fieldset>

        <fieldset className="stack-sm"><legend className="field-label">{ar ? "الانضمام" : "Joining"}</legend>
          <label className="row gap-sm"><input type="radio" checked={f.joinPolicy === "APPROVAL"} onChange={() => set("joinPolicy", "APPROVAL")} /> {ar ? "بطلب انضمام وموافقتي" : "By request, I approve each one"}</label>
          <label className="row gap-sm"><input type="radio" checked={f.joinPolicy === "OPEN"} onChange={() => set("joinPolicy", "OPEN")} /> {ar ? "مباشر بدون موافقة" : "Instant, no approval needed"}</label>
          <label className="row gap-sm"><input type="checkbox" checked={f.followersOnly} onChange={(e) => set("followersOnly", e.target.checked)} /> {ar ? "لمتابعيّ فقط" : "My followers only"}</label>
          <label className="field"><span className="field-label">{ar ? "الحد الأقصى للمشاركين (اتركه فارغًا لعدد مفتوح)" : "Maximum participants (leave empty for no limit)"}</span>
            <input type="number" min={1} max={10000} value={f.limit} onChange={(e) => set("limit", e.target.value)} /></label>
        </fieldset>

        <fieldset className="stack-sm"><legend className="field-label">{ar ? "السن" : "Age"}</legend>
          <div className="row wrap gap-sm">
            <button type="button" className={`pill ${f.anyAge ? "active" : ""}`} onClick={() => set("anyAge", true)}>{ar ? "أي سن" : "Any age"}</button>
            <button type="button" className={`pill ${!f.anyAge ? "active" : ""}`} onClick={() => set("anyAge", false)}>{ar ? "سن محدد" : "Specific ages"}</button>
          </div>
          {!f.anyAge && (
            <div className="grid-2">
              <label className="field"><span className="field-label">{ar ? "من سن" : "From age"}</span><input type="number" min={3} max={100} value={f.ageMin} onChange={(e) => set("ageMin", e.target.value)} /></label>
              <label className="field"><span className="field-label">{ar ? "إلى سن" : "To age"}</span><input type="number" min={3} max={100} value={f.ageMax} onChange={(e) => set("ageMax", e.target.value)} /></label>
            </div>
          )}
        </fieldset>

        <fieldset className="stack-sm"><legend className="field-label">{ar ? "بيانات تطلبها ممن ينضم (اختياري)" : "Details to ask from people who join (optional)"}</legend>
          <div className="row wrap gap-sm">
            {(["FULL_NAME", "AGE", "COUNTRY", "CITY", "PHONE"] as const).map((k) => {
              const forced = k === "AGE" && !f.anyAge;
              const on = forced || f.requiredInfo.includes(k);
              return (
                <button type="button" key={k} className={`pill ${on ? "active" : ""}`} disabled={forced}
                  onClick={() => set("requiredInfo", on ? f.requiredInfo.filter((x) => x !== k) : [...f.requiredInfo, k])}>
                  {on ? "✓ " : ""}{({ FULL_NAME: ar ? "الاسم الكامل" : "Full name", AGE: ar ? "السن" : "Age", COUNTRY: ar ? "الدولة/المنطقة" : "Country/Region", CITY: ar ? "المدينة / العنوان" : "City / address", PHONE: ar ? "رقم الهاتف" : "Phone" })[k]}
                </button>
              );
            })}
          </div>
          <p className="small muted">{ar ? "تظهر لك وحدك في قائمة الطلبات والمشاركين." : "Only you see them, in the requests and participants lists."}</p>
        </fieldset>

        <label className="field"><span className="field-label">{ar ? "الجوائز (اختياري)" : "Prizes (optional)"}</span>
          <textarea rows={2} maxLength={1000} value={f.prizes} onChange={(e) => set("prizes", e.target.value)} dir="auto" placeholder={ar ? "مثال: المركز الأول مصحف وشهادة تقدير" : "e.g. 1st place: a mushaf and a certificate"} /></label>
        <label className="field"><span className="field-label">{ar ? "تذكير المشاركين قبل الموعد" : "Remind participants before"}</span>
          <select value={f.reminder} onChange={(e) => set("reminder", e.target.value)}>
            <option value="">{ar ? "بدون تذكير" : "No reminder"}</option>
            {[1, 2, 3, 5, 7, 14].map((d) => <option key={d} value={d}>{ar ? (d === 1 ? "قبلها بيوم" : d === 2 ? "قبلها بيومين" : `قبلها بـ ${d} أيام`) : `${d} day${d > 1 ? "s" : ""} before`}</option>)}
          </select></label>
        <ErrorBox error={error} />
        <div className="row gap-sm">
          <button className="btn btn-primary" disabled={saving}>{editing ? (ar ? "حفظ التعديلات" : "Save") : (ar ? "نشر المسابقة" : "Publish competition")}</button>
          <button type="button" className="btn btn-ghost" onClick={() => nav(-1)}>{ar ? "رجوع" : "Back"}</button>
        </div>
      </form>
    </div>
  );
}

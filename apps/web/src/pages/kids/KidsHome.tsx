import { PinBoxes } from "../../components/PinBoxes";
import { PasswordInput } from "../../components/PasswordInput";
import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Play, Star, Fire, BookOpenText, ChalkboardTeacher, LockKey, Camera } from "@phosphor-icons/react";
import { api, uploadFile, mediaUrl } from "../../lib/api";
import { useI18n } from "../../lib/i18n";
import { ErrorBox, Field, Modal, PageHeader, Spinner, UserLink } from "../../components/ui";
import { ChildAvatar, kidsMode, useChildren, type Child, type GuardianInvitation } from "./shared";
import { AVATAR_CHOICES, KidAvatarArt } from "./KidAvatars";
import { Select } from "../../components/Select";

export function ChildForm({ initial, onDone, submitLabel }: { initial?: Partial<Child>; onDone: (c: Child) => void; submitLabel?: string }) {
  const { t, tx, lang } = useI18n();
  const qc = useQueryClient();
  const year = new Date().getFullYear();
  const [f, setF] = useState({
    name: initial?.name ?? "", birthYear: initial?.birthYear ? String(initial.birthYear) : "", gender: initial?.gender ?? "", avatar: initial?.avatar ?? "mosque", goal: initial?.goal ?? "",
    photoUrl: initial?.photoUrl ?? null as string | null,
  });
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const handlePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const r = await uploadFile(file, file.name);
      setF((p) => ({ ...p, photoUrl: r.url, avatar: p.avatar }));
    } catch { /* ignore */ }
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  };
  const body = { name: f.name, birthYear: f.birthYear ? Number(f.birthYear) : null, gender: f.gender || null, avatar: f.avatar, photoUrl: f.photoUrl, goal: f.goal || null };
  const m = useMutation({
    mutationFn: () =>
      initial?.id
        ? api<{ child: Child }>(`/kids/children/${initial.id}`, { method: "PATCH", body })
        : api<{ child: Child }>("/kids/children", { body }),
    onSuccess: (r) => { qc.invalidateQueries({ queryKey: ["kids"] }); onDone(r.child); },
  });
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
      <Field label={t("kids.avatar")}>
        <div className="avatar-picker">
          <button type="button" className={`avatar-option photo-upload-btn ${f.photoUrl ? "active" : ""}`} onClick={() => fileRef.current?.click()} title={lang === "ar" ? "صورة شخصية" : "Custom photo"}>
            {uploading ? <Spinner /> : f.photoUrl ? <img src={mediaUrl(f.photoUrl)!} alt="" style={{ width: 48, height: 48, borderRadius: "50%", objectFit: "cover" }} /> : <Camera size={24} />}
          </button>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={handlePhoto} />
          {AVATAR_CHOICES.map((k) => (
            <button type="button" key={k} className={`avatar-option ${f.avatar === k && !f.photoUrl ? "active" : ""}`} onClick={() => setF({ ...f, avatar: k, photoUrl: null })} aria-label={tx("kids.av", k)} aria-pressed={f.avatar === k && !f.photoUrl} title={tx("kids.av", k)}>
              <KidAvatarArt avatar={k} size={48} />
            </button>
          ))}
        </div>
      </Field>
      <Field label={t("kids.name")} hint={t("kids.nameHint")}><input required maxLength={40} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
      <div className="grid-2">
        <Field label={t("kids.birthYear")}>
          <Select value={f.birthYear} onChange={(e) => setF({ ...f, birthYear: e.target.value })}>
            <option value="">—</option>
            {Array.from({ length: 18 }, (_, i) => year - i).map((y) => <option key={y} value={y}>{y}</option>)}
          </Select>
        </Field>
        <Field label={t("auth.gender")}>
          <Select value={f.gender} onChange={(e) => setF({ ...f, gender: e.target.value as typeof f.gender })}>
            <option value="">—</option><option value="MALE">{t("kids.boy")}</option><option value="FEMALE">{t("kids.girl")}</option>
          </Select>
        </Field>
      </div>
      <Field label={`${t("kids.goal")} (${t("common.optional")})`}><input maxLength={200} value={f.goal} onChange={(e) => setF({ ...f, goal: e.target.value })} placeholder={t("kids.goalPlaceholder")} /></Field>
      <ErrorBox error={m.error} />
      <button className="btn btn-primary" disabled={m.isPending}>{submitLabel ?? t("common.save")}</button>
    </form>
  );
}

function RespondModal({ inv, onClose }: { inv: GuardianInvitation | null; onClose: () => void }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const children = useChildren();
  const [choice, setChoice] = useState<string>("new");
  const [name, setName] = useState("");
  const m = useMutation({
    mutationFn: (accept: boolean) =>
      api(`/kids/invitations/${inv!.id}/respond`, { body: accept ? (choice === "new" ? { accept, newChild: { name: name || inv!.studentName } } : { accept, childId: choice }) : { accept } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["kids"] }); onClose(); },
  });
  return (
    <Modal open={!!inv} onClose={onClose} title={t("kids.inviteTitle")}>
      {inv && (
        <div className="stack">
          <UserLink user={inv.teacher} sub={inv.group?.name} />
          <p>{t("kids.inviteText", { name: inv.studentName })}</p>
          <Field label={t("kids.whichChild")}>
            <div className="stack-sm">
              {children.data?.children.map((c) => (
                <label key={c.id} className="row gap-sm choice">
                  <input type="radio" name="child" checked={choice === c.id} onChange={() => setChoice(c.id)} /> <ChildAvatar child={c} size={28} /> {c.name}
                </label>
              ))}
              <label className="row gap-sm choice">
                <input type="radio" name="child" checked={choice === "new"} onChange={() => setChoice("new")} /> <Plus size={18} /> {t("kids.addNewChild")}
              </label>
              {choice === "new" && <input value={name} placeholder={inv.studentName} onChange={(e) => setName(e.target.value)} maxLength={40} />}
            </div>
          </Field>
          <ErrorBox error={m.error} />
          <div className="row gap-sm">
            <button className="btn btn-primary" onClick={() => m.mutate(true)} disabled={m.isPending}>{t("learn.accept")}</button>
            <button className="btn btn-ghost" onClick={() => m.mutate(false)} disabled={m.isPending}>{t("learn.decline")}</button>
          </div>
        </div>
      )}
    </Modal>
  );
}

/**
 * First-time PIN setup before entering kids mode, and PIN changes later. Changing needs proof it's the parent:
 * the current PIN — or, if forgotten, the account password (accounts with one) or signing in again with Google.
 */
export function PinDialog({ open, onClose, onSet, hasPin }: { open: boolean; onClose: () => void; onSet: () => void; hasPin: boolean }) {
  const { t, lang } = useI18n();
  const L = (a: string, e: string) => (lang === "ar" ? a : e);
  const qc = useQueryClient();
  const info = useQuery({ queryKey: ["kids", "pin"], queryFn: () => api<{ hasPin: boolean; passwordSet?: boolean; google?: boolean }>("/kids/pin"), enabled: open });
  const [pin, setPin] = useState("");
  const [current, setCurrent] = useState("");
  const [forgot, setForgot] = useState(false);
  const [password, setPassword] = useState("");
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [gErr, setGErr] = useState<string | null>(null);
  const passwordSet = info.data?.passwordSet !== false;
  const reset = () => { setPin(""); setCurrent(""); setPassword(""); setGoogleToken(null); setForgot(false); setGErr(null); };
  const m = useMutation({
    mutationFn: () => api("/kids/pin", { method: "PUT", body: {
      pin,
      currentPin: !forgot && current ? current : undefined,
      password: forgot && password ? password : undefined,
      googleIdToken: forgot && googleToken ? googleToken : undefined,
    } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["kids", "pin"] }); reset(); onSet(); },
  });
  const proofOk = !hasPin || (!forgot ? current.length >= 4 : passwordSet ? password.length > 0 : !!googleToken);
  return (
    <Modal open={open} onClose={() => { reset(); onClose(); }} title={hasPin ? t("kids.changePin") : t("kids.setPin")}>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
        {hasPin && !forgot && (
          <Field label={L("الرقم السري الحالي", "Current PIN")}>
            <PinBoxes value={current} onChange={setCurrent} maxLength={6} label={L("الرقم السري الحالي", "Current PIN")} />
          </Field>
        )}
        {hasPin && !forgot && <button type="button" className="btn-link small" onClick={() => setForgot(true)}>{L("نسيت الرقم السري؟", "Forgot the PIN?")}</button>}
        {hasPin && forgot && passwordSet && (
          <Field label={t("auth.password")}><PasswordInput required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" autoFocus /></Field>
        )}
        {hasPin && forgot && !passwordSet && (
          <div className="stack-sm">
            <p className="small muted">{L("حسابك مسجّل بـGoogle: أكّد بتسجيل الدخول بنفس الحساب.", "Your account uses Google: confirm by signing in with the same account.")}</p>
            {googleToken
              ? <p className="small ok-text">✓ {L("تم التأكيد", "Confirmed")}</p>
              : <button type="button" className="btn btn-ghost" onClick={async () => {
                  setGErr(null);
                  try { const { googleIdToken } = await import("../../lib/firebase"); setGoogleToken(await googleIdToken()); }
                  catch (e) { const { isPopupCancel } = await import("../../lib/firebase"); if (!isPopupCancel(e)) setGErr(L("تعذّر التأكيد بحساب Google. حاول مرة أخرى.", "Couldn't confirm with Google. Please try again.")); }
                }}>{L("تأكيد بحساب Google", "Confirm with Google")}</button>}
            {gErr && <p className="small" style={{ color: "var(--danger)" }}>{gErr}</p>}
          </div>
        )}
        <p className="muted small">{t("kids.pinHelp")}</p>
        <Field label={hasPin ? L("الرقم السري الجديد", "New PIN") : t("kids.pin")}>
          <PinBoxes value={pin} onChange={setPin} autoFocus={!hasPin} autoComplete="new-password" label={t("kids.pin")} />
        </Field>
        <ErrorBox error={m.error} />
        <button className="btn btn-primary" disabled={pin.length !== 4 || !proofOk || m.isPending}>{t("common.save")}</button>
      </form>
    </Modal>
  );
}

export function KidsHomePage() {
  const { t, fmtNum } = useI18n();
  const nav = useNavigate();
  const children = useChildren();
  const inv = useQuery({ queryKey: ["kids", "invitations"], queryFn: () => api<{ invitations: GuardianInvitation[] }>("/kids/invitations") });
  const pin = useQuery({ queryKey: ["kids", "pin"], queryFn: () => api<{ hasPin: boolean }>("/kids/pin") });
  const [adding, setAdding] = useState(false);
  const [responding, setResponding] = useState<GuardianInvitation | null>(null);
  const [pinFor, setPinFor] = useState<string | null | "settings">(null);
  const startKidsMode = (childId: string) => {
    if (!pin.data?.hasPin) return setPinFor(childId);
    kidsMode.enter(childId);
    nav(`/kids/play/${childId}`);
  };
  if (children.isLoading) return <Spinner kind="child" />;
  const list = children.data?.children ?? [];
  return (
    <div className="stack">
      <PageHeader
        title={t("kids.title")}
        subtitle={t("kids.subtitle")}
        actions={<button className="btn btn-primary" onClick={() => setAdding(true)}><Plus size={18} /> {t("kids.addChild")}</button>}
      />
      {!!inv.data?.invitations.length && (
        <div className="card kids-invites">
          <h3><ChalkboardTeacher size={20} /> {t("kids.invitations")}</h3>
          {inv.data.invitations.map((i) => (
            <div key={i.id} className="row between wrap gap-sm list-row">
              <span><strong>{i.teacher.displayName}</strong> — {t("kids.invitesFor", { name: i.studentName })}</span>
              <button className="btn btn-primary btn-sm" onClick={() => setResponding(i)}>{t("kids.review")}</button>
            </div>
          ))}
        </div>
      )}
      {!list.length ? (
        <div className="card kids-empty">
          <span className="kids-empty-art" aria-hidden>🌙⭐📖</span>
          <h2>{t("kids.emptyTitle")}</h2>
          <p className="muted">{t("kids.emptyText")}</p>
          <button className="btn btn-primary" onClick={() => setAdding(true)}><Plus size={18} /> {t("kids.addChild")}</button>
        </div>
      ) : (
        <div className="grid-cards">
          {list.map((c) => (
            <div key={c.id}>
              <div className="card child-card">
                <div className="row gap">
                  <ChildAvatar child={c} size={64} />
                  <div className="grow">
                    <h3>{c.name}</h3>
                    <span className="muted small">{c.age != null ? t("kids.ageYears", { n: c.age }) : ""}{c.goal ? ` · ${c.goal}` : ""}</span>
                  </div>
                </div>
                <div className="child-stats">
                  <span title={t("kids.stars")}><Star size={18} weight="fill" className="gold" /> {fmtNum(c.rewards.totalStars)}</span>
                  <span title={t("kids.streak")}><Fire size={18} weight="fill" className="flame" /> {fmtNum(c.rewards.streak)}</span>
                  <span title={t("kids.memorized")}><BookOpenText size={18} weight="fill" className="brand" /> {fmtNum(c.rewards.memorized)}</span>
                  <span title={t("kids.teachers")}><ChalkboardTeacher size={18} weight="fill" /> {fmtNum(c.activeTeachers)}</span>
                </div>
                <div className="row wrap gap-sm">
                  <Link to={`/kids/${c.id}`} className="btn btn-ghost btn-sm">{t("kids.followUp")}</Link>
                  <button className="btn btn-primary btn-sm kids-play-btn" onClick={() => startKidsMode(c.id)}><Play size={16} weight="fill" /> {t("kids.kidsMode")}</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="card row between wrap gap-sm">
        <span className="row gap-sm"><LockKey size={22} /> <span><strong>{t("kids.pinTitle")}</strong><br /><span className="muted small">{pin.data?.hasPin ? t("kids.pinIsSet") : t("kids.pinNotSet")}</span></span></span>
        <button className="btn btn-ghost btn-sm" onClick={() => setPinFor("settings")}>{pin.data?.hasPin ? t("kids.changePin") : t("kids.setPin")}</button>
      </div>
      <p className="muted small kids-safety">🛡️ {t("kids.safety")}</p>
      <Modal open={adding} onClose={() => setAdding(false)} title={t("kids.addChild")}>
        <ChildForm onDone={() => setAdding(false)} submitLabel={t("common.add")} />
      </Modal>
      <RespondModal inv={responding} onClose={() => setResponding(null)} />
      <PinDialog
        open={pinFor != null}
        hasPin={!!pin.data?.hasPin}
        onClose={() => setPinFor(null)}
        onSet={() => {
          const id = pinFor;
          setPinFor(null);
          if (id && id !== "settings") { kidsMode.enter(id); nav(`/kids/play/${id}`); }
        }}
      />
    </div>
  );
}

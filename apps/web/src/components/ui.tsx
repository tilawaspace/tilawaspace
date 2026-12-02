import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useInfiniteQuery } from "@tanstack/react-query";
import { api, ApiError, mediaUrl } from "../lib/api";
import { useI18n, type TKey } from "../lib/i18n";
import type { Page, UserSummary } from "../lib/types";
import { Select } from "./Select";

export function Avatar({ user, size = 40 }: { user: Pick<UserSummary, "displayName" | "avatarUrl" | "accountType">; size?: number }) {
  const initials = user.displayName.trim().slice(0, 1).toUpperCase();
  return user.avatarUrl ? (
    <img className="avatar" src={mediaUrl(user.avatarUrl)} alt="" width={size} height={size} style={{ width: size, height: size }} />
  ) : (
    <span
      className={`avatar avatar-fallback ${user.accountType === "INSTITUTION" ? "is-inst" : ""}`}
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      aria-hidden
    >
      {initials}
    </span>
  );
}

export function Badges({ user }: { user: Pick<UserSummary, "isVerified" | "isTeacher" | "accountType"> }) {
  const { t } = useI18n();
  return (
    <>
      {user.isVerified && (
        <span className="badge badge-verified" title={t("common.verified")}>
          ✓
        </span>
      )}
      {user.isTeacher && <span className="badge badge-teacher">{t("common.teacher")}</span>}
      {user.accountType === "INSTITUTION" && <span className="badge badge-inst">{t("common.institution")}</span>}
    </>
  );
}

export function UserLink({ user, avatar = 40, sub }: { user: UserSummary; avatar?: number; sub?: ReactNode }) {
  return (
    <span className="user-link">
      <Link to={`/u/${user.username}`} tabIndex={-1} aria-hidden>
        <Avatar user={user} size={avatar} />
      </Link>
      <span className="user-link-text">
        <Link to={`/u/${user.username}`} className="user-link-name">
          {user.displayName} <Badges user={user} />
        </Link>
        <span className="muted small">
          <bdi dir="ltr">@{user.username}</bdi>
          {sub ? <> · <bdi>{sub}</bdi></> : null}
        </span>
      </span>
    </span>
  );
}

export function Spinner() {
  const { t } = useI18n();
  return (
    <div className="spinner" role="status">
      <span className="spinner-dot" /> {t("common.loading")}
    </div>
  );
}

export function Empty({ children }: { children?: ReactNode }) {
  const { t } = useI18n();
  return <div className="empty">{children ?? t("common.empty")}</div>;
}

export function ErrorBox({ error }: { error: unknown }) {
  const { t } = useI18n();
  if (!error) return null;
  if (error instanceof ApiError && error.code === "EMAIL_NOT_VERIFIED")
    return (
      <div className="alert alert-error">
        {t("verify.banner")} <Link to="/verify-email">{t("verify.bannerCta")}</Link>
      </div>
    );
  return <div className="alert alert-error">{error instanceof Error ? error.message : t("common.error")}</div>;
}

export function Field({ label, children, hint }: { label: ReactNode; children: ReactNode; hint?: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode }) {
  const { t } = useI18n();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true">
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="btn-icon" onClick={onClose} aria-label={t("common.close")}>
            ✕
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: Array<{ value: T; label: ReactNode }> }) {
  return (
    <div className="tabs" role="tablist">
      {items.map((it) => (
        <button key={it.value} role="tab" aria-selected={value === it.value} className={`tab ${value === it.value ? "active" : ""}`} onClick={() => onChange(it.value)}>
          {it.label}
        </button>
      ))}
    </div>
  );
}

export function StarInput({ value, onChange, max = 5 }: { value: number; onChange: (n: number) => void; max?: number }) {
  return (
    <span className="stars stars-input">
      {Array.from({ length: max }, (_, i) => (
        <button type="button" key={i} className={i < value ? "on" : ""} onClick={() => onChange(i + 1)} aria-label={`${i + 1}`}>
          ★
        </button>
      ))}
    </span>
  );
}

export function Stars({ value, count }: { value: number | null; count?: number }) {
  const { fmtNum } = useI18n();
  if (value == null) return <span className="muted small">—</span>;
  return (
    <span className="stars" title={String(value)}>
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className={i < Math.round(value) ? "on" : ""}>
          ★
        </span>
      ))}
      <span className="small muted">
        {" "}
        {fmtNum(value)}
        {count != null && ` (${fmtNum(count)})`}
      </span>
    </span>
  );
}

export function ScoreBar({ label, value, max = 5 }: { label: ReactNode; value: number | null; max?: number }) {
  const { fmtNum } = useI18n();
  const pct = value == null ? 0 : (value / max) * 100;
  return (
    <div className="scorebar">
      <span className="scorebar-label">{label}</span>
      <span className="scorebar-track">
        <span className="scorebar-fill" style={{ width: `${pct}%` }} />
      </span>
      <span className="scorebar-value">{value == null ? "—" : fmtNum(value)}</span>
    </div>
  );
}

export function Chips({ prefix, values }: { prefix: string; values: string[] }) {
  const { tx } = useI18n();
  if (!values?.length) return null;
  return (
    <div className="chips">
      {values.map((v) => (
        <span key={v} className="chip">
          {tx(prefix, v)}
        </span>
      ))}
    </div>
  );
}

/** Select built from a list of enum values translated with a prefix. */
export function EnumSelect({
  prefix,
  values,
  value,
  onChange,
  allLabel,
}: {
  prefix: string;
  values: readonly string[];
  value: string;
  onChange: (v: string) => void;
  allLabel?: string;
}) {
  const { tx } = useI18n();
  return (
    <Select value={value} onChange={(e) => onChange(e.target.value)}>
      {allLabel !== undefined && <option value="">{allLabel}</option>}
      {values.map((v) => (
        <option key={v} value={v}>
          {tx(prefix, v)}
        </option>
      ))}
    </Select>
  );
}

/** Generic cursor-paginated list. */
export function InfiniteList<T extends { id: string }>({
  queryKey,
  path,
  render,
  empty,
  className = "stack",
}: {
  queryKey: unknown[];
  path: string;
  render: (item: T) => ReactNode;
  empty?: ReactNode;
  className?: string;
}) {
  const { t } = useI18n();
  const sep = path.includes("?") ? "&" : "?";
  const q = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => api<Page<T>>(`${path}${pageParam ? `${sep}cursor=${encodeURIComponent(pageParam)}` : ""}`),
    initialPageParam: "" as string,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
  if (q.isLoading) return <Spinner />;
  if (q.isError) return <ErrorBox error={q.error} />;
  const items = q.data?.pages.flatMap((p) => p.data) ?? [];
  if (!items.length) return <Empty>{empty}</Empty>;
  return (
    <>
      <div className={className}>{items.map((it) => <div key={it.id}>{render(it)}</div>)}</div>
      {q.hasNextPage && (
        <div className="center mt">
          <button className="btn btn-ghost" onClick={() => q.fetchNextPage()} disabled={q.isFetchingNextPage}>
            {q.isFetchingNextPage ? t("common.loading") : t("common.loadMore")}
          </button>
        </div>
      )}
    </>
  );
}

export function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    if (!msg) return;
    const id = setTimeout(() => setMsg(null), 2500);
    return () => clearTimeout(id);
  }, [msg]);
  const node = msg ? <div className="toast" role="status">{msg}</div> : null;
  return { show: setMsg, node };
}

export function PageHeader({ title, subtitle, actions }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}

export const tk = (k: string) => k as TKey;

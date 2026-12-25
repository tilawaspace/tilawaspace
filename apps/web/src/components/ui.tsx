import { useBackClose } from "../lib/useBackClose";
import { useEffect, useRef, useState, type ReactNode } from "react";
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

/** Shimmer placeholders shown while content loads (instead of a spinner). */
export type SkeletonKind = "post" | "row" | "card" | "text" | "page" | "profile" | "kids" | "child" | "download" | "tv";
const Sk = ({ w, h = 12, r, className = "" }: { w?: string | number; h?: number; r?: number; className?: string }) => (
  <span className={`sk ${className}`} style={{ width: w, height: h, borderRadius: r }} />
);
function SkeletonPost() {
  return (
    <div className="card sk-post">
      <div className="sk-row"><Sk w={40} h={40} r={20} /><div className="sk-lines"><Sk w="42%" /><Sk w="26%" h={10} /></div><Sk w={52} h={20} r={999} /></div>
      <Sk w="94%" /><Sk w="86%" /><Sk w="60%" />
      <Sk w="100%" h={44} r={999} className="sk-media" />
      <div className="sk-actions"><Sk w={36} h={14} /><Sk w={36} h={14} /><Sk w={56} h={14} /><Sk w={48} h={14} /></div>
    </div>
  );
}
function SkeletonRow() {
  return (
    <div className="sk-row sk-row-item"><Sk w={40} h={40} r={20} /><div className="sk-lines"><Sk w="55%" /><Sk w="35%" h={10} /></div></div>
  );
}
function SkeletonCard() {
  return (
    <div className="card sk-card">
      <Sk w="48%" h={16} /><Sk w="92%" /><Sk w="80%" /><Sk w="64%" />
    </div>
  );
}
export function Skeleton({ kind = "card", count }: { kind?: SkeletonKind; count?: number }) {
  const { t } = useI18n();
  const n = count ?? (kind === "row" ? 5 : kind === "text" || kind === "page" || kind === "profile" || kind === "kids" || kind === "child" ? 1 : 3);
  return (
    <div className={`sk-wrap sk-${kind}`} role="status" aria-busy="true" aria-label={t("common.loading")}>
      {kind === "profile" ? (
        <>
          <Sk className="sk-cover" w="100%" h={170} />
          <div className="card sk-profile-head">
            <Sk w={96} h={96} r={999} className="sk-avatar-big" />
            <Sk w="40%" h={20} /><Sk w="26%" h={12} /><Sk w="80%" /><Sk w="55%" h={10} />
            <div className="sk-stats"><Sk w={64} h={30} r={10} /><Sk w={64} h={30} r={10} /><Sk w={64} h={30} r={10} /></div>
          </div>
          <SkeletonPost />
        </>
      ) : kind === "kids" ? (
        <div className="sk-kids stack">
          <div className="sk-kids-top"><Sk w={44} h={44} r={14} /><Sk w={44} h={44} r={22} /><Sk h={18} className="sk-kids-name" /><Sk w={64} h={30} r={999} /><Sk w={44} h={44} r={14} /></div>
          <Sk w="100%" h={110} r={22} />
          <div className="sk-kids-grid">{Array.from({ length: 6 }, (_, i) => <Sk key={i} w="100%" h={120} r={22} />)}</div>
          <Sk w="100%" h={160} r={22} />
        </div>
      ) : kind === "child" ? (
        <>
          <div className="card sk-hero"><Sk w={84} h={84} r={999} /><div className="sk-lines"><Sk w="45%" h={22} /><Sk w="70%" /></div><Sk w={130} h={40} r={999} /></div>
          <div className="sk-row"><Sk w={90} h={34} r={999} /><Sk w={90} h={34} r={999} /><Sk w={90} h={34} r={999} /></div>
          <SkeletonCard />
        </>
      ) : kind === "download" ? (
        // The app download pages: the same centred cards as the real page (icon, title, button, details, stores, TV).
        <div className="narrow app-download sk-download">
          <div className="card stack app-download-card">
            <Sk w={72} h={72} r={20} /><Sk w="58%" h={26} /><Sk w="84%" /><Sk w="66%" />
            <Sk w={280} h={52} r={999} />
            <div className="sk-dl-info"><Sk w="100%" h={62} r={14} /><Sk w="100%" h={62} r={14} /><Sk w="100%" h={62} r={14} /></div>
            <Sk w="62%" /><Sk w="70%" /><Sk w="48%" />
          </div>
          <div className="card stack app-download-card">
            <Sk w="34%" h={22} /><Sk w="72%" />
            <div className="sk-dl-badges"><Sk w={170} h={52} r={12} /><Sk w={170} h={52} r={12} /><Sk w={170} h={52} r={12} /><Sk w={170} h={52} r={12} /></div>
          </div>
          <div className="card stack app-download-card">
            <Sk w={340} h={192} r={14} className="sk-dl-tv" /><Sk w="46%" h={24} /><Sk w="70%" />
            <div className="sk-dl-info sk-dl-four"><Sk w="100%" h={96} r={16} /><Sk w="100%" h={96} r={16} /><Sk w="100%" h={96} r={16} /><Sk w="100%" h={96} r={16} /></div>
            <Sk w={220} h={46} r={999} />
          </div>
        </div>
      ) : kind === "tv" ? (
        <div className="tvapp sk-tv">
          <div className="tv-screen">
            <div className="tv-top"><span className="tv-brand"><Sk w={42} h={42} r={10} /><Sk w={130} h={22} /></span><Sk w={90} h={36} r={999} /><Sk w={90} h={36} r={999} /></div>
            <div className="tv-hero"><Sk w="30%" h={18} /><Sk w="55%" h={32} /></div>
            <div className="tv-tiles">{Array.from({ length: 6 }, (_, i) => <Sk key={i} w="100%" className="sk-tv-tile" />)}</div>
          </div>
        </div>
      ) : kind === "page" ? (
        <>
          <Sk w="38%" h={26} className="sk-title" />
          <SkeletonCard />
          <SkeletonCard />
        </>
      ) : kind === "text" ? (
        <div className="card sk-text">{Array.from({ length: 9 }, (_, i) => <Sk key={i} w={i % 3 === 2 ? "70%" : "100%"} h={22} />)}</div>
      ) : (
        Array.from({ length: n }, (_, i) => (kind === "post" ? <SkeletonPost key={i} /> : kind === "row" ? <SkeletonRow key={i} /> : <SkeletonCard key={i} />))
      )}
    </div>
  );
}

/** Loading state: a shimmer skeleton (kept as "Spinner" so every loading state uses it). */
export function Spinner({ kind = "card", count }: { kind?: SkeletonKind; count?: number }) {
  return <Skeleton kind={kind} count={count} />;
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
  return <div className="alert alert-error" role="alert">{error instanceof ApiError && error.message ? error.message : t("common.error")}</div>;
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
  useBackClose(open, onClose);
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
  skeleton,
}: {
  queryKey: unknown[];
  path: string;
  render: (item: T) => ReactNode;
  empty?: ReactNode;
  className?: string;
  skeleton?: SkeletonKind;
}) {
  const kind: SkeletonKind = skeleton ?? (/\/posts|\/saved|bookmarks/.test(path) ? "post" : /notifications|\/admin\//.test(path) ? "row" : "card");
  const { t } = useI18n();
  const sep = path.includes("?") ? "&" : "?";
  const q = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => api<Page<T>>(`${path}${pageParam ? `${sep}cursor=${encodeURIComponent(pageParam)}` : ""}`),
    initialPageParam: "" as string,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    // Like other social apps: going back shows the same list instantly instead of reloading it.
    staleTime: 3 * 60_000,
    gcTime: 30 * 60_000,
  });
  // Load the next page shortly before the end of the list comes into view.
  const sentinel = useRef<HTMLDivElement>(null);
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = q;
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasNextPage || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting && !isFetchingNextPage) void fetchNextPage(); }, { rootMargin: "900px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage, q.data?.pages.length]);
  if (q.isLoading) return <Skeleton kind={kind} />;
  if (q.isError) return <ErrorBox error={q.error} />;
  // A ranked feed can shift a little between pages: never show the same item twice.
  const seen = new Set<string>();
  const items = (q.data?.pages.flatMap((p) => p.data) ?? []).filter((it) => !seen.has(it.id) && !!seen.add(it.id));
  if (!items.length) return <Empty>{empty}</Empty>;
  return (
    <>
      <div className={className}>{items.map((it) => <div key={it.id}>{render(it)}</div>)}</div>
      <div ref={sentinel} aria-hidden />
      {q.isFetchingNextPage && <div className="mt"><Skeleton kind={kind} count={kind === "row" ? 3 : 2} /></div>}
      {q.hasNextPage && !q.isFetchingNextPage && (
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

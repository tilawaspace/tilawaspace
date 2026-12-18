import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError, getToken, setToken } from "./api";
import type { Me } from "./types";
import { useI18n } from "./i18n";
import { setAnalyticsUser, track } from "./firebase";
import { detachPushOnLogout, syncPush } from "./push";
import { profileCache } from "./profileCache";

export interface Suspension { reason: string | null; bannedAt: string | null }

interface AuthCtx {
  user: Me | null;
  loading: boolean;
  /** Set when the signed-in account (or a login attempt) turned out to be suspended. */
  suspended: Suspension | null;
  login: (token: string) => Promise<Me>;
  logout: () => void;
  refresh: () => Promise<unknown>;
  setTokenAndRefresh: (token: string) => void;
}

const Ctx = createContext<AuthCtx | null>(null);

/**
 * The signed-in member is remembered in this browser, so the page opens straight into the
 * signed-in view (no flash of the logged-out header) while /auth/me confirms it in the background.
 */
const ME_KEY = "tilawa.me";
/** null = signed out; undefined = has a session but nothing remembered yet (load normally). */
function cachedMe(): Me | null | undefined {
  try {
    if (!getToken()) return null;
    const raw = localStorage.getItem(ME_KEY);
    return raw ? (JSON.parse(raw) as Me) : undefined;
  } catch {
    return undefined;
  }
}
function storeMe(me: Me | null) {
  try {
    if (me) localStorage.setItem(ME_KEY, JSON.stringify(me));
    else localStorage.removeItem(ME_KEY);
  } catch { /* storage unavailable */ }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const { lang } = useI18n();
  const [suspended, setSuspended] = useState<Suspension | null>(null);
  const q = useQuery({
    queryKey: ["me"],
    queryFn: async () => (getToken() ? (await api<{ user: Me }>("/auth/me")).user : null),
    retry: (count, err) => !(err instanceof ApiError && err.status > 0 && err.status < 500) && count < 2,
    staleTime: 60_000,
    initialData: cachedMe,
    initialDataUpdatedAt: 0, // always re-check with the server right away
  });
  useEffect(() => { if (q.isFetched || q.data === null) storeMe(q.data ?? null); }, [q.data, q.isFetched]);

  // Only an invalid/revoked session (401) or a suspension signs the user out —
  // never a temporary network or server error.
  useEffect(() => {
    const e = q.error;
    if (e instanceof ApiError && (e.status === 401 || e.code === "ACCOUNT_SUSPENDED")) {
      setToken(null);
      qc.setQueryData(["me"], null);
    }
  }, [q.error, qc]);

  useEffect(() => {
    const onSuspended = (ev: Event) => {
      const d = (ev as CustomEvent<Partial<Suspension>>).detail ?? {};
      setSuspended({ reason: d.reason ?? null, bannedAt: d.bannedAt ?? null });
      setToken(null);
      qc.setQueryData(["me"], null);
    };
    window.addEventListener("tilawa:suspended", onSuspended);
    return () => window.removeEventListener("tilawa:suspended", onSuspended);
  }, [qc]);

  // Analytics identity (internal id only) and keeping this browser's push token attached.
  const uid = q.data?.id ?? null;
  useEffect(() => {
    const u = q.data;
    if (q.isLoading) return;
    setAnalyticsUser(u ? { id: u.id, role: u.role, accountType: u.accountType, isTeacher: u.isTeacher, locale: u.locale } : null);
    if (u) syncPush(u.locale);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, q.isLoading]);

  const login = useCallback(
    async (token: string) => {
      setToken(token);
      setSuspended(null);
      const { user } = await api<{ user: Me }>("/auth/me");
      qc.setQueryData(["me"], user);
      // Signing in keeps the language the site is in; the account follows it (notifications, emails).
      if (user.locale !== lang) {
        api<{ user: Me }>("/users/me", { method: "PATCH", body: { locale: lang } }).then(() => qc.invalidateQueries({ queryKey: ["me"] })).catch(() => {});
      }
      qc.invalidateQueries();
      return user;
    },
    [qc, lang],
  );

  const logout = useCallback(() => {
    // Runs synchronously up to the request, so it still carries the session token.
    detachPushOnLogout();
    track("logout");
    profileCache.clear();
    setToken(null);
    setSuspended(null);
    qc.setQueryData(["me"], null);
    qc.invalidateQueries();
  }, [qc]);

  const setTokenAndRefresh = useCallback(
    (token: string) => {
      setToken(token);
      qc.invalidateQueries({ queryKey: ["me"] });
    },
    [qc],
  );

  return (
    <Ctx.Provider value={{ user: q.data ?? null, loading: q.isLoading, suspended, login, logout, refresh: q.refetch, setTokenAndRefresh }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth outside provider");
  return v;
}

export const isTeacherish = (u: Me | null) => !!u && (u.isTeacher || u.accountType === "INSTITUTION");

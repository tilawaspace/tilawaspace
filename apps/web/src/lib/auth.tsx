import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError, getToken, setToken } from "./api";
import type { Me } from "./types";
import { useI18n } from "./i18n";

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

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const { setLang } = useI18n();
  const [suspended, setSuspended] = useState<Suspension | null>(null);
  const q = useQuery({
    queryKey: ["me"],
    queryFn: async () => (getToken() ? (await api<{ user: Me }>("/auth/me")).user : null),
    retry: (count, err) => !(err instanceof ApiError && err.status > 0 && err.status < 500) && count < 2,
    staleTime: 60_000,
  });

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

  const login = useCallback(
    async (token: string) => {
      setToken(token);
      setSuspended(null);
      const { user } = await api<{ user: Me }>("/auth/me");
      qc.setQueryData(["me"], user);
      setLang(user.locale);
      qc.invalidateQueries();
      return user;
    },
    [qc, setLang],
  );

  const logout = useCallback(() => {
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

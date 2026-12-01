import { createContext, useCallback, useContext, useEffect, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, getToken, setToken } from "./api";
import type { Me } from "./types";
import { useI18n } from "./i18n";

interface AuthCtx {
  user: Me | null;
  loading: boolean;
  login: (token: string) => Promise<Me>;
  logout: () => void;
  refresh: () => Promise<unknown>;
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const { setLang } = useI18n();
  const q = useQuery({
    queryKey: ["me"],
    queryFn: async () => (getToken() ? (await api<{ user: Me }>("/auth/me")).user : null),
    retry: false,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (q.isError) setToken(null);
  }, [q.isError]);

  const login = useCallback(
    async (token: string) => {
      setToken(token);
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
    qc.setQueryData(["me"], null);
    qc.invalidateQueries();
  }, [qc]);

  return (
    <Ctx.Provider value={{ user: q.data ?? null, loading: q.isLoading, login, logout, refresh: q.refetch }}>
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

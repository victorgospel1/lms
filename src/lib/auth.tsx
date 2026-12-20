"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import type { Role } from "./config";

export type AuthUser = {
  _id: Id<"users">; name: string; username: string; role: Role; email?: string; phone?: string;
  classId?: Id<"classes">; childIds?: Id<"users">[]; mustChange: boolean;
  avatarUrl?: string; className?: string; createdAt?: number;
};

type AuthState = {
  token: string | null;
  user: AuthUser | null | undefined; // undefined = loading, null = signed out
  signIn: (role: Role, username: string, password: string) => Promise<AuthUser>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthState>({ token: null, user: undefined, signIn: async () => { throw new Error("no auth"); }, signOut: async () => {} });
export const useAuth = () => useContext(Ctx);
const KEY = "lms_token";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const loginM = useMutation(api.auth.login);
  const logoutM = useMutation(api.auth.logout);

  useEffect(() => {
    try { setToken(localStorage.getItem(KEY)); } catch { setToken(null); }
  }, []);

  const me = useQuery(api.auth.me, token ? { token } : "skip");

  useEffect(() => {
    if (token && me === null) {
      try { localStorage.removeItem(KEY); } catch {}
      setToken(null);
    }
  }, [token, me]);

  const signIn = useCallback(async (role: Role, username: string, password: string) => {
    const res = await loginM({ role, username, password });
    try { localStorage.setItem(KEY, res.token); } catch {}
    setToken(res.token);
    return res.user as AuthUser;
  }, [loginM]);

  const signOut = useCallback(async () => {
    const t = token;
    try { localStorage.removeItem(KEY); } catch {}
    setToken(null);
    if (t) { try { await logoutM({ token: t }); } catch {} }
  }, [token, logoutM]);

  const user = token === undefined ? undefined : token === null ? null : me === undefined ? undefined : (me as AuthUser | null);
  return <Ctx.Provider value={{ token: token ?? null, user, signIn, signOut }}>{children}</Ctx.Provider>;
}

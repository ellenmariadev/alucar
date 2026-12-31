"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  clearAuthSession,
  createAuthSession,
  loadAuthSession,
  saveAuthSession,
} from "@/lib/auth/session";
import {
  AuthApiError,
  getAuthenticatedUser,
  loginUser,
  registerUser,
} from "@/lib/services/auth.service";
import type { AuthSession, AuthUser, LoginInput, RegisterInput } from "@/lib/types/auth";

type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface AuthContextValue {
  session: AuthSession | null;
  user: AuthUser | null;
  status: AuthStatus;
  login: (input: LoginInput) => Promise<AuthUser>;
  register: (input: RegisterInput) => Promise<AuthUser>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");

  useEffect(() => {
    let active = true;

    async function restoreSession(): Promise<void> {
      await Promise.resolve();

      if (!active) {
        return;
      }

      const storedSession = loadAuthSession();

      if (!storedSession) {
        setStatus("unauthenticated");
        return;
      }

      setSession(storedSession);
      setStatus("authenticated");

      try {
        const user = await getAuthenticatedUser(storedSession.accessToken);

        if (!active) {
          return;
        }

        const refreshedSession = { ...storedSession, user };
        saveAuthSession(refreshedSession);
        setSession(refreshedSession);
      } catch (error) {
        if (!active || !(error instanceof AuthApiError) || error.status !== 401) {
          return;
        }

        clearAuthSession();
        setSession(null);
        setStatus("unauthenticated");
      }
    }

    void restoreSession();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!session) {
      return;
    }

    const remaining = Math.max(0, session.expiresAt - Date.now());
    const timeout = window.setTimeout(
      () => {
        clearAuthSession();
        setSession(null);
        setStatus("unauthenticated");
      },
      Math.min(remaining, 2_147_483_647),
    );

    return () => window.clearTimeout(timeout);
  }, [session]);

  const login = useCallback(async (input: LoginInput): Promise<AuthUser> => {
    const result = await loginUser(input);
    const nextSession = createAuthSession(result);

    saveAuthSession(nextSession);
    setSession(nextSession);
    setStatus("authenticated");

    return nextSession.user;
  }, []);

  const register = useCallback(async (input: RegisterInput): Promise<AuthUser> => {
    return registerUser(input);
  }, []);

  const logout = useCallback((): void => {
    clearAuthSession();
    setSession(null);
    setStatus("unauthenticated");
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      status,
      login,
      register,
      logout,
    }),
    [session, status, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
}

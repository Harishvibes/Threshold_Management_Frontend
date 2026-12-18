import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, loadSession, saveSession, setSessionExpiredHandler, type Session } from "./api";
import type { Role, User } from "./types";

interface AuthContextValue {
  user: User | null;
  signIn: (email: string, password: string) => Promise<User>;
  signUp: (input: { name: string; email: string; password: string; role: Role; adminKey?: string }) => Promise<User>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => loadSession()?.user ?? null);

  useEffect(() => {
    // Fires when a request got a 401 and the refresh token could not renew the session.
    setSessionExpiredHandler(() => setUser(null));
  }, []);

  const store = useCallback((data: { accessToken: string; refreshToken: string; user: User }) => {
    const session: Session = {
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      user: data.user,
    };
    saveSession(session);
    setUser(data.user);
    return data.user;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      signIn: async (email, password) => store(await api.login(email, password)),
      signUp: async (input) => store(await api.register(input)),
      signOut: () => {
        saveSession(null);
        setUser(null);
      },
    }),
    [user, store],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

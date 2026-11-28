import { useEffect, useState } from "react";
import api, { clearTokens, getTokens, setTokens } from "./api";
import { AuthContext } from "./authContext";
import type { AuthContextValue } from "./authContext";
import type { AuthUser, RegisterPayload } from "./types";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState<boolean>(() => Boolean(getTokens()));

  useEffect(() => {
    if (!getTokens()) return;
    api
      .get<AuthUser>("/me/")
      .then((res) => setUser(res.data))
      .catch(() => clearTokens())
      .finally(() => setLoading(false));
  }, []);

  async function login(username: string, password: string): Promise<void> {
    const { data } = await api.post("/token/", { username, password });
    setTokens(data);
    const me = await api.get<AuthUser>("/me/");
    setUser(me.data);
  }

  async function register(payload: RegisterPayload): Promise<void> {
    await api.post("/register/", payload);
    await login(payload.username, payload.password);
  }

  async function logout(): Promise<void> {
    const tokens = getTokens();
    try {
      if (tokens?.refresh) {
        await api.post("/token/logout/", { refresh: tokens.refresh });
      }
    } finally {
      clearTokens();
      setUser(null);
    }
  }

  const value: AuthContextValue = { user, loading, login, register, logout };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

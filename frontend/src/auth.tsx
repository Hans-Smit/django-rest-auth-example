import { useEffect, useState } from "react";
import api, { clearTokens, getTokens, setTokens } from "./api";
import { AuthContext } from "./authContext";
import type { AuthContextValue } from "./authContext";
import type { AuthUser, RegisterPayload } from "./types";

/** Supplies auth state and actions to the component tree.
 *
 * On mount, restores the session from stored tokens by fetching /me/;
 * an invalid stored session is cleared. All API failures on children's
 * calls bubble up through the provided actions.
 *
 * @param props - The subtree to wrap.
 * @param props.children - Elements that may call {@link useAuth}.
 * @returns The provider element.
 */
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

  /** Obtain tokens, store them, and load the user profile. */
  async function login(username: string, password: string): Promise<void> {
    const { data } = await api.post("/token/", { username, password });
    setTokens(data);
    const me = await api.get<AuthUser>("/me/");
    setUser(me.data);
  }

  /** Create the account, then log in with the same credentials. */
  async function register(payload: RegisterPayload): Promise<void> {
    await api.post("/register/", payload);
    await login(payload.username, payload.password);
  }

  /** Blacklist the refresh token server-side, then clear local state.
   *
   * Local state is cleared even if the server call fails.
   */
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

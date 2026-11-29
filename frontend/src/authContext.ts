import { createContext } from "react";
import type { AuthUser, RegisterPayload } from "./types";

/** Everything the auth system exposes to components via {@link AuthContext}. */
export interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
}

/** React context holding the auth state; null until an {@link AuthProvider} is mounted. */
export const AuthContext = createContext<AuthContextValue | null>(null);

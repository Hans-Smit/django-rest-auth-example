import { useContext } from "react";
import { AuthContext } from "./authContext";
import type { AuthContextValue } from "./authContext";

/** Access the auth state and actions; must be called inside an AuthProvider.
 *
 * @returns The current {@link AuthContextValue}.
 * @throws Error When used outside of an {@link AuthProvider}.
 */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}

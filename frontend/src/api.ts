import { isAxiosError } from "axios";
import axios from "axios";
import type { Tokens } from "./types";

/**
 * Shared axios client and token storage for the API.
 *
 * Tokens live in localStorage under {@link TOKENS_KEY}. A request interceptor
 * attaches the bearer access token and a response interceptor transparently
 * refreshes an expired access token once, retrying the original request; on
 * refresh failure the tokens are cleared and the user is sent to /login.
 */

/** localStorage key holding the serialized {@link Tokens} pair. */
const TOKENS_KEY = "auth_tokens";

/** Read the stored JWT pair.
 *
 * @returns The stored tokens, or null when absent or unparseable.
 */
export function getTokens(): Tokens | null {
  try {
    const raw = localStorage.getItem(TOKENS_KEY);
    return raw ? (JSON.parse(raw) as Tokens) : null;
  } catch {
    return null;
  }
}

/** Persist the JWT pair to localStorage.
 *
 * @param tokens - The access/refresh pair to store.
 */
export function setTokens(tokens: Tokens): void {
  localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens));
}

/** Remove the JWT pair from localStorage (logout / invalid session). */
export function clearTokens(): void {
  localStorage.removeItem(TOKENS_KEY);
}

/** Extract a human-readable message from a DRF error body.
 *
 * Handles the common shapes: ``{"field": "msg"}`` and
 * ``{"field": ["msg"]}``; falls back when nothing usable is found.
 *
 * @param data - Parsed error response body, of any shape.
 * @param fallback - Message to use when no error string can be extracted.
 * @returns The first error message found, or the fallback.
 */
export function firstErrorMessage(data: unknown, fallback: string): string {
  if (data && typeof data === "object") {
    const first = Object.values(data as Record<string, unknown>)[0];
    if (typeof first === "string") return first;
    if (Array.isArray(first) && typeof first[0] === "string") return first[0];
  }
  return fallback;
}

type RetriableConfig = Parameters<typeof api.request>[0] & { _retry?: boolean };

/** Preconfigured axios instance; all API calls use this as their base. */
const api = axios.create({ baseURL: "/api" });

api.interceptors.request.use((config) => {
  const tokens = getTokens();
  if (tokens?.access) {
    config.headers.Authorization = `Bearer ${tokens.access}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!isAxiosError(error)) return Promise.reject(error);
    const original = error.config as RetriableConfig | undefined;
    const tokens = getTokens();
    if (error.response?.status === 401 && tokens?.refresh && original && !original._retry) {
      original._retry = true;
      try {
        const { data } = await axios.post<{ access: string }>("/api/token/refresh/", {
          refresh: tokens.refresh,
        });
        setTokens({ ...tokens, access: data.access });
        if (original.headers) {
          original.headers.Authorization = `Bearer ${data.access}`;
        }
        return api(original);
      } catch {
        clearTokens();
        window.location.href = "/login";
        return Promise.reject(error);
      }
    }
    return Promise.reject(error);
  },
);

export default api;

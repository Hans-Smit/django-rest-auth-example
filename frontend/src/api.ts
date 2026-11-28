import { isAxiosError } from "axios";
import axios from "axios";
import type { Tokens } from "./types";

const TOKENS_KEY = "auth_tokens";

export function getTokens(): Tokens | null {
  try {
    const raw = localStorage.getItem(TOKENS_KEY);
    return raw ? (JSON.parse(raw) as Tokens) : null;
  } catch {
    return null;
  }
}

export function setTokens(tokens: Tokens): void {
  localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens));
}

export function clearTokens(): void {
  localStorage.removeItem(TOKENS_KEY);
}

export function firstErrorMessage(data: unknown, fallback: string): string {
  if (data && typeof data === "object") {
    const first = Object.values(data as Record<string, unknown>)[0];
    if (typeof first === "string") return first;
    if (Array.isArray(first) && typeof first[0] === "string") return first[0];
  }
  return fallback;
}

type RetriableConfig = Parameters<typeof api.request>[0] & { _retry?: boolean };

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

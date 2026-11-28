import { createContext, useContext, useEffect, useState } from "react";
import api, { clearTokens, getTokens, setTokens } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(getTokens()));

  useEffect(() => {
    if (!getTokens()) {
      setLoading(false);
      return;
    }
    api
      .get("/me/")
      .then((res) => setUser(res.data))
      .catch(() => clearTokens())
      .finally(() => setLoading(false));
  }, []);

  async function login(username, password) {
    const { data } = await api.post("/token/", { username, password });
    setTokens(data);
    const me = await api.get("/me/");
    setUser(me.data);
  }

  async function register(payload) {
    await api.post("/register/", payload);
    await login(payload.username, payload.password);
  }

  async function logout() {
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

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

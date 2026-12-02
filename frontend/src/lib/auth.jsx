import { createContext, useContext, useEffect, useState, useCallback } from "react";

const API = "http://127.0.0.1:8000";
const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

/* Holds token + user + scan meter. Token lives in memory and sessionStorage (cleared when the tab closes). */
export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => {
    try { return sessionStorage.getItem("token") || ""; } catch { return ""; }
  });
  const [user, setUser] = useState(null);
  const [meter, setMeter] = useState(null);

  // Authenticated fetch helper (adds the Bearer token)
  const api = useCallback(async (path, opts = {}) => {
    const res = await fetch(`${API}${path}`, {
      ...opts,
      headers: { ...(opts.headers || {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Request failed.");
    return data;
  }, [token]);

  const refreshMeter = useCallback(() => {
    api("/api/usage").then(setMeter).catch(() => {});
  }, [api]);

  // Load user + meter whenever the token changes
  useEffect(() => {
    try { token ? sessionStorage.setItem("token", token) : sessionStorage.removeItem("token"); } catch {}
    if (!token) { setUser(null); setMeter(null); return; }
    api("/api/auth/me").then(setUser).catch(() => setToken(""));
    refreshMeter();
  }, [token]); // eslint-disable-line

  const submit = async (mode, email, password) => {
    const res = await fetch(`${API}/api/auth/${mode}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Request failed.");
    setToken(data.token);
    setUser(data.user);
  };

  const logout = () => setToken("");

  return (
    <Ctx.Provider value={{ token, user, meter, api, refreshMeter, login: (e, p) => submit("login", e, p),
                           register: (e, p) => submit("register", e, p), logout }}>
      {children}
    </Ctx.Provider>
  );
}
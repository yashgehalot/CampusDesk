import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api from "../api/axios";

const AuthContext = createContext(null);
const TOKEN_KEY = "channel-support-token";
const USER_KEY = "channel-support-user";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) || "null");
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));
  const [sessionError, setSessionError] = useState("");

  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    api.get("/auth/me")
      .then(({ data }) => {
        setUser(data.user);
        localStorage.setItem(USER_KEY, JSON.stringify(data.user));
      })
      .catch((err) => {
        if ([401, 403].includes(err.response?.status)) {
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(USER_KEY);
          setUser(null);
        } else {
          setSessionError("Could not verify your session. Some information may be temporarily unavailable.");
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const authenticate = (data) => {
    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    setSessionError("");
    setUser(data.user);
  };

  const login = async (credentials, loginType) => {
    const { data } = await api.post("/auth/login", { ...credentials, loginType });
    authenticate(data);
  };

  const register = async (details, accountType = "student") => {
    const endpoint = accountType === "admin" ? "/auth/register-admin" : "/auth/register";
    const { data } = await api.post(endpoint, details);
    authenticate(data);
  };

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, sessionError, login, register, logout }),
    [user, loading, sessionError, logout]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiRequest, setCsrfToken } from "../../shared/api/client.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  const refreshSession = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest("/api/v1/auth/me");
      setUser(data.user);
      setCsrfToken(data.csrfToken);
      setAuthError("");
    } catch (err) {
      setUser(null);
      setCsrfToken("");
      if (err.status !== 401) {
        setAuthError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const login = useCallback(async (email, password) => {
    const data = await apiRequest("/api/v1/auth/login", {
      method: "POST",
      body: { email, password },
    });
    setUser(data.user);
    setCsrfToken(data.csrfToken);
    setAuthError("");
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest("/api/v1/auth/logout", { method: "POST" });
    } catch {
      // Clear local session state even if network fails
    } finally {
      setUser(null);
      setCsrfToken("");
    }
  }, []);

  const hasRole = useCallback(
    (...roles) => Boolean(user?.roles?.some((r) => roles.includes(r))),
    [user],
  );

  const value = useMemo(
    () => ({
      user,
      loading,
      authError,
      isAuthenticated: Boolean(user),
      login,
      logout,
      refreshSession,
      hasRole,
    }),
    [user, loading, authError, login, logout, refreshSession, hasRole],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

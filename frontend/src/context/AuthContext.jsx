import { useCallback, useEffect, useState } from "react";
import { api } from "../api/client";
import { AuthContext } from "./useAuth";

const AUTH_STORAGE_KEY = "kalasetu_auth";

function readStoredAuth() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => readStoredAuth());

  const persistAuth = useCallback((data) => {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(data));
    setAuth(data);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    setAuth(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!auth?.token) return null;
    try {
      const profile = await api.getCurrentUser(auth.token);
      const updated = { ...auth, ...profile };
      persistAuth(updated);
      return updated;
    } catch {
      logout();
      return null;
    }
  }, [auth, persistAuth, logout]);

  useEffect(() => {
    if (!auth?.token) return;
    api.getCurrentUser(auth.token).catch(() => {
      logout();
    });
  }, [auth?.token, logout]);

  const value = {
    auth,
    token: auth?.token || null,
    user: auth
      ? {
          id: auth.id,
          name: auth.name,
          email: auth.email,
          phone: auth.phone,
          role: auth.role,
          shopName: auth.shopName,
          shopDescription: auth.shopDescription,
        }
      : null,
    persistAuth,
    logout,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

import React, { createContext, useContext, useState, useCallback } from "react";
import * as authService from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [account, setAccount] = useState(() => {
    const raw = localStorage.getItem("account");
    return raw ? JSON.parse(raw) : null;
  });
  const [accountType, setAccountType] = useState(localStorage.getItem("accountType"));

  const persistSession = useCallback((newToken, newAccount, newAccountType) => {
    localStorage.setItem("token", newToken);
    localStorage.setItem("account", JSON.stringify(newAccount));
    localStorage.setItem("accountType", newAccountType);
    setToken(newToken);
    setAccount(newAccount);
    setAccountType(newAccountType);
  }, []);

  const loginUser = useCallback(
    async (email, password) => {
      const result = await authService.login({ email, password, accountType: "user" });
      persistSession(result.token, result.user, "user");
      return result;
    },
    [persistSession]
  );

  const loginOrganization = useCallback(
    async (email, password) => {
      const result = await authService.login({ email, password, accountType: "organization" });
      persistSession(result.token, result.organization, "organization");
      return result;
    },
    [persistSession]
  );

  const registerUser = useCallback(
    async (payload) => {
      const result = await authService.registerUser(payload);
      persistSession(result.token, result.user, "user");
      return result;
    },
    [persistSession]
  );

  const registerOrganization = useCallback(
    async (payload) => {
      const result = await authService.registerOrganization(payload);
      persistSession(result.token, result.organization, "organization");
      return result;
    },
    [persistSession]
  );

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("account");
    localStorage.removeItem("accountType");
    setToken(null);
    setAccount(null);
    setAccountType(null);
  }, []);

  const value = {
    token,
    account,
    accountType, // "user" | "organization"
    isAuthenticated: Boolean(token),
    loginUser,
    loginOrganization,
    registerUser,
    registerOrganization,
    logout,
    setAccount,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}

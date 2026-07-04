"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { User } from "@finsaint/core";
import type { TokenStorage } from "./storage";
import { TOKEN_KEY, TEMP_TOKEN_KEY } from "./storage";

export interface AuthState {
  token: string | null;
  tempToken: string | null; // during 2FA
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  requires2Fa: boolean;
}

export interface AuthActions {
  setToken: (token: string) => Promise<void>;
  setTempToken: (token: string) => void;
  setUser: (user: User) => void;
  logout: () => Promise<void>;
  clearTempToken: () => void;
}

const AuthContext = createContext<(AuthState & AuthActions) | null>(null);

export interface AuthProviderProps {
  children: React.ReactNode;
  storage: TokenStorage;
  onLogout?: () => void;
}

export function AuthProvider({
  children,
  storage,
  onLogout,
}: AuthProviderProps) {
  const [state, setState] = useState<AuthState>({
    token: null,
    tempToken: null,
    user: null,
    isLoading: true,
    isAuthenticated: false,
    requires2Fa: false,
  });

  const storageRef = useRef(storage);
  storageRef.current = storage;

  // Rehydrate token on mount
  useEffect(() => {
    let mounted = true;
    storageRef.current.get(TOKEN_KEY).then((token) => {
      if (!mounted) return;
      setState((s) => ({
        ...s,
        token,
        isAuthenticated: !!token,
        isLoading: false,
      }));
    });
    return () => {
      mounted = false;
    };
  }, []);

  const setToken = useCallback(async (token: string) => {
    await storageRef.current.set(TOKEN_KEY, token);
    setState((s) => ({
      ...s,
      token,
      tempToken: null,
      isAuthenticated: true,
      requires2Fa: false,
    }));
  }, []);

  const setTempToken = useCallback((tempToken: string) => {
    setState((s) => ({ ...s, tempToken, requires2Fa: true }));
  }, []);

  const clearTempToken = useCallback(() => {
    setState((s) => ({ ...s, tempToken: null, requires2Fa: false }));
  }, []);

  const setUser = useCallback((user: User) => {
    setState((s) => ({ ...s, user }));
  }, []);

  const logout = useCallback(async () => {
    await storageRef.current.clear();
    setState({
      token: null,
      tempToken: null,
      user: null,
      isLoading: false,
      isAuthenticated: false,
      requires2Fa: false,
    });
    onLogout?.();
  }, [onLogout]);

  return (
    <AuthContext.Provider
      value={{ ...state, setToken, setTempToken, setUser, logout, clearTempToken }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState & AuthActions {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}

export function useToken(): string | null {
  return useContext(AuthContext)?.token ?? null;
}

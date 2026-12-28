import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User } from '../types';
import {
  type AegisLoginResponse,
  authApi,
  clearStoredAuth,
  getStoredToken,
  getStoredUser,
  setStoredAuth,
} from '../services/api';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string, turnstileToken?: string) => Promise<void>;
  signUp: (
    name: string,
    email: string,
    password: string,
    role?: 'reader' | 'author',
    turnstileToken?: string
  ) => Promise<void>;
  signInWithAegis: (payload: {
    code: string;
    codeVerifier: string;
    redirectUri: string;
    role?: 'reader' | 'author';
  }) => Promise<AegisLoginResponse>;
  completeAegisSignup: (tempToken: string, role: 'reader' | 'author') => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [token, storedUser] = await Promise.all([getStoredToken(), getStoredUser()]);
        if (storedUser && active) setUser(storedUser);
        if (token) {
          const res = await authApi.me();
          if (active) {
            setUser(res.user);
            await setStoredAuth(token, res.user);
          }
        }
      } catch {
        await clearStoredAuth();
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const signIn = async (email: string, password: string, turnstileToken?: string) => {
    const res = await authApi.signIn(email.trim(), password, turnstileToken);
    await setStoredAuth(res.token, res.user);
    setUser(res.user);
  };

  const signUp = async (
    name: string,
    email: string,
    password: string,
    role: 'reader' | 'author' = 'author',
    turnstileToken?: string
  ) => {
    const res = await authApi.signUp(name.trim(), email.trim(), password, role, turnstileToken);
    await setStoredAuth(res.token, res.user);
    setUser(res.user);
  };

  const signInWithAegis = async (payload: {
    code: string;
    codeVerifier: string;
    redirectUri: string;
    role?: 'reader' | 'author';
  }) => {
    const res = await authApi.aegisLogin(payload);
    if (res.token && res.user) {
      await setStoredAuth(res.token, res.user);
      setUser(res.user);
    }
    return res;
  };

  const completeAegisSignup = async (tempToken: string, role: 'reader' | 'author') => {
    const res = await authApi.aegisCompleteSignup(tempToken, role);
    await setStoredAuth(res.token, res.user);
    setUser(res.user);
  };

  const signOut = async () => {
    await clearStoredAuth();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        signIn,
        signUp,
        signInWithAegis,
        completeAegisSignup,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

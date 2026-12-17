'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  bookbridgeApi,
  clearStoredTokens,
  getStoredTokens,
  setStoredTokens,
} from '@/lib/api-client';
import type { AuthResponse, PrivateUserProfile } from '@/lib/types';

interface AuthContextValue {
  user: PrivateUserProfile | null;
  isLoading: boolean;
  refreshProfile: () => Promise<void>;
  applyAuthResponse: (res: AuthResponse) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PrivateUserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    const { accessToken } = getStoredTokens();
    if (!accessToken) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    try {
      const profile = await bookbridgeApi.getMyProfile();
      setUser(profile);
    } catch {
      clearStoredTokens();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const { accessToken } = getStoredTokens();
    if (!accessToken) {
      Promise.resolve().then(() => {
        if (active) {
          setUser(null);
          setIsLoading(false);
        }
      });
      return () => {
        active = false;
      };
    }

    bookbridgeApi
      .getMyProfile()
      .then((profile) => {
        if (active) setUser(profile);
      })
      .catch(() => {
        clearStoredTokens();
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const applyAuthResponse = useCallback(
    async (res: AuthResponse) => {
      setStoredTokens(res.accessToken, res.refreshToken);
      await refreshProfile();
    },
    [refreshProfile],
  );

  const logout = useCallback(async () => {
    const { refreshToken } = getStoredTokens();
    if (refreshToken) {
      await bookbridgeApi.logout(refreshToken).catch(() => undefined);
    }
    clearStoredTokens();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, refreshProfile, applyAuthResponse, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

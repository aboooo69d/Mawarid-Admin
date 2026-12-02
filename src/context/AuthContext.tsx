import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { authApi, isAdminUser } from '@/api/auth.api';
import { AUTH_EXPIRED_EVENT, AUTH_FORBIDDEN_EVENT } from '@/api/client';
import type { ApiError, UserDetailResponse } from '@/types/api';

interface AuthContextType {
  user: UserDetailResponse | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (phone: string, password: string, turnstileToken?: string) => Promise<UserDetailResponse>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<UserDetailResponse | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const inflightMeRef = useRef<Promise<UserDetailResponse | null> | null>(null);

  const refreshSession = useCallback(async (): Promise<UserDetailResponse | null> => {
    if (inflightMeRef.current) {
      return inflightMeRef.current;
    }

    const promise = (async () => {
      try {
        const currentUser = await authApi.me();
        if (!isAdminUser(currentUser)) {
          setUser(null);
          return null;
        }
        setUser(currentUser);
        return currentUser;
      } catch {
        setUser(null);
        return null;
      } finally {
        inflightMeRef.current = null;
      }
    })();

    inflightMeRef.current = promise;
    return promise;
  }, []);

  useEffect(() => {
    let mounted = true;
    refreshSession().finally(() => {
      if (mounted) {
        setIsLoading(false);
      }
    });

    const clearSession = () => {
      setUser(null);
    };

    window.addEventListener(AUTH_EXPIRED_EVENT, clearSession);
    window.addEventListener(AUTH_FORBIDDEN_EVENT, clearSession);
    return () => {
      mounted = false;
      window.removeEventListener(AUTH_EXPIRED_EVENT, clearSession);
      window.removeEventListener(AUTH_FORBIDDEN_EVENT, clearSession);
    };
  }, [refreshSession]);

  const login = useCallback(
    async (
      phone: string,
      password: string,
      turnstileToken?: string,
    ): Promise<UserDetailResponse> => {
      const verifiedAdmin = await authApi.login({ phone, password, turnstileToken });
      if (!isAdminUser(verifiedAdmin)) {
        setUser(null);
        const err: ApiError = {
          status: 403,
          code: 1107,
          message: 'غير مصرح لك بدخول لوحة التحكم — الحساب ليس مسؤول نظام (Admin)',
        };
        throw err;
      }
      setUser(verifiedAdmin);
      return verifiedAdmin;
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Ignore network/session error on logout
    } finally {
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: isAdminUser(user),
        login,
        logout,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

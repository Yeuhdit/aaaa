import { createContext, useContext, useCallback, useEffect, useMemo, useState, ReactNode } from 'react';
import { authApi } from '@/services/authApi';
import { setUnauthorizedHandler } from '@/services/apiClient';
import type { UserDto } from '@/types/api';

interface AuthContextValue {
  user: UserDto | null;
  loading: boolean;
  login: (phone: string) => Promise<UserDto>;
  register: (name: string, phone: string) => Promise<UserDto>;
  adminLogin: (email: string, password: string) => Promise<UserDto>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserDto | null>(null);
  const [loading, setLoading] = useState(true);

  // Auto-restore session on first load
  useEffect(() => {
    const restore = async () => {
      const token = localStorage.getItem('alp_token');
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const me = await authApi.me();
        setUser(me);
      } catch {
        authApi.logout();
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    restore();
  }, []);

  // Auto-logout on any 401 from the API client
  useEffect(() => {
    setUnauthorizedHandler(() => {
      authApi.logout();
      setUser(null);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  const login = useCallback(async (phone: string) => {
    const res = await authApi.login(phone);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async (name: string, phone: string) => {
    const res = await authApi.register(name, phone);
    setUser(res.user);
    return res.user;
  }, []);

  const adminLogin = useCallback(async (email: string, password: string) => {
    const res = await authApi.adminLogin(email, password);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(() => {
    authApi.logout();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, adminLogin, logout }),
    [user, loading, login, register, adminLogin, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

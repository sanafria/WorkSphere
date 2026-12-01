import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, setToken, setUnauthorizedHandler } from './api';
import { storage } from './utils/storage';

export type Role = 'admin' | 'hod' | 'faculty' | 'student';
export type User = { user_id: number; identifier: string; name: string; email: string; role: Role };

type AuthCtx = {
  user: User | null;
  ready: boolean;
  login: (identifier: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
};

const Ctx = createContext<AuthCtx>({} as AuthCtx);
const KEY = 'ws_session';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const qc = useQueryClient();

  const logout = useCallback(async () => {
    api('/auth/logout', { method: 'POST' }).catch(() => {});
    setToken(null);
    setUser(null);
    qc.clear();
    await storage.removeItem(KEY);
  }, [qc]);

  useEffect(() => {
    setUnauthorizedHandler(() => { logout(); });
    storage.getItem(KEY).then((raw) => {
      if (raw) {
        const s = JSON.parse(raw);
        setToken(s.token);
        setUser(s.user);
      }
      setReady(true);
    });
  }, [logout]);

  const login = async (identifier: string, password: string) => {
    const res = await api<any>('/auth/login', { method: 'POST', body: { identifier, password } });
    const u: User = { ...res.user, role: (res.user?.role || res.role) as Role };
    setToken(res.token);
    await storage.setItem(KEY, JSON.stringify({ token: res.token, user: u }));
    setUser(u);
    return u;
  };

  return <Ctx.Provider value={{ user, ready, login, logout }}>{ready ? children : null}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);

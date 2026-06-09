'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { UserRole } from '@/lib/types';

/**
 * Contexto de rol (OPERATOR / TECHNICIAN). No es autenticación real: modela el
 * permiso que la UI envía al Controller vía la cabecera `x-user-role`, que es
 * quien autoriza las acciones reservadas. Persiste la elección en localStorage.
 */
interface RoleContextValue {
  role: UserRole;
  setRole: (role: UserRole) => void;
  isTechnician: boolean;
}

const RoleContext = createContext<RoleContextValue | null>(null);
const STORAGE_KEY = 'vn-role';

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [role, setRoleState] = useState<UserRole>('OPERATOR');

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'OPERATOR' || saved === 'TECHNICIAN') setRoleState(saved);
  }, []);

  const setRole = useCallback((next: UserRole) => {
    setRoleState(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  }, []);

  return (
    <RoleContext.Provider value={{ role, setRole, isTechnician: role === 'TECHNICIAN' }}>
      {children}
    </RoleContext.Provider>
  );
}

export function useRole(): RoleContextValue {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error('useRole debe usarse dentro de <RoleProvider>');
  return ctx;
}

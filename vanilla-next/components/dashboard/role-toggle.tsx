'use client';

import { ShieldCheck, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRole } from '@/hooks/use-role';

/**
 * Selector de rol (OPERATOR / TECHNICIAN). El rol elegido viaja al Controller en
 * la cabecera `x-user-role` y habilita las acciones reservadas (calibración,
 * override manual, salto de fase). No es seguridad real — es una demostración
 * de autorización por rol.
 */
export function RoleToggle() {
  const { role, setRole } = useRole();

  return (
    <div className="inline-flex items-center gap-1 rounded-lg bg-muted p-1">
      <Button
        size="sm"
        variant={role === 'OPERATOR' ? 'default' : 'ghost'}
        onClick={() => setRole('OPERATOR')}
        aria-pressed={role === 'OPERATOR'}
      >
        <User /> Operador
      </Button>
      <Button
        size="sm"
        variant={role === 'TECHNICIAN' ? 'default' : 'ghost'}
        onClick={() => setRole('TECHNICIAN')}
        aria-pressed={role === 'TECHNICIAN'}
      >
        <ShieldCheck /> Técnico
      </Button>
    </div>
  );
}

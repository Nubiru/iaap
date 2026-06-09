'use client';

import { Play, RotateCcw, Square } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { SimulationCommand, SimulationState } from '@/lib/types';

interface ControlBarProps {
  state: SimulationState;
  connection: 'connecting' | 'open' | 'closed';
  dispatch: (command: SimulationCommand) => Promise<boolean>;
}

/**
 * Barra de control principal: arranca / detiene / reinicia la corrida (acciones
 * de OPERATOR) y muestra el estado de la conexión en tiempo real (SSE) y la
 * corrida activa.
 */
export function ControlBar({ state, connection, dispatch }: ControlBarProps) {
  const running = state.isRunning;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button onClick={() => dispatch({ action: 'start' })} disabled={running}>
        <Play /> Iniciar
      </Button>
      <Button
        variant="destructive"
        onClick={() => dispatch({ action: 'stop' })}
        disabled={!running}
      >
        <Square /> Detener
      </Button>
      <Button variant="outline" onClick={() => dispatch({ action: 'reset' })}>
        <RotateCcw /> Reiniciar
      </Button>

      <div className="ml-auto flex items-center gap-2">
        <Badge variant={running ? 'success' : 'secondary'}>
          {running ? 'En ejecución' : 'Detenido'}
        </Badge>
        <ConnectionBadge connection={connection} />
        {state.runId && (
          <Badge variant="outline" className="font-mono">
            run {state.runId.slice(0, 8)}
          </Badge>
        )}
      </div>
    </div>
  );
}

function ConnectionBadge({ connection }: { connection: ControlBarProps['connection'] }) {
  const map = {
    open: { label: 'En vivo (SSE)', variant: 'success' as const },
    connecting: { label: 'Reconectando…', variant: 'warning' as const },
    closed: { label: 'Sin conexión', variant: 'destructive' as const },
  };
  const { label, variant } = map[connection];
  return (
    <Badge variant={variant}>
      <span className="mr-1 inline-block size-1.5 rounded-full bg-current" />
      {label}
    </Badge>
  );
}

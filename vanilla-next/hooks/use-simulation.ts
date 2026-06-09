'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, fetchState, sendCommand } from '@/lib/api/client';
import type { SimulationCommand, SimulationState } from '@/lib/types';
import { useRole } from './use-role';

type Connection = 'connecting' | 'open' | 'closed';

interface UseSimulationResult {
  state: SimulationState | null;
  connection: Connection;
  error: string | null;
  /** Despacha un comando al Controller con el rol actual; devuelve si tuvo éxito. */
  dispatch: (command: SimulationCommand) => Promise<boolean>;
  clearError: () => void;
}

/**
 * Hook de la View que consume el Observer del servidor.
 *
 * Se suscribe al stream SSE (`/api/simulation/stream`): cada vez que el
 * `SimulationManager` (Subject) hace `notify()` en el servidor, llega un nuevo
 * estado y la UI se re-renderiza en tiempo real. Si el SSE no está disponible,
 * cae a un *polling* de respaldo. `dispatch` envía comandos al Controller.
 */
export function useSimulation(): UseSimulationResult {
  const { role } = useRole();
  const [state, setState] = useState<SimulationState | null>(null);
  const [connection, setConnection] = useState<Connection>('connecting');
  const [error, setError] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    let source: EventSource | null = null;
    let closed = false;

    const startPolling = () => {
      if (pollRef.current) return;
      pollRef.current = setInterval(() => {
        fetchState()
          .then(setState)
          .catch(() => {});
      }, 1000);
    };
    const stopPolling = () => {
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };

    try {
      source = new EventSource('/api/simulation/stream');
      source.onopen = () => {
        setConnection('open');
        stopPolling();
      };
      source.onmessage = (ev) => {
        try {
          setState(JSON.parse(ev.data) as SimulationState);
        } catch {
          // Mensaje malformado; ignorar.
        }
      };
      source.onerror = () => {
        // El navegador reintenta el SSE solo; mientras tanto, polling de respaldo.
        setConnection('connecting');
        startPolling();
      };
    } catch {
      setConnection('closed');
      startPolling();
    }

    return () => {
      closed = true;
      source?.close();
      stopPolling();
      void closed;
    };
  }, []);

  const dispatch = useCallback(
    async (command: SimulationCommand): Promise<boolean> => {
      try {
        const next = await sendCommand(command, role);
        setState(next);
        setError(null);
        return true;
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : 'Error desconocido',
        );
        return false;
      }
    },
    [role],
  );

  const clearError = useCallback(() => setError(null), []);

  return { state, connection, error, dispatch, clearError };
}

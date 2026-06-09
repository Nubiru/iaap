'use client';

import { useEffect, useState } from 'react';
import { fetchTelemetry } from '@/lib/api/client';
import type { TelemetryEntry } from '@/lib/types';

/**
 * Lee el historial de telemetría desde el Repository (vía `/api/telemetry`).
 * Se refresca cuando cambia `tick` (p. ej. `elapsedSeconds` del estado en vivo),
 * de modo que la tabla y la gráfica siguen al motor sin un intervalo propio.
 */
export function useTelemetry(tick: number, limit = 60): TelemetryEntry[] {
  const [entries, setEntries] = useState<TelemetryEntry[]>([]);

  // `tick` no se referencia dentro del efecto: es el disparador de refresco —
  // cada vez que avanza el reloj de la simulación re-leemos el historial.
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick es un trigger intencional
  useEffect(() => {
    let cancelled = false;
    fetchTelemetry(limit)
      .then((rows) => {
        if (!cancelled) setEntries(rows);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [tick, limit]);

  return entries;
}

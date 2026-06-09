import type { SimulationCommand, SimulationState, TelemetryEntry, UserRole } from '@/lib/types';

/**
 * Cliente HTTP de la View hacia el Controller (MVC). Centraliza el acceso a las
 * rutas `/api/*` para que los componentes no construyan `fetch` a mano y el
 * contrato quede tipado en un solo lugar.
 */

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function readError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string };
    return data.error ?? `Error ${res.status}`;
  } catch {
    return `Error ${res.status}`;
  }
}

/** GET /api/simulation → snapshot del estado actual. */
export async function fetchState(): Promise<SimulationState> {
  const res = await fetch('/api/simulation', { cache: 'no-store' });
  if (!res.ok) throw new ApiError(await readError(res), res.status);
  return res.json();
}

/** POST /api/simulation → despacha un comando con el rol del usuario en cabecera. */
export async function sendCommand(
  command: SimulationCommand,
  role: UserRole,
): Promise<SimulationState> {
  const res = await fetch('/api/simulation', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-user-role': role },
    body: JSON.stringify(command),
  });
  if (!res.ok) throw new ApiError(await readError(res), res.status);
  return res.json();
}

/** GET /api/telemetry?limit=N → historial reciente. */
export async function fetchTelemetry(limit = 50): Promise<TelemetryEntry[]> {
  const res = await fetch(`/api/telemetry?limit=${limit}`, { cache: 'no-store' });
  if (!res.ok) throw new ApiError(await readError(res), res.status);
  const data = (await res.json()) as { entries: TelemetryEntry[] };
  return data.entries;
}

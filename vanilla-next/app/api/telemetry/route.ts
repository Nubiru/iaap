import { getSimulationManager } from '@/lib/simulation-manager';

export const runtime = 'nodejs';

/**
 * Controller HTTP del historial de telemetría. (MVC: Controller)
 * GET /api/telemetry?limit=50 → entradas recientes desde el repositorio.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const raw = Number(searchParams.get('limit') ?? '50');
  const limit = Number.isFinite(raw) ? Math.min(Math.max(1, Math.trunc(raw)), 200) : 50;

  const manager = getSimulationManager();
  const entries = await manager.getRecentTelemetry(limit);
  return Response.json({ entries });
}

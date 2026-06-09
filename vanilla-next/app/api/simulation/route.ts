import { simulationCommandSchema, TECHNICIAN_ACTIONS } from '@/lib/api/simulation-commands';
import { getSimulationManager } from '@/lib/simulation-manager';

// better-sqlite3 requiere el runtime de Node.js (no edge).
export const runtime = 'nodejs';

/**
 * Controller HTTP de la simulación. (MVC: Controller)
 *
 * GET  → devuelve el estado actual (snapshot para la View).
 * POST → recibe un comando validado (Zod), lo despacha al `SimulationManager`
 *        (Service/Model) y devuelve el estado actualizado.
 */
export async function GET() {
  const manager = getSimulationManager();
  return Response.json(manager.getState());
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Cuerpo JSON inválido' }, { status: 400 });
  }

  const parsed = simulationCommandSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: 'Comando inválido', issues: parsed.error.issues },
      { status: 400 },
    );
  }
  const command = parsed.data;

  // Autorización por rol (sin auth real: rol enviado por la UI vía header).
  const role = req.headers.get('x-user-role') ?? 'OPERATOR';
  if (TECHNICIAN_ACTIONS.has(command.action) && role !== 'TECHNICIAN') {
    return Response.json({ error: 'Acción reservada al rol TECHNICIAN' }, { status: 403 });
  }

  const manager = getSimulationManager();
  switch (command.action) {
    case 'start':
      await manager.start();
      break;
    case 'stop':
      await manager.stop();
      break;
    case 'reset':
      await manager.reset();
      break;
    case 'jumpToPhase':
      manager.jumpToPhase(command.index);
      break;
    case 'calibrate':
      manager.calibrate(command.sensor, command.offset);
      break;
    case 'setManualOverride':
      manager.setManualOverride(command.state);
      break;
    case 'setEnvironment':
      manager.setEnvironment({
        exteriorTemp: command.exteriorTemp,
        exteriorHumidity: command.exteriorHumidity,
      });
      break;
  }

  return Response.json(manager.getState());
}

import { SimulationManager } from '@/application';
import { PrismaRunRepository, PrismaTelemetryRepository } from '@/infrastructure/persistence';

/**
 * Accesor Singleton del motor de simulación del servidor. (Singleton Pattern)
 *
 * Este es el composition root del lado servidor: cablea el `SimulationManager`
 * (capa de aplicación, que solo conoce abstracciones) con los repositorios
 * concretos de Prisma (infraestructura). Se cachea en `globalThis` para que la
 * MISMA instancia —y por tanto el mismo estado de simulación— se comparta entre
 * todas las route handlers y sobreviva al hot-reload de Next en desarrollo.
 *
 * Nota de despliegue: esto asume un proceso Node persistente (`next dev`,
 * `next start`, contenedor). En un entorno serverless puro cada invocación es un
 * proceso aislado; ahí habría que mover el reloj a un cron y persistir el estado.
 */
const globalForSim = globalThis as unknown as { simManager?: SimulationManager };

export function getSimulationManager(): SimulationManager {
  if (!globalForSim.simManager) {
    globalForSim.simManager = new SimulationManager(
      new PrismaTelemetryRepository(),
      new PrismaRunRepository(),
    );
  }
  return globalForSim.simManager;
}

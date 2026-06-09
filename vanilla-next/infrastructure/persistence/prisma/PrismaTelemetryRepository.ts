import type { ITelemetryRepository, TelemetryEntry } from '@/domain';
import type { PrismaClient } from '@/lib/generated/prisma/client';
import { prisma } from './client';
import { telemetryToDomain } from './mappers';

/**
 * Implementación con Prisma/SQLite de `ITelemetryRepository`. (Repository Pattern)
 *
 * Intercambiable con `InMemoryTelemetryRepository` (LSP/DIP): el controlador
 * depende solo del contrato `ITelemetryRepository`, no de esta clase. Recibe el
 * cliente por inyección (DI), con el Singleton `prisma` como valor por defecto.
 */
export class PrismaTelemetryRepository implements ITelemetryRepository {
  private readonly db: PrismaClient;
  private runId: string | null;

  constructor(db: PrismaClient = prisma, runId: string | null = null) {
    this.db = db;
    this.runId = runId;
  }

  /** Asocia las próximas escrituras a una corrida de producción. */
  public setRun(runId: string | null): void {
    this.runId = runId;
  }

  public async save(entry: TelemetryEntry): Promise<void> {
    await this.db.telemetryEntry.create({
      data: {
        timestamp: new Date(entry.timestamp),
        level: entry.level,
        phase: entry.phase,
        message: entry.message,
        interiorTemp: entry.interiorTemp,
        exteriorTemp: entry.exteriorTemp,
        humidity: entry.humidity,
        heaterStatus: entry.heaterStatus,
        runId: this.runId,
      },
    });
  }

  public async findRecent(limit = 50): Promise<TelemetryEntry[]> {
    const rows = await this.db.telemetryEntry.findMany({
      orderBy: { timestamp: 'desc' },
      take: limit,
    });
    return rows.map(telemetryToDomain);
  }

  public async clear(): Promise<void> {
    await this.db.telemetryEntry.deleteMany();
  }
}

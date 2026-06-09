import type { ITelemetryRepository, TelemetryEntry } from '@/domain';

/**
 * Implementación en memoria de `ITelemetryRepository`. (Repository Pattern)
 *
 * Útil para tests del dominio y para desarrollo sin base de datos. La variante
 * persistente con Prisma/SQLite se agrega en la Fase 3; al implementar ambas la
 * misma interfaz, son intercambiables (LSP/DIP).
 */
export class InMemoryTelemetryRepository implements ITelemetryRepository {
  private entries: TelemetryEntry[] = [];
  private readonly maxEntries: number;

  constructor(maxEntries = 500) {
    this.maxEntries = maxEntries;
  }

  public async save(entry: TelemetryEntry): Promise<void> {
    this.entries.unshift(entry); // el más reciente primero
    if (this.entries.length > this.maxEntries) {
      this.entries.length = this.maxEntries;
    }
  }

  public async findRecent(limit = 50): Promise<TelemetryEntry[]> {
    return this.entries.slice(0, limit);
  }

  public async clear(): Promise<void> {
    this.entries = [];
  }

  /** Sin noción de corrida en memoria: no-op. */
  public setRun(): void {}
}

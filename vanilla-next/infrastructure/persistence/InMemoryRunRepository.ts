import type { IRunRepository, ProductionRun } from '@/domain';

/**
 * Implementación en memoria de `IRunRepository`. (Repository Pattern)
 * Para tests y desarrollo sin base de datos.
 */
export class InMemoryRunRepository implements IRunRepository {
  private runs = new Map<string, ProductionRun>();
  private seq = 0;

  public async create(run: Omit<ProductionRun, 'id'>): Promise<ProductionRun> {
    const id = `run_${++this.seq}`;
    const created: ProductionRun = { id, ...run };
    this.runs.set(id, created);
    return created;
  }

  public async update(id: string, patch: Partial<ProductionRun>): Promise<ProductionRun> {
    const current = this.runs.get(id);
    if (!current) {
      throw new Error(`Corrida no encontrada: ${id}`);
    }
    const updated: ProductionRun = { ...current, ...patch };
    this.runs.set(id, updated);
    return updated;
  }

  public async findById(id: string): Promise<ProductionRun | null> {
    return this.runs.get(id) ?? null;
  }

  public async findActive(): Promise<ProductionRun | null> {
    for (const run of this.runs.values()) {
      if (run.status === 'RUNNING') return run;
    }
    return null;
  }
}

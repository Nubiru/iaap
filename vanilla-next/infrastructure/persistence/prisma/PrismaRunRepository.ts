import type { IRunRepository, ProductionRun } from '@/domain';
import type { PrismaClient } from '@/lib/generated/prisma/client';
import { prisma } from './client';
import { runToDomain } from './mappers';

/**
 * Implementación con Prisma/SQLite de `IRunRepository`. (Repository Pattern)
 * Gestiona la persistencia de las corridas de producción (ciclos de curado).
 */
export class PrismaRunRepository implements IRunRepository {
  private readonly db: PrismaClient;

  constructor(db: PrismaClient = prisma) {
    this.db = db;
  }

  public async create(run: Omit<ProductionRun, 'id'>): Promise<ProductionRun> {
    const row = await this.db.run.create({
      data: {
        startedAt: new Date(run.startedAt),
        finishedAt: run.finishedAt ? new Date(run.finishedAt) : null,
        status: run.status,
      },
    });
    return runToDomain(row);
  }

  public async update(id: string, patch: Partial<ProductionRun>): Promise<ProductionRun> {
    const row = await this.db.run.update({
      where: { id },
      data: {
        ...(patch.startedAt !== undefined ? { startedAt: new Date(patch.startedAt) } : {}),
        ...(patch.finishedAt !== undefined
          ? { finishedAt: patch.finishedAt ? new Date(patch.finishedAt) : null }
          : {}),
        ...(patch.status !== undefined ? { status: patch.status } : {}),
      },
    });
    return runToDomain(row);
  }

  public async findById(id: string): Promise<ProductionRun | null> {
    const row = await this.db.run.findUnique({ where: { id } });
    return row ? runToDomain(row) : null;
  }

  public async findActive(): Promise<ProductionRun | null> {
    const row = await this.db.run.findFirst({
      where: { status: 'RUNNING' },
      orderBy: { startedAt: 'desc' },
    });
    return row ? runToDomain(row) : null;
  }
}

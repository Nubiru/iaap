import { runToDomain, telemetryToDomain } from '@/infrastructure/persistence/prisma/mappers';
import type { RunModel, TelemetryEntryModel } from '@/lib/generated/prisma/models';

describe('Prisma mappers (ORM → Dominio)', () => {
  it('telemetryToDomain convierte Date → string ISO y omite columnas internas', () => {
    const ts = new Date('2026-06-02T10:00:00.000Z');
    const row = {
      id: 't1',
      timestamp: ts,
      level: 'INFO',
      phase: 'Escaldado (Blanching)',
      message: 'Telemetría',
      interiorTemp: 66,
      exteriorTemp: 22,
      humidity: 90,
      heaterStatus: true,
      runId: 'r1',
      createdAt: ts,
    } as TelemetryEntryModel;

    const entry = telemetryToDomain(row);

    expect(entry.timestamp).toBe('2026-06-02T10:00:00.000Z');
    expect(entry.level).toBe('INFO');
    expect(entry.interiorTemp).toBe(66);
    expect(entry.heaterStatus).toBe(true);
    // El dominio no expone columnas del ORM (id, runId, createdAt).
    expect(entry).not.toHaveProperty('id');
    expect(entry).not.toHaveProperty('runId');
  });

  it('runToDomain convierte una corrida con finishedAt nulo', () => {
    const start = new Date('2026-06-02T10:00:00.000Z');
    const row = {
      id: 'r1',
      startedAt: start,
      finishedAt: null,
      status: 'RUNNING',
      createdAt: start,
    } as RunModel;

    const run = runToDomain(row);

    expect(run).toEqual({
      id: 'r1',
      startedAt: '2026-06-02T10:00:00.000Z',
      finishedAt: null,
      status: 'RUNNING',
    });
  });

  it('runToDomain convierte finishedAt cuando existe', () => {
    const start = new Date('2026-06-02T10:00:00.000Z');
    const end = new Date('2026-06-02T11:00:00.000Z');
    const row = {
      id: 'r2',
      startedAt: start,
      finishedAt: end,
      status: 'COMPLETED',
      createdAt: start,
    } as RunModel;

    const run = runToDomain(row);

    expect(run.finishedAt).toBe('2026-06-02T11:00:00.000Z');
    expect(run.status).toBe('COMPLETED');
  });
});

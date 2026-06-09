import type { ProductionRun, TelemetryEntry, TelemetryLevel } from '@/domain';
import type { RunModel, TelemetryEntryModel } from '@/lib/generated/prisma/models';

/**
 * Mappers entre las filas de Prisma (ORM) y las entidades del Dominio.
 *
 * Aíslan al dominio de los detalles del ORM (p. ej. Prisma usa `Date`, el
 * dominio usa `string` ISO). Son funciones puras y testeables sin base de datos.
 */

export function telemetryToDomain(row: TelemetryEntryModel): TelemetryEntry {
  return {
    timestamp: row.timestamp.toISOString(),
    level: row.level as TelemetryLevel,
    phase: row.phase,
    message: row.message,
    interiorTemp: row.interiorTemp,
    exteriorTemp: row.exteriorTemp,
    humidity: row.humidity,
    heaterStatus: row.heaterStatus,
  };
}

export function runToDomain(row: RunModel): ProductionRun {
  return {
    id: row.id,
    startedAt: row.startedAt.toISOString(),
    finishedAt: row.finishedAt ? row.finishedAt.toISOString() : null,
    status: row.status as ProductionRun['status'],
  };
}

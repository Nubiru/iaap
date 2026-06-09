/**
 * Tipos compartidos del lado de la View. Son re-exports *solo de tipos*
 * (`export type`) desde las capas domain/application: el compilador los borra,
 * así que el cliente nunca empaqueta código de servidor — solo el contrato.
 */
export type { PhaseInfo, SensorKey, SimulationState } from '@/application/SimulationManager';
export type { Range } from '@/domain/shared/Range';
export type { TelemetryEntry, TelemetryLevel } from '@/domain/shared/telemetry';
export type { UserRole } from '@/domain/shared/user';
export type { SimulationCommand } from '@/lib/api/simulation-commands';

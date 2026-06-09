/**
 * Contratos del Dominio (interfaces) del Sistema de Producción de Vainilla.
 *
 * Cumplen los principios SOLID:
 * - ISP: interfaces pequeñas, enfocadas y cohesivas.
 * - DIP: las clases de alto nivel dependen de estas abstracciones, no de
 *   implementaciones concretas.
 */
import type { Range } from './shared/Range';
import type { TelemetryEntry } from './shared/telemetry';

/**
 * Sensor genérico. (ISP)
 * Lee su valor actual, devuelve su nombre y se puede calibrar.
 */
export interface ISensor<T = number> {
  read(): T;
  getName(): string;
  calibrate(offset: number): void;
  getOffset(): number;
}

/**
 * Actuador (relé, motor, etc.). (ISP)
 */
export interface IActuator {
  turnOn(): void;
  turnOff(): void;
  isOn(): boolean;
  getName(): string;
}

/**
 * Contexto de ejecución pasado a cada fase para evitar acoplamientos. (ISP)
 */
export interface IProcessContext {
  interiorTemp: number;
  exteriorTemp: number;
  humidity: number;
  setHeating(active: boolean): void;
}

/**
 * Fase de procesamiento (patrón State). (OCP)
 * Cada etapa (Escaldado, Sudado, Secado, Afinado) implementa esta interfaz.
 */
export interface IProcessingPhase {
  name: string;
  targetTempRange: Range;
  targetHumidityRange: Range;
  durationSeconds: number;
  execute(context: IProcessContext): void;
}

/**
 * Repositorio de telemetría. (Repository Pattern + DIP)
 * Reemplaza al antiguo `IDataLogger` (localStorage) y al `IWiFiClient`.
 * La implementación concreta (Prisma/SQLite) vive en `infrastructure/`.
 */
export interface ITelemetryRepository {
  save(entry: TelemetryEntry): Promise<void>;
  findRecent(limit?: number): Promise<TelemetryEntry[]>;
  clear(): Promise<void>;
  /**
   * Asocia las próximas escrituras a una corrida de producción (o `null` para
   * desasociar). Implementaciones sin noción de corrida pueden ignorarlo.
   */
  setRun(runId: string | null): void;
}

/**
 * Una corrida de producción (ciclo completo de curado).
 */
export interface ProductionRun {
  id: string;
  startedAt: string;
  finishedAt: string | null;
  status: 'RUNNING' | 'STOPPED' | 'COMPLETED';
}

/**
 * Repositorio de corridas de producción. (Repository Pattern + DIP)
 * Contrato declarado en el dominio; implementado en `infrastructure/` (Fase 3).
 */
export interface IRunRepository {
  create(run: Omit<ProductionRun, 'id'>): Promise<ProductionRun>;
  update(id: string, patch: Partial<ProductionRun>): Promise<ProductionRun>;
  findById(id: string): Promise<ProductionRun | null>;
  findActive(): Promise<ProductionRun | null>;
}

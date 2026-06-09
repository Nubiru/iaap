import type { IRunRepository, ITelemetryRepository, Range, TelemetryEntry } from '@/domain';
import { HeatingResistanceRelay, Subject } from '@/domain';
import { ClimateSimulator } from './ClimateSimulator';
import { createSimulationGraph, type SimulationGraph } from './composition-root';
import { SimulationConfig } from './SimulationConfig';

export type SensorKey = 'interior' | 'humidity';

export interface PhaseInfo {
  index: number;
  name: string;
  targetTempRange: Range;
  targetHumidityRange: Range;
  durationSeconds: number;
}

/** Snapshot inmutable del estado del sistema para la UI (View). */
export interface SimulationState {
  isRunning: boolean;
  activePhaseIndex: number;
  elapsedSeconds: number;
  phases: PhaseInfo[];
  readings: { interiorTemp: number; exteriorTemp: number; humidity: number };
  heater: { name: string; on: boolean; manualOverride: boolean };
  environment: { exteriorTemp: number; exteriorHumidity: number };
  offsets: { interior: number; humidity: number };
  runId: string | null;
}

/**
 * Motor de simulación server-authoritative. (Singleton + Observer + DI)
 *
 * Es el dueño del estado vivo del sistema en el servidor: mantiene el grafo de
 * objetos (controlador, sensores, actuador), avanza el reloj, corre el simulador
 * climático, persiste la telemetría y gestiona el ciclo de vida de la corrida.
 *
 * Hereda de `Subject`: emite a sus observadores (p. ej. el endpoint SSE) cada
 * vez que cambia el estado, para enviar actualizaciones en tiempo real a la UI.
 *
 * Recibe los repositorios por inyección (DI), por lo que es testeable con
 * implementaciones en memoria. El acceso como Singleton del servidor vive en
 * `lib/simulation-manager.ts`.
 */
export class SimulationManager extends Subject {
  private readonly graph: SimulationGraph;
  private readonly climate: ClimateSimulator;
  private readonly telemetryRepo: ITelemetryRepository;
  private readonly runRepo: IRunRepository;
  private readonly config: SimulationConfig;

  private timer: ReturnType<typeof setInterval> | null = null;
  private currentRunId: string | null = null;
  private exteriorHumidity = 60.0;

  constructor(
    telemetryRepo: ITelemetryRepository,
    runRepo: IRunRepository,
    config: SimulationConfig = SimulationConfig.getInstance(),
  ) {
    super();
    this.telemetryRepo = telemetryRepo;
    this.runRepo = runRepo;
    this.config = config;
    this.graph = createSimulationGraph(telemetryRepo, config);
    this.climate = new ClimateSimulator(
      this.graph.sensors.interior,
      this.graph.sensors.humidity,
      this.graph.sensors.exterior,
      this.graph.heater,
    );
  }

  // --- CONTROL ---

  /**
   * Arranca el ciclo. Crea una corrida de producción y (por defecto) lanza el
   * reloj automático. `autoTick: false` permite que otro driver (o un test)
   * controle los ticks manualmente vía `tick()`.
   */
  public async start(options: { autoTick?: boolean } = {}): Promise<void> {
    if (this.graph.controller.isSystemRunning()) return;

    const run = await this.runRepo.create({
      startedAt: new Date().toISOString(),
      finishedAt: null,
      status: 'RUNNING',
    });
    this.currentRunId = run.id;
    this.telemetryRepo.setRun(run.id);

    this.graph.controller.start();

    if (options.autoTick !== false) {
      this.startTimer();
    }
    this.notify();
  }

  public async stop(): Promise<void> {
    this.graph.controller.stop();
    this.clearTimer();
    await this.finalizeRun('STOPPED');
    this.notify();
  }

  public async reset(): Promise<void> {
    this.graph.controller.reset();
    this.clearTimer();
    await this.finalizeRun('STOPPED');
    this.notify();
  }

  /** Avanza la simulación un paso: física + lazo de control + persistencia. */
  public tick(): void {
    this.climate.step(this.graph.controller.getActivePhase().name, this.exteriorHumidity);
    this.graph.controller.tick();

    // El controlador se detiene solo al completar la última fase.
    if (!this.graph.controller.isSystemRunning() && this.timer !== null) {
      this.clearTimer();
      void this.finalizeRun('COMPLETED');
    }
    this.notify();
  }

  public jumpToPhase(index: number): void {
    this.graph.controller.jumpToPhase(index);
    this.notify();
  }

  public calibrate(sensor: SensorKey, offset: number): void {
    this.graph.sensors[sensor].calibrate(offset);
    this.notify();
  }

  public setManualOverride(state: boolean | null): void {
    if (this.graph.heater instanceof HeatingResistanceRelay) {
      this.graph.heater.setManualOverride(state);
    }
    this.notify();
  }

  public setEnvironment(env: { exteriorTemp?: number; exteriorHumidity?: number }): void {
    if (env.exteriorTemp !== undefined) {
      this.graph.sensors.exterior.setRawValue(env.exteriorTemp);
    }
    if (env.exteriorHumidity !== undefined) {
      this.exteriorHumidity = env.exteriorHumidity;
    }
    this.notify();
  }

  // --- LECTURA ---

  public getState(): SimulationState {
    const controller = this.graph.controller;
    const { interior, exterior, humidity } = this.graph.sensors;
    const heater = this.graph.heater;

    return {
      isRunning: controller.isSystemRunning(),
      activePhaseIndex: controller.getActivePhaseIndex(),
      elapsedSeconds: controller.getElapsedSeconds(),
      phases: controller.getSequence().map((phase, index) => ({
        index,
        name: phase.name,
        targetTempRange: phase.targetTempRange,
        targetHumidityRange: phase.targetHumidityRange,
        durationSeconds: phase.durationSeconds,
      })),
      readings: {
        interiorTemp: interior.read(),
        exteriorTemp: exterior.read(),
        humidity: humidity.read(),
      },
      heater: {
        name: heater.getName(),
        on: heater.isOn(),
        manualOverride:
          heater instanceof HeatingResistanceRelay ? heater.isManualOverride() : false,
      },
      environment: {
        exteriorTemp: exterior.read(),
        exteriorHumidity: this.exteriorHumidity,
      },
      offsets: {
        interior: interior.getOffset(),
        humidity: humidity.getOffset(),
      },
      runId: this.currentRunId,
    };
  }

  public getRecentTelemetry(limit = 50): Promise<TelemetryEntry[]> {
    return this.telemetryRepo.findRecent(limit);
  }

  /** Detiene el reloj y libera recursos (tests / apagado). */
  public dispose(): void {
    this.clearTimer();
  }

  // --- INTERNOS ---

  private startTimer(): void {
    if (this.timer !== null) return;
    this.timer = setInterval(() => this.tick(), this.config.tickIntervalMs);
    // No bloquear el cierre del proceso por el intervalo (Node).
    (this.timer as unknown as { unref?: () => void }).unref?.();
  }

  private clearTimer(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private async finalizeRun(status: 'STOPPED' | 'COMPLETED'): Promise<void> {
    if (this.currentRunId === null) return;
    const id = this.currentRunId;
    this.currentRunId = null;
    this.telemetryRepo.setRun(null);
    try {
      await this.runRepo.update(id, { status, finishedAt: new Date().toISOString() });
    } catch (err) {
      console.error('No se pudo finalizar la corrida:', err);
    }
  }
}

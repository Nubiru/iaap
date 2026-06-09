import type {
  IActuator,
  IProcessContext,
  IProcessingPhase,
  ISensor,
  ITelemetryRepository,
} from '../interfaces';
import { Subject } from '../shared/Subject';
import type { TelemetryEntry, TelemetryLevel } from '../shared/telemetry';

/**
 * Controlador Principal del Sistema de Producción. (SRP + DIP + Observer)
 *
 * Orquesta el sistema:
 * - Lee los sensores inyectados (DIP).
 * - Controla los actuadores inyectados (DIP).
 * - Sigue la secuencia de fases (patrón State / OCP).
 * - Emite telemetría hacia un `ITelemetryRepository` (Repository Pattern).
 * - Notifica a observadores suscriptos cada cambio (Observer, vía `Subject`).
 *
 * La secuencia de fases se inyecta por constructor (DI): la construye un
 * `PhaseFactory` en el composition root, de modo que el controlador no conoce
 * las clases concretas de fase (OCP).
 *
 * Diferencia con el simulador original: se eliminó el `IWiFiClient` y el búfer
 * offline. En la arquitectura server-authoritative la persistencia la garantiza
 * el repositorio, no un cliente de red simulado del navegador.
 */
export class VanillaProductionController extends Subject {
  // Sensores y actuadores inyectados (abstracciones)
  private interiorTempSensor: ISensor;
  private exteriorTempSensor: ISensor;
  private humiditySensor: ISensor;
  private heaterRelay: IActuator;

  // Persistencia inyectada (Repository)
  private telemetryRepo: ITelemetryRepository;

  // Secuencia de fases inyectada (DI). El controlador ignora las clases concretas.
  private sequence: IProcessingPhase[];
  private currentPhaseIndex = 0;
  private elapsedPhaseSeconds = 0;
  private isRunning = false;

  constructor(
    interiorTemp: ISensor,
    exteriorTemp: ISensor,
    humidity: ISensor,
    heaterRelay: IActuator,
    sequence: IProcessingPhase[],
    telemetryRepo: ITelemetryRepository,
  ) {
    super();
    if (sequence.length === 0) {
      throw new Error('La secuencia de fases no puede estar vacía.');
    }
    this.interiorTempSensor = interiorTemp;
    this.exteriorTempSensor = exteriorTemp;
    this.humiditySensor = humidity;
    this.heaterRelay = heaterRelay;
    this.sequence = sequence;
    this.telemetryRepo = telemetryRepo;
  }

  // --- CONTROL DE EJECUCIÓN ---

  public start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.logEvent(
      'SUCCESS',
      'Ciclo de Producción Iniciado',
      `Se inicia el proceso en la fase: ${this.getActivePhase().name}`,
    );
    this.notify();
  }

  public stop(): void {
    if (!this.isRunning) return;
    this.isRunning = false;
    this.heaterRelay.turnOff(); // Seguridad: apagar calefactor al detener
    this.logEvent(
      'WARNING',
      'Ciclo de Producción Detenido',
      'El operador ha pausado el ciclo de producción.',
    );
    this.notify();
  }

  public reset(): void {
    this.stop();
    this.currentPhaseIndex = 0;
    this.elapsedPhaseSeconds = 0;
    this.logEvent(
      'INFO',
      'Sistema Reiniciado',
      'Se ha restablecido la secuencia a la fase inicial.',
    );
    this.notify();
  }

  /**
   * Ciclo de reloj principal (1 tick por segundo de simulación).
   * Ejecuta el lazo de control cerrado, actualiza el tiempo de fase y emite
   * telemetría.
   */
  public tick(): void {
    if (!this.isRunning) {
      this.notify(); // monitoreo pasivo
      return;
    }

    const currentPhase = this.getActivePhase();

    // 1. Leer sensores (DIP & LSP)
    const intTemp = this.interiorTempSensor.read();
    const extTemp = this.exteriorTempSensor.read();
    const hum = this.humiditySensor.read();

    // 2. Ejecutar la lógica de control de la fase activa (State / OCP)
    const context: IProcessContext = {
      interiorTemp: intTemp,
      exteriorTemp: extTemp,
      humidity: hum,
      setHeating: (active: boolean) => {
        if (active) {
          this.heaterRelay.turnOn();
        } else {
          this.heaterRelay.turnOff();
        }
      },
    };

    currentPhase.execute(context);

    // 3. Avanzar el tiempo transcurrido en la fase
    this.elapsedPhaseSeconds++;

    // 4. Emitir telemetría hacia el repositorio
    this.emitTelemetry(intTemp, extTemp, hum);

    // 5. Transicionar si la fase terminó
    if (this.elapsedPhaseSeconds >= currentPhase.durationSeconds) {
      this.transitionToNextPhase();
    }

    this.notify();
  }

  // --- TRANSICIÓN DE FASES ---

  private transitionToNextPhase(): void {
    this.elapsedPhaseSeconds = 0;
    if (this.currentPhaseIndex < this.sequence.length - 1) {
      this.currentPhaseIndex++;
      this.logEvent(
        'SUCCESS',
        'Transición de Fase Exitosa',
        `Se avanzó automáticamente a la fase: ${this.getActivePhase().name}`,
      );
    } else {
      // Proceso completado con éxito
      this.isRunning = false;
      this.heaterRelay.turnOff();
      this.logEvent(
        'SUCCESS',
        'Proceso Finalizado Completo',
        'Las vainas de vainilla han terminado el afinado con la máxima calidad.',
      );
    }
  }

  public jumpToPhase(index: number): void {
    if (index < 0 || index >= this.sequence.length) return;
    this.elapsedPhaseSeconds = 0;
    this.currentPhaseIndex = index;
    this.logEvent(
      'WARNING',
      'Fase Cambiada Manualmente',
      `Un técnico forzó la transición a: ${this.getActivePhase().name}`,
    );
    this.notify();
  }

  // --- TELEMETRÍA (Repository) ---

  private emitTelemetry(intTemp: number, extTemp: number, hum: number): void {
    const entry: TelemetryEntry = {
      timestamp: new Date().toISOString(),
      level: 'INFO',
      phase: this.getActivePhase().name,
      message: `Telemetría - Temp Int: ${intTemp}°C | Temp Ext: ${extTemp}°C | Hum: ${hum}%`,
      interiorTemp: intTemp,
      exteriorTemp: extTemp,
      humidity: hum,
      heaterStatus: this.heaterRelay.isOn(),
    };
    this.persist(entry);
  }

  private logEvent(level: TelemetryLevel, action: string, msg: string): void {
    const entry: TelemetryEntry = {
      timestamp: new Date().toISOString(),
      level,
      phase: this.getActivePhase().name,
      message: `[${action}] ${msg}`,
      interiorTemp: this.interiorTempSensor.read(),
      exteriorTemp: this.exteriorTempSensor.read(),
      humidity: this.humiditySensor.read(),
      heaterStatus: this.heaterRelay.isOn(),
    };
    this.persist(entry);
  }

  /**
   * Persiste una entrada vía el repositorio. El tick es síncrono, por lo que la
   * escritura asíncrona se dispara sin bloquear (fire-and-forget con manejo de
   * error), igual que el envío de telemetría del simulador original.
   */
  private persist(entry: TelemetryEntry): void {
    void this.telemetryRepo.save(entry).catch((err) => {
      console.error('Fallo al persistir telemetría:', err);
    });
  }

  // --- GETTERS ---

  public getActivePhase(): IProcessingPhase {
    return this.sequence[this.currentPhaseIndex];
  }

  public getActivePhaseIndex(): number {
    return this.currentPhaseIndex;
  }

  public getSequence(): IProcessingPhase[] {
    return this.sequence;
  }

  public getElapsedSeconds(): number {
    return this.elapsedPhaseSeconds;
  }

  public isSystemRunning(): boolean {
    return this.isRunning;
  }

  // Observer: `subscribe()` y `notify()` se heredan de `Subject`.
}

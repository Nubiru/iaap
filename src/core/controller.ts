import type { 
  ISensor, 
  IActuator, 
  IProcessingPhase, 
  IWiFiClient, 
  IDataLogger, 
  IProcessContext, 
  LogEntry 
} from './interfaces';
import { EscaldadoPhase, SudadoPhase, SecadoPhase, AfinadoPhase } from './phases';

/**
 * Controlador Principal del Sistema de Producción (VanillaProductionController). (SRP & DIP)
 * Esta clase orquesta todo el sistema:
 * - Lee los sensores inyectados (DIP).
 * - Controla los actuadores inyectados (DIP).
 * - Sigue la secuencia de fases.
 * - Registra la telemetría localmente y gestiona la caché offline cuando se pierde el WiFi.
 */
export class VanillaProductionController {
  // Sensores y Actuadores inyectados (Abstracciones)
  private interiorTempSensor: ISensor;
  private exteriorTempSensor: ISensor;
  private humiditySensor: ISensor;
  private heaterRelay: IActuator;
  
  // Servicios inyectados
  private wifiClient: IWiFiClient;
  private dataLogger: IDataLogger;

  // Secuencia de Fases
  private sequence: IProcessingPhase[] = [
    new EscaldadoPhase(),
    new SudadoPhase(),
    new SecadoPhase(),
    new AfinadoPhase()
  ];
  private currentPhaseIndex: number = 0;
  private elapsedPhaseSeconds: number = 0;
  private isRunning: boolean = false;

  // Cola de logs offline para transferencia cuando se recupere la conexión WiFi
  private offlineBuffer: LogEntry[] = [];

  // Suscriptores para notificar a la interfaz React de cambios en tiempo real
  private listeners: (() => void)[] = [];

  constructor(
    interiorTemp: ISensor,
    exteriorTemp: ISensor,
    humidity: ISensor,
    heaterRelay: IActuator,
    wifiClient: IWiFiClient,
    dataLogger: IDataLogger
  ) {
    this.interiorTempSensor = interiorTemp;
    this.exteriorTempSensor = exteriorTemp;
    this.humiditySensor = humidity;
    this.heaterRelay = heaterRelay;
    this.wifiClient = wifiClient;
    this.dataLogger = dataLogger;
  }

  // --- CONTROL DE EJECUCIÓN ---

  public start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.logEvent('SUCCESS', 'Ciclo de Producción Iniciado', `Se inicia el proceso en la fase: ${this.getActivePhase().name}`);
    this.notify();
  }

  public stop(): void {
    if (!this.isRunning) return;
    this.isRunning = false;
    this.heaterRelay.turnOff(); // Seguridad: Apagar calefactor al detener el controlador
    this.logEvent('WARNING', 'Ciclo de Producción Detenido', 'El operador ha pausado el ciclo de producción.');
    this.notify();
  }

  public reset(): void {
    this.stop();
    this.currentPhaseIndex = 0;
    this.elapsedPhaseSeconds = 0;
    this.offlineBuffer = [];
    this.logEvent('INFO', 'Sistema Reiniciado', 'Se ha restablecido la secuencia a la fase inicial.');
    this.notify();
  }

  /**
   * Ciclo de Reloj Principal (Llamado cada segundo en la simulación).
   * Ejecuta el lazo de control cerrado, actualiza tiempos de fase, gestiona la telemetría.
   */
  public tick(): void {
    if (!this.isRunning) {
      // Incluso si está detenido, leemos variables para monitoreo pasivo
      this.notify();
      return;
    }

    const currentPhase = this.getActivePhase();
    
    // 1. Obtener valores de Sensores (DIP & LSP)
    const intTemp = this.interiorTempSensor.read();
    const extTemp = this.exteriorTempSensor.read();
    const hum = this.humiditySensor.read();

    // 2. Ejecutar Lógica de Control de la Fase Activa (Patrón State / OCP)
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
      }
    };

    currentPhase.execute(context);

    // 3. Incrementar el tiempo transcurrido en la fase activa
    this.elapsedPhaseSeconds++;

    // 4. Registrar Telemetría y Gestionar WiFi (Transferencia de Datos)
    this.handleTelemetry(intTemp, extTemp, hum);

    // 5. Verificar si la fase actual ha terminado para transicionar a la siguiente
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
      const newPhase = this.getActivePhase();
      this.logEvent('SUCCESS', 'Transición de Fase Exitosa', `Se avanzó automáticamente a la fase: ${newPhase.name}`);
    } else {
      // Proceso terminado con éxito
      this.isRunning = false;
      this.heaterRelay.turnOff();
      this.logEvent('SUCCESS', 'Proceso Finalizado Completo', 'Las vainas de vainilla han terminado el afinado con la máxima calidad.');
    }
  }

  public jumpToPhase(index: number): void {
    if (index < 0 || index >= this.sequence.length) return;
    this.elapsedPhaseSeconds = 0;
    this.currentPhaseIndex = index;
    const newPhase = this.getActivePhase();
    this.logEvent('WARNING', 'Fase Cambiada Manualmente', `Un técnico forzó la transición a: ${newPhase.name}`);
    this.notify();
  }

  // --- GESTIÓN DE TELEMETRÍA (WiFi y Guardado Offline) ---

  /**
   * Genera el registro de telemetría, lo almacena localmente
   * e intenta transmitirlo. Si no hay conexión WiFi, lo almacena en la caché offline.
   */
  private handleTelemetry(intTemp: number, extTemp: number, hum: number): void {
    const isWiFiOnline = this.wifiClient.isConnected();
    
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: 'INFO',
      phase: this.getActivePhase().name,
      message: `Telemetría - Temp Int: ${intTemp}°C | Temp Ext: ${extTemp}°C | Hum: ${hum}%`,
      interiorTemp: intTemp,
      exteriorTemp: extTemp,
      humidity: hum,
      heaterStatus: this.heaterRelay.isOn(),
      wifiStatus: isWiFiOnline,
      savedOffline: false
    };

    // Registrar en el historial local del panel del dispositivo (IDataLogger)
    this.dataLogger.log(entry);

    // Intentar envío por red (WiFi)
    if (isWiFiOnline) {
      // Si logramos conectar, primero transmitimos cualquier dato acumulado en el búfer offline
      if (this.offlineBuffer.length > 0) {
        this.flushOfflineBuffer();
      }

      this.wifiClient.sendTelemetry(entry).catch((err) => {
        console.error("Fallo de red al enviar telemetría activa:", err);
        this.bufferOfflineEntry(entry);
      });
    } else {
      // Sin conexión: Indicar en la telemetría local que se guardó offline
      entry.savedOffline = true;
      this.bufferOfflineEntry(entry);
    }
  }

  private bufferOfflineEntry(entry: LogEntry): void {
    this.offlineBuffer.push({ ...entry, savedOffline: true });
    if (this.offlineBuffer.length > 100) {
      this.offlineBuffer.shift(); // Evitar fugas de memoria
    }
  }

  /**
   * Transfiere todos los logs almacenados offline al servidor una vez que el WiFi se reconecta.
   */
  private async flushOfflineBuffer(): Promise<void> {
    const totalToFlush = this.offlineBuffer.length;
    this.logEvent('INFO', 'WiFi Reconectado', `Sincronizando ${totalToFlush} registros offline con el servidor remoto...`);
    
    const tempBuffer = [...this.offlineBuffer];
    this.offlineBuffer = []; // Limpiar antes de enviar

    for (const offlineEntry of tempBuffer) {
      try {
        await this.wifiClient.sendTelemetry(offlineEntry);
      } catch (e) {
        // Si vuelve a fallar la conexión en la ráfaga, los devolvemos al buffer
        this.offlineBuffer.push(offlineEntry);
      }
    }

    if (this.offlineBuffer.length === 0) {
      this.logEvent('SUCCESS', 'Sincronización Completa', `Se transfirieron con éxito los ${totalToFlush} registros acumulados.`);
    }
  }

  private logEvent(level: LogEntry['level'], action: string, msg: string): void {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      phase: this.getActivePhase().name,
      message: `[${action}] ${msg}`,
      interiorTemp: this.interiorTempSensor.read(),
      exteriorTemp: this.exteriorTempSensor.read(),
      humidity: this.humiditySensor.read(),
      heaterStatus: this.heaterRelay.isOn(),
      wifiStatus: this.wifiClient.isConnected(),
      savedOffline: !this.wifiClient.isConnected()
    };
    this.dataLogger.log(entry);
    if (this.wifiClient.isConnected()) {
      this.wifiClient.sendTelemetry(entry).catch(() => {});
    }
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

  public getOfflineBufferCount(): number {
    return this.offlineBuffer.length;
  }

  // --- SISTEMA DE SUSCRIPCIÓN PARA LA UI (REACT) ---

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private notify(): void {
    this.listeners.forEach(listener => listener());
  }
}

/**
 * Interfaces del Dominio para el Sistema de Producción de Esencia de Vainilla.
 * 
 * Este archivo establece los contratos (interfaces) del sistema en cumplimiento con
 * los principios SOLID:
 * - ISP (Segregación de Interfaces): Interfaces pequeñas, enfocadas y cohesivas.
 * - DIP (Inversión de Dependencias): Las clases de alto nivel dependerán de estas
 *   abstracciones, no de implementaciones concretas.
 */

/**
 * Representa un Rango de valores (temperatura, humedad, etc.)
 */
export interface Range {
  min: number;
  max: number;
}

/**
 * Interfaz genérica para Sensores. (ISP)
 * Un sensor solo lee su valor actual, devuelve su nombre y se puede calibrar.
 */
export interface ISensor<T = number> {
  /**
   * Lee el valor actual del sensor (aplica calibración offset si corresponde).
   */
  read(): T;

  /**
   * Devuelve el nombre identificatorio del sensor (ej. "Interior Temp Sensor").
   */
  getName(): string;

  /**
   * Calibra el sensor ajustando un offset corrector.
   * Modifica el comportamiento interno del sensor.
   */
  calibrate(offset: number): void;

  /**
   * Obtiene el offset actual de calibración.
   */
  getOffset(): number;
}

/**
 * Interfaz para Actuadores (como Relés, Motores, etc.). (ISP)
 * Un actuador solo se enciende, apaga, indica su estado y su nombre.
 */
export interface IActuator {
  turnOn(): void;
  turnOff(): void;
  isOn(): boolean;
  getName(): string;
}

/**
 * Interfaz para Fases de Procesamiento (Patrón State). (OCP)
 * Cada fase de la producción (Escaldado, Sudado, Secado, Afinado)
 * implementa esta interfaz para aislar sus parámetros y lógicas específicas.
 */
export interface IProcessingPhase {
  name: string;
  targetTempRange: Range;
  targetHumidityRange: Range;
  
  /**
   * Duración ideal de la fase en segundos de simulación (o días reales).
   */
  durationSeconds: number;

  /**
   * Ejecuta la lógica de control específica para la fase en cada ciclo.
   * @param context El contexto de ejecución (temperatura, humedad, controladores)
   */
  execute(context: IProcessContext): void;
}

/**
 * Contexto de ejecución pasado a cada fase para evitar acoplamientos directos. (ISP)
 */
export interface IProcessContext {
  interiorTemp: number;
  exteriorTemp: number;
  humidity: number;
  
  /**
   * Enciende o apaga el calentador según las necesidades.
   */
  setHeating(active: boolean): void;
}

/**
 * Representa una entrada de registro de telemetría / eventos del sistema.
 */
export interface LogEntry {
  timestamp: string;
  level: 'INFO' | 'WARNING' | 'ERROR' | 'SUCCESS';
  phase: string;
  message: string;
  interiorTemp: number;
  exteriorTemp: number;
  humidity: number;
  heaterStatus: boolean;
  wifiStatus: boolean;
  savedOffline: boolean;
}

/**
 * Interfaz para el Cliente de Conectividad WiFi. (ISP)
 */
export interface IWiFiClient {
  connect(): Promise<boolean>;
  disconnect(): void;
  isConnected(): boolean;
  sendTelemetry(data: LogEntry): Promise<boolean>;
}

/**
 * Interfaz para la Persistencia de Datos (Logger). (ISP & DIP)
 */
export interface IDataLogger {
  log(entry: LogEntry): void;
  getLogs(): LogEntry[];
  clear(): void;
}

/**
 * Tipos de usuarios autorizados. (SRP para Autenticación/Permisos)
 */
export type UserRole = 'OPERATOR' | 'TECHNICIAN';

export interface User {
  username: string;
  role: UserRole;
}

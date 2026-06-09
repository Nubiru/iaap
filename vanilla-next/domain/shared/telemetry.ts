/**
 * Niveles de severidad de un registro de telemetría / evento.
 */
export type TelemetryLevel = 'INFO' | 'WARNING' | 'ERROR' | 'SUCCESS';

/**
 * Registro de telemetría / evento producido por el controlador en cada ciclo.
 *
 * Reemplaza al antiguo `LogEntry` del simulador de navegador. Los campos
 * `wifiStatus` y `savedOffline` se eliminaron: en la arquitectura
 * server-authoritative la persistencia la garantiza `ITelemetryRepository`,
 * no un cliente WiFi simulado.
 */
export interface TelemetryEntry {
  timestamp: string;
  level: TelemetryLevel;
  phase: string;
  message: string;
  interiorTemp: number;
  exteriorTemp: number;
  humidity: number;
  heaterStatus: boolean;
}

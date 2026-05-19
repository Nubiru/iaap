import type { IDataLogger, LogEntry } from './interfaces';

/**
 * Registrador de datos y eventos del sistema (TelemetryLogger). (SRP)
 * Se encarga únicamente del almacenamiento, recuperación y limpieza
 * de las entradas de log del sistema.
 */
export class TelemetryLogger implements IDataLogger {
  private logs: LogEntry[] = [];
  private readonly storageKey = 'vanilla_production_telemetry_logs';

  constructor() {
    this.loadFromStorage();
  }

  /**
   * Agrega un nuevo evento al registro y lo persiste en LocalStorage.
   */
  public log(entry: LogEntry): void {
    this.logs.unshift(entry); // El más reciente primero
    
    // Mantener un límite de 200 logs en memoria/almacenamiento para evitar desbordar memoria
    if (this.logs.length > 200) {
      this.logs.pop();
    }
    
    this.saveToStorage();
  }

  /**
   * Obtiene la lista completa de registros.
   */
  public getLogs(): LogEntry[] {
    return [...this.logs];
  }

  /**
   * Vacía el registro de logs tanto en memoria como en almacenamiento local.
   */
  public clear(): void {
    this.logs = [];
    localStorage.removeItem(this.storageKey);
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.logs));
    } catch (e) {
      console.error("Error al persistir telemetría en LocalStorage:", e);
    }
  }

  private loadFromStorage(): void {
    try {
      const data = localStorage.getItem(this.storageKey);
      if (data) {
        this.logs = JSON.parse(data);
      }
    } catch (e) {
      console.error("Error al cargar telemetría de LocalStorage:", e);
      this.logs = [];
    }
  }
}

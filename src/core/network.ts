import type { IWiFiClient, LogEntry } from './interfaces';

/**
 * Cliente de Conectividad WiFi simulado (MockWiFiClient). (SRP)
 * Encapsula la lógica de conexión de red y transmisión de datos.
 * En un escenario de producción real, este cliente realizaría peticiones
 * HTTP POST o WebSocket a una API REST remota.
 */
export class MockWiFiClient implements IWiFiClient {
  private connected: boolean = true; // Por defecto inicia conectado
  private remoteServerLogs: LogEntry[] = [];
  private readonly serverStorageKey = 'vanilla_production_remote_server_db';

  constructor() {
    this.loadServerData();
  }

  public async connect(): Promise<boolean> {
    // Simula retraso de conexión de red (500ms)
    await new Promise((resolve) => setTimeout(resolve, 500));
    this.connected = true;
    return true;
  }

  public disconnect(): void {
    this.connected = false;
  }

  public isConnected(): boolean {
    return this.connected;
  }

  /**
   * Envía un registro de telemetría al "servidor remoto".
   * Si no está conectado, devuelve false simulando un fallo de red.
   */
  public async sendTelemetry(data: LogEntry): Promise<boolean> {
    if (!this.connected) {
      return false; // Fallo de transmisión por desconexión
    }

    // Simula latencia de red de envío (200ms)
    await new Promise((resolve) => setTimeout(resolve, 200));

    // Guarda en la "base de datos remota" simulada
    this.remoteServerLogs.unshift({
      ...data,
      savedOffline: false // Llegó al servidor remoto con éxito
    });

    // Mantener límite en el servidor
    if (this.remoteServerLogs.length > 500) {
      this.remoteServerLogs.pop();
    }

    this.saveServerData();
    return true;
  }

  /**
   * Método de simulación para ver qué hay en el "servidor de la nube".
   */
  public getRemoteLogs(): LogEntry[] {
    return [...this.remoteServerLogs];
  }

  /**
   * Borra la base de datos del servidor remoto.
   */
  public clearRemoteServer(): void {
    this.remoteServerLogs = [];
    localStorage.removeItem(this.serverStorageKey);
  }

  private saveServerData(): void {
    try {
      localStorage.setItem(this.serverStorageKey, JSON.stringify(this.remoteServerLogs));
    } catch (e) {
      console.error("Error al guardar base de datos remota:", e);
    }
  }

  private loadServerData(): void {
    try {
      const data = localStorage.getItem(this.serverStorageKey);
      if (data) {
        this.remoteServerLogs = JSON.parse(data);
      }
    } catch (e) {
      this.remoteServerLogs = [];
    }
  }
}

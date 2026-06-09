/**
 * Configuración global de la simulación. (Singleton Pattern)
 *
 * Garantiza una única instancia compartida de los parámetros globales del
 * sistema (intervalo de tick, setup de sensores, límites de telemetría),
 * accesible mediante `SimulationConfig.getInstance()`. Es el caso de uso
 * canónico de Singleton: configuración global única.
 */
export interface SensorSetup {
  name: string;
  initialValue: number;
}

export class SimulationConfig {
  private static instance: SimulationConfig | null = null;

  /** Milisegundos entre cada tick del motor de simulación. */
  public tickIntervalMs = 1000;

  /** Máximo de entradas de telemetría retenidas por el repositorio. */
  public maxTelemetryEntries = 500;

  /** Setup inicial de los sensores físicos de la cámara. */
  public readonly sensors: {
    interior: SensorSetup;
    exterior: SensorSetup;
    humidity: SensorSetup;
  } = {
    interior: { name: 'Temp. Interior', initialValue: 20.0 },
    exterior: { name: 'Temp. Exterior', initialValue: 22.0 },
    humidity: { name: 'Humedad Interior', initialValue: 55.0 },
  };

  // Constructor privado: nadie puede instanciar la clase con `new`.
  private constructor() {}

  public static getInstance(): SimulationConfig {
    if (SimulationConfig.instance === null) {
      SimulationConfig.instance = new SimulationConfig();
    }
    return SimulationConfig.instance;
  }

  /** Solo para tests: restablece la instancia única. */
  public static resetForTests(): void {
    SimulationConfig.instance = null;
  }
}

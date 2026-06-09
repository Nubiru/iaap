import type { Sensor } from '@/domain';
import { HumiditySensor, TemperatureSensor } from '@/domain';

export type SensorType = 'temperature' | 'humidity';

export interface SensorSpec {
  type: SensorType;
  name: string;
  initialValue: number;
}

/**
 * Factory de Sensores. (Factory Pattern)
 * Centraliza la creación de sensores y decide la clase concreta según el tipo,
 * de modo que el resto del sistema no usa `new TemperatureSensor(...)`
 * directamente. Agregar un nuevo tipo de sensor solo toca esta fábrica.
 *
 * Devuelve `Sensor` (base concreta) y no solo `ISensor` porque el simulador
 * climático necesita el API físico (`setRawValue`/`getRawValue`); el controlador
 * sigue dependiendo de la abstracción `ISensor` (DIP).
 */
export class SensorFactory {
  public create(spec: SensorSpec): Sensor {
    switch (spec.type) {
      case 'temperature':
        return new TemperatureSensor(spec.name, spec.initialValue);
      case 'humidity':
        return new HumiditySensor(spec.name, spec.initialValue);
      default: {
        const exhaustive: never = spec.type;
        throw new Error(`Tipo de sensor no soportado: ${exhaustive}`);
      }
    }
  }
}

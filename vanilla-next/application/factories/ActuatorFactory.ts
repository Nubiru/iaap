import type { IActuator } from '@/domain';
import { HeatingResistanceRelay } from '@/domain';

export type ActuatorType = 'heater';

/**
 * Factory de Actuadores. (Factory Pattern)
 * Decide la clase concreta de actuador según el tipo. Hoy solo existe el relé
 * calefactor; mañana se pueden agregar ventiladores, humidificadores, etc., sin
 * tocar a los consumidores.
 */
export class ActuatorFactory {
  public create(type: ActuatorType, name?: string): IActuator {
    switch (type) {
      case 'heater':
        return new HeatingResistanceRelay(name);
      default: {
        const exhaustive: never = type;
        throw new Error(`Tipo de actuador no soportado: ${exhaustive}`);
      }
    }
  }
}

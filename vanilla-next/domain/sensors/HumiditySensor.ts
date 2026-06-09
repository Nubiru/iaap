import { Sensor } from './Sensor';

/**
 * Sensor de Humedad. Sobrescribe `read()` para garantizar los límites físicos
 * del 0% al 100%, incluso tras una calibración incorrecta. (Polimorfismo + LSP:
 * sigue siendo sustituible por su base sin romper el contrato `ISensor`.)
 */
export class HumiditySensor extends Sensor {
  public override read(): number {
    const calibrated = super.read();
    return Math.max(0, Math.min(100, calibrated));
  }
}

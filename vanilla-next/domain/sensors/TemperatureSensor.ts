import { Sensor } from './Sensor';

/**
 * Sensor de Temperatura (valor inicial en °C). Hereda de `Sensor` toda la lógica
 * de calibración y lectura sin modificarla. (LSP)
 */
export class TemperatureSensor extends Sensor {}

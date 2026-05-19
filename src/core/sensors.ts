import type { ISensor } from './interfaces';

/**
 * Clase base abstracta para Sensores. (LSP)
 * Implementa comportamientos comunes como el almacenamiento del valor físico,
 * el offset de calibración y la lectura base con corrección.
 */
export abstract class Sensor implements ISensor<number> {
  protected name: string;
  protected rawValue: number;
  protected offset: number = 0;

  constructor(name: string, initialValue: number) {
    this.name = name;
    this.rawValue = initialValue;
  }

  /**
   * Lee el valor compensado con el offset de calibración. (LSP)
   */
  public read(): number {
    // Retorna el valor crudo más el offset de calibración (redondeado a 1 decimal)
    return Math.round((this.rawValue + this.offset) * 10) / 10;
  }

  public getName(): string {
    return this.name;
  }

  /**
   * Permite calibrar el sensor.
   */
  public calibrate(offset: number): void {
    this.offset = offset;
  }

  public getOffset(): number {
    return this.offset;
  }

  /**
   * Método exclusivo para el Entorno de Simulación (UI).
   * Permite alterar el valor físico "crudo" que el sensor detecta del exterior.
   * Esto separa el comportamiento de lectura del dispositivo del simulador climático.
   */
  public setRawValue(value: number): void {
    this.rawValue = value;
  }

  /**
   * Obtiene el valor físico real sin calibración.
   */
  public getRawValue(): number {
    return this.rawValue;
  }
}

/**
 * Sensor de Temperatura específico.
 * Hereda de Sensor y hereda toda la lógica de calibración y lectura de forma limpia. (LSP)
 */
export class TemperatureSensor extends Sensor {
  constructor(name: string, initialTempCelsius: number) {
    super(name, initialTempCelsius);
  }
}

/**
 * Sensor de Humedad específico.
 * Evita valores fuera del rango 0% a 100%. (LSP)
 */
export class HumiditySensor extends Sensor {
  constructor(name: string, initialHumidityPercent: number) {
    super(name, initialHumidityPercent);
  }

  /**
   * Sobrescribe read() para garantizar que los límites físicos del 0-100% de humedad se respeten,
   * incluso después de aplicar una calibración incorrecta.
   */
  public override read(): number {
    const calibrated = super.read();
    return Math.max(0, Math.min(100, calibrated));
  }
}

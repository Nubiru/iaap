import type { ISensor } from '../interfaces';

/**
 * Clase base abstracta para Sensores. (Herencia + LSP)
 * Implementa el almacenamiento del valor físico, el offset de calibración y la
 * lectura base con corrección. Las subclases heredan toda esta lógica.
 */
export abstract class Sensor implements ISensor<number> {
  protected name: string;
  protected rawValue: number;
  protected offset = 0;

  constructor(name: string, initialValue: number) {
    this.name = name;
    this.rawValue = initialValue;
  }

  /**
   * Lee el valor compensado con el offset de calibración (redondeado a 1 decimal).
   */
  public read(): number {
    return Math.round((this.rawValue + this.offset) * 10) / 10;
  }

  public getName(): string {
    return this.name;
  }

  public calibrate(offset: number): void {
    this.offset = offset;
  }

  public getOffset(): number {
    return this.offset;
  }

  /**
   * Uso exclusivo del entorno de simulación: altera el valor físico "crudo"
   * que el sensor detecta del exterior, separando la lectura del dispositivo
   * del simulador climático.
   */
  public setRawValue(value: number): void {
    this.rawValue = value;
  }

  public getRawValue(): number {
    return this.rawValue;
  }
}

import type { IActuator } from '../interfaces';

/**
 * Actuador Relé para la Resistencia de Calentamiento. (SRP + Encapsulamiento)
 * Conmuta exclusivamente el estado del calentador eléctrico. El estado `active`
 * es privado: nadie fuera de la clase puede forzarlo sin el control automático
 * o el bypass técnico (`setManualOverride`).
 */
export class HeatingResistanceRelay implements IActuator {
  private name: string;
  private active = false;
  private manualOverride = false;
  private manualState = false;

  constructor(name = 'Relé Resistencia Calefactora') {
    this.name = name;
  }

  public turnOn(): void {
    if (this.manualOverride) return; // El override del técnico ignora el control automático
    this.active = true;
  }

  public turnOff(): void {
    if (this.manualOverride) return;
    this.active = false;
  }

  public isOn(): boolean {
    if (this.manualOverride) {
      return this.manualState;
    }
    return this.active;
  }

  public getName(): string {
    return this.name;
  }

  /**
   * Permite al Técnico forzar manualmente el estado del actuador (bypass).
   * @param forceState `true`/`false` para forzar; `null` para devolver el control automático.
   */
  public setManualOverride(forceState: boolean | null): void {
    if (forceState === null) {
      this.manualOverride = false;
    } else {
      this.manualOverride = true;
      this.manualState = forceState;
    }
  }

  public isManualOverride(): boolean {
    return this.manualOverride;
  }
}

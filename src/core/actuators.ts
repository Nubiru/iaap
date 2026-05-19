import type { IActuator } from './interfaces';

/**
 * Actuador Relé para la Resistencia de Calentamiento. (SRP)
 * Se encarga pura y exclusivamente de conmutar el estado del calentador eléctrico.
 */
export class HeatingResistanceRelay implements IActuator {
  private name: string;
  private active: boolean = false;
  private manualOverride: boolean = false;
  private manualState: boolean = false;

  constructor(name: string = "Relé Resistencia Calefactora") {
    this.name = name;
  }

  public turnOn(): void {
    if (this.manualOverride) return; // Si hay override de técnico, ignora el control automático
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
   * Permite al Técnico forzar manualmente el estado del actuador (Bypass de control).
   * @param forceState El estado a forzar (true para encendido, false para apagado)
   */
  public setManualOverride(forceState: boolean | null): void {
    if (forceState === null) {
      this.manualOverride = false;
    } else {
      this.manualOverride = true;
      this.manualState = forceState;
    }
  }

  /**
   * Indica si el actuador está en modo de anulación manual.
   */
  public isManualOverride(): boolean {
    return this.manualOverride;
  }
}

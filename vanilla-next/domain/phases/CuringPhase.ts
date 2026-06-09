import type { IProcessContext, IProcessingPhase } from '../interfaces';
import type { Range } from '../shared/Range';

/**
 * Clase base abstracta de las fases de curado. (OCP + patrón State)
 * Reutiliza la lógica común del termostato de lazo cerrado (histéresis), de modo
 * que se pueden agregar nuevas etapas heredando de esta clase sin modificar al
 * controlador.
 */
export abstract class CuringPhase implements IProcessingPhase {
  public abstract name: string;
  public abstract targetTempRange: Range;
  public abstract targetHumidityRange: Range;
  public abstract durationSeconds: number;

  /**
   * Control por Histéresis (termostato de lazo cerrado). (SRP)
   * Si la temperatura interior cae por debajo del mínimo, enciende la
   * resistencia; si supera el máximo, la apaga; dentro del rango mantiene el
   * estado anterior.
   */
  public execute(context: IProcessContext): void {
    const temp = context.interiorTemp;

    if (temp < this.targetTempRange.min) {
      context.setHeating(true);
    } else if (temp > this.targetTempRange.max) {
      context.setHeating(false);
    }
  }
}

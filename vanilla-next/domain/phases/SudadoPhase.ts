import { CuringPhase } from './CuringPhase';

/**
 * Fase 2: Sudado (Sweating).
 * Fermentación controlada en cajas aisladas envueltas en mantas.
 * Térmica 45–52 °C; Humedad 70–85 % (retención de vapor).
 */
export class SudadoPhase extends CuringPhase {
  public name = 'Sudado (Sweating)';
  public targetTempRange = { min: 45, max: 52 };
  public targetHumidityRange = { min: 70, max: 85 };
  public durationSeconds = 60; // ~7 a 10 días reales
}

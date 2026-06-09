import { CuringPhase } from './CuringPhase';

/**
 * Fase 3: Secado (Drying).
 * Exposición lenta al aire y sol para reducir la humedad y evitar hongos.
 * Térmica 30–35 °C; Humedad 25–35 % (reducción drástica del agua interna).
 */
export class SecadoPhase extends CuringPhase {
  public name = 'Secado (Drying)';
  public targetTempRange = { min: 30, max: 35 };
  public targetHumidityRange = { min: 25, max: 35 };
  public durationSeconds = 90; // ~3 a 4 semanas reales
}

import { CuringPhase } from './CuringPhase';

/**
 * Fase 4: Afinado (Conditioning / Curing).
 * Estabilización y curado aromático final en cajas con papel encerado.
 * Térmica 15–20 °C; Humedad 15–25 % (humedad de equilibrio seca y estable).
 */
export class AfinadoPhase extends CuringPhase {
  public name = 'Afinado (Conditioning)';
  public targetTempRange = { min: 15, max: 20 };
  public targetHumidityRange = { min: 15, max: 25 };
  public durationSeconds = 120; // ~1 a 2 meses reales
}

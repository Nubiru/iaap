import { CuringPhase } from './CuringPhase';

/**
 * Fase 1: Escaldado (Blanching).
 * Inmersión inicial en agua caliente para detener la maduración y activar
 * enzimas aromáticas. Térmica 65–75 °C; Humedad 80–95 % (vainas sumergidas).
 */
export class EscaldadoPhase extends CuringPhase {
  public name = 'Escaldado (Blanching)';
  public targetTempRange = { min: 65, max: 75 };
  public targetHumidityRange = { min: 80, max: 95 };
  public durationSeconds = 30; // ~3 minutos reales
}

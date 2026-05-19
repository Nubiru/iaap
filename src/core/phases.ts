import type { IProcessingPhase, IProcessContext, Range } from './interfaces';

/**
 * Clase base para evitar duplicación de la lógica del termostato (Hysteresis).
 * Aunque cada fase implementa IProcessingPhase, podemos reutilizar lógica o dejar que se extienda.
 * Esto cumple con el principio OCP, ya que podemos agregar nuevos comportamientos heredando de esta clase
 * o creando una implementación de IProcessingPhase desde cero.
 */
export abstract class CuringPhase implements IProcessingPhase {
  public abstract name: string;
  public abstract targetTempRange: Range;
  public abstract targetHumidityRange: Range;
  public abstract durationSeconds: number; // Duración acelerada en la simulación

  /**
   * Control por Histéresis (Termostato de Lazo Cerrado). (SRP)
   * Si la temperatura interior cae por debajo del mínimo, activa la resistencia.
   * Si supera el máximo, la apaga. De esta manera, mantiene la temperatura en el rango ideal.
   */
  public execute(context: IProcessContext): void {
    const temp = context.interiorTemp;

    if (temp < this.targetTempRange.min) {
      context.setHeating(true); // Requiere calor
    } else if (temp > this.targetTempRange.max) {
      context.setHeating(false); // Temperatura excedida, apagar
    }
    // Si está dentro del rango, mantiene el estado anterior del calentador
  }
}

/**
 * Fase 1: Escaldado (Blanching)
 * Inmersión inicial en agua caliente para detener la maduración y activar enzimas aromáticas.
 * Rango Térmico: 65°C a 75°C.
 * Rango Humedad: 80% a 95% (Humedad muy alta ya que están sumergidas).
 */
export class EscaldadoPhase extends CuringPhase {
  public name = "Escaldado (Blanching)";
  public targetTempRange = { min: 65, max: 75 };
  public targetHumidityRange = { min: 80, max: 95 };
  public durationSeconds = 30; // 30 segundos de simulación (representa ~3 minutos reales)
}

/**
 * Fase 2: Sudado (Sweating)
 * Fermentación controlada en cajas aisladas térmicamente envueltas en mantas.
 * Rango Térmico: 45°C a 52°C.
 * Rango Humedad: 70% a 85% (Retención de vapor y sudor de las vainas).
 */
export class SudadoPhase extends CuringPhase {
  public name = "Sudado (Sweating)";
  public targetTempRange = { min: 45, max: 52 };
  public targetHumidityRange = { min: 70, max: 85 };
  public durationSeconds = 60; // 60 segundos de simulación (representa ~7 a 10 días reales)
}

/**
 * Fase 3: Secado (Drying)
 * Exposición lenta al aire y sol para reducir la humedad y evitar hongos.
 * Rango Térmico: 30°C a 35°C.
 * Rango Humedad: 25% a 35% (Reducción drástica del agua interna).
 */
export class SecadoPhase extends CuringPhase {
  public name = "Secado (Drying)";
  public targetTempRange = { min: 30, max: 35 };
  public targetHumidityRange = { min: 25, max: 35 };
  public durationSeconds = 90; // 90 segundos de simulación (representa ~3 a 4 semanas reales)
}

/**
 * Fase 4: Afinado (Conditioning / Curing)
 * Estabilización y curado aromático final en cajas forradas con papel encerado.
 * Rango Térmico: 15°C a 20°C.
 * Rango Humedad: 15% a 25% (Humedad de equilibrio seca y estable).
 */
export class AfinadoPhase extends CuringPhase {
  public name = "Afinado (Conditioning)";
  public targetTempRange = { min: 15, max: 20 };
  public targetHumidityRange = { min: 15, max: 25 };
  public durationSeconds = 120; // 120 segundos de simulación (representa ~1 a 2 meses reales)
}

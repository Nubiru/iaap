import { EscaldadoPhase, type IProcessContext } from '@/domain';

/**
 * Helper: crea un contexto que captura la última orden de calefacción emitida.
 */
function makeContext(interiorTemp: number): {
  context: IProcessContext;
  heating: () => boolean | null;
} {
  let heating: boolean | null = null;
  const context: IProcessContext = {
    interiorTemp,
    exteriorTemp: 22,
    humidity: 80,
    setHeating: (active: boolean) => {
      heating = active;
    },
  };
  return { context, heating: () => heating };
}

describe('CuringPhase.execute (histéresis del termostato)', () => {
  // Escaldado: rango 65–75 °C
  it('enciende la resistencia si la temperatura cae por debajo del mínimo', () => {
    const phase = new EscaldadoPhase();
    const { context, heating } = makeContext(60); // < 65
    phase.execute(context);
    expect(heating()).toBe(true);
  });

  it('apaga la resistencia si la temperatura supera el máximo', () => {
    const phase = new EscaldadoPhase();
    const { context, heating } = makeContext(80); // > 75
    phase.execute(context);
    expect(heating()).toBe(false);
  });

  it('mantiene el estado anterior dentro del rango (banda de histéresis)', () => {
    const phase = new EscaldadoPhase();
    const { context, heating } = makeContext(70); // dentro de 65–75
    phase.execute(context);
    expect(heating()).toBeNull(); // no se emite ninguna orden
  });

  it('expone metas climáticas inmutables por fase', () => {
    const phase = new EscaldadoPhase();
    expect(phase.targetTempRange).toEqual({ min: 65, max: 75 });
    expect(phase.targetHumidityRange).toEqual({ min: 80, max: 95 });
    expect(phase.durationSeconds).toBe(30);
  });
});

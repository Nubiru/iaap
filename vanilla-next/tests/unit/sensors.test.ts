import { HumiditySensor, TemperatureSensor } from '@/domain';

describe('Sensor (base, herencia + calibración)', () => {
  it('lee el valor crudo redondeado a 1 decimal', () => {
    const s = new TemperatureSensor('Interior', 20.04);
    expect(s.read()).toBe(20);
  });

  it('aplica el offset de calibración heredado', () => {
    const s = new TemperatureSensor('Interior', 20);
    s.calibrate(2.5);
    expect(s.getOffset()).toBe(2.5);
    expect(s.read()).toBe(22.5);
  });

  it('setRawValue separa el simulador físico de la lectura del dispositivo', () => {
    const s = new TemperatureSensor('Interior', 20);
    s.setRawValue(70);
    expect(s.getRawValue()).toBe(70);
    expect(s.read()).toBe(70);
  });
});

describe('HumiditySensor (LSP: override seguro de read)', () => {
  it('se mantiene sustituible por su base sin romper el contrato ISensor', () => {
    const s = new HumiditySensor('Humedad', 55);
    expect(s.read()).toBe(55);
    expect(s.getName()).toBe('Humedad');
  });

  it('clampea por encima de 100% aun con calibración excesiva', () => {
    const s = new HumiditySensor('Humedad', 95);
    s.calibrate(20); // 95 + 20 = 115 -> debe limitarse a 100
    expect(s.read()).toBe(100);
  });

  it('clampea por debajo de 0% aun con offset negativo', () => {
    const s = new HumiditySensor('Humedad', 5);
    s.calibrate(-20); // 5 - 20 = -15 -> debe limitarse a 0
    expect(s.read()).toBe(0);
  });

  it('la temperatura NO se clampea (comportamiento específico de cada subtipo)', () => {
    const t = new TemperatureSensor('Interior', 95);
    t.calibrate(20);
    expect(t.read()).toBe(115);
  });
});

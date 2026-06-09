import { ActuatorFactory, PhaseFactory, SensorFactory } from '@/application';
import { HeatingResistanceRelay, HumiditySensor, TemperatureSensor } from '@/domain';

describe('SensorFactory (Factory Pattern)', () => {
  const factory = new SensorFactory();

  it('crea un TemperatureSensor', () => {
    const s = factory.create({ type: 'temperature', name: 'T', initialValue: 20 });
    expect(s).toBeInstanceOf(TemperatureSensor);
    expect(s.read()).toBe(20);
  });

  it('crea un HumiditySensor (con su clamp)', () => {
    const s = factory.create({ type: 'humidity', name: 'H', initialValue: 120 });
    expect(s).toBeInstanceOf(HumiditySensor);
    expect(s.read()).toBe(100); // clamp 0–100
  });
});

describe('ActuatorFactory (Factory Pattern)', () => {
  it('crea un relé calefactor', () => {
    const a = new ActuatorFactory().create('heater', 'Relé');
    expect(a).toBeInstanceOf(HeatingResistanceRelay);
    expect(a.getName()).toBe('Relé');
  });
});

describe('PhaseFactory (Factory Pattern + OCP)', () => {
  const factory = new PhaseFactory();

  it('crea una fase por clave', () => {
    expect(factory.create('escaldado').name).toContain('Escaldado');
    expect(factory.create('afinado').name).toContain('Afinado');
  });

  it('arma la secuencia por defecto en orden canónico', () => {
    const seq = factory.createDefaultSequence();
    expect(seq.map((p) => p.name)).toEqual([
      expect.stringContaining('Escaldado'),
      expect.stringContaining('Sudado'),
      expect.stringContaining('Secado'),
      expect.stringContaining('Afinado'),
    ]);
  });
});

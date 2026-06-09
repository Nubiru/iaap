import { PhaseFactory } from '@/application';
import {
  HeatingResistanceRelay,
  HumiditySensor,
  TemperatureSensor,
  VanillaProductionController,
} from '@/domain';
import { InMemoryTelemetryRepository } from '@/infrastructure/persistence/InMemoryTelemetryRepository';

function makeController(interiorTemp = 60) {
  const interior = new TemperatureSensor('Interior', interiorTemp);
  const exterior = new TemperatureSensor('Exterior', 22);
  const humidity = new HumiditySensor('Humedad', 80);
  const heater = new HeatingResistanceRelay('Relé');
  const sequence = new PhaseFactory().createDefaultSequence();
  const repo = new InMemoryTelemetryRepository();
  const controller = new VanillaProductionController(
    interior,
    exterior,
    humidity,
    heater,
    sequence,
    repo,
  );
  return { controller, interior, heater, repo };
}

describe('VanillaProductionController (DIP + orquestación)', () => {
  it('arranca en la primera fase (Escaldado)', () => {
    const { controller } = makeController();
    expect(controller.getActivePhaseIndex()).toBe(0);
    expect(controller.getActivePhase().name).toContain('Escaldado');
    expect(controller.isSystemRunning()).toBe(false);
  });

  it('start() pone el sistema en marcha', () => {
    const { controller } = makeController();
    controller.start();
    expect(controller.isSystemRunning()).toBe(true);
  });

  it('aplica la histéresis de la fase: enciende el calefactor bajo el mínimo', () => {
    const { controller, heater } = makeController(60); // Escaldado min 65
    controller.start();
    controller.tick();
    expect(heater.isOn()).toBe(true);
  });

  it('no ejecuta el lazo de control si está detenido (tick pasivo)', () => {
    const { controller, heater } = makeController(60);
    controller.tick(); // sin start()
    expect(heater.isOn()).toBe(false);
    expect(controller.getElapsedSeconds()).toBe(0);
  });

  it('transiciona automáticamente a la siguiente fase al cumplir la duración', () => {
    const { controller } = makeController();
    controller.start();
    const duration = controller.getActivePhase().durationSeconds; // Escaldado = 30
    for (let i = 0; i < duration; i++) {
      controller.tick();
    }
    expect(controller.getActivePhaseIndex()).toBe(1);
    expect(controller.getActivePhase().name).toContain('Sudado');
    expect(controller.getElapsedSeconds()).toBe(0);
  });

  it('stop() apaga el calefactor por seguridad', () => {
    const { controller, heater } = makeController(60);
    controller.start();
    controller.tick();
    expect(heater.isOn()).toBe(true);
    controller.stop();
    expect(heater.isOn()).toBe(false);
    expect(controller.isSystemRunning()).toBe(false);
  });

  it('reset() vuelve a la fase inicial', () => {
    const { controller } = makeController();
    controller.start();
    controller.jumpToPhase(2);
    expect(controller.getActivePhaseIndex()).toBe(2);
    controller.reset();
    expect(controller.getActivePhaseIndex()).toBe(0);
  });

  it('persiste telemetría a través del repositorio (Repository Pattern)', async () => {
    const { controller, repo } = makeController();
    controller.start();
    controller.tick();
    const recent = await repo.findRecent(10);
    expect(recent.length).toBeGreaterThan(0);
    expect(recent[0]).toHaveProperty('interiorTemp');
  });

  it('notifica a los observadores suscriptos (Observer)', () => {
    const { controller } = makeController();
    let calls = 0;
    const unsubscribe = controller.subscribe(() => {
      calls++;
    });
    controller.start(); // notifica
    controller.tick(); // notifica
    expect(calls).toBeGreaterThanOrEqual(2);

    unsubscribe();
    const before = calls;
    controller.tick();
    expect(calls).toBe(before); // ya no recibe notificaciones
  });
});

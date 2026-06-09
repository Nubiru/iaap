import { createSimulationGraph, SimulationConfig } from '@/application';
import { VanillaProductionController } from '@/domain';
import { InMemoryTelemetryRepository } from '@/infrastructure/persistence/InMemoryTelemetryRepository';

describe('SimulationConfig (Singleton Pattern)', () => {
  afterEach(() => SimulationConfig.resetForTests());

  it('devuelve siempre la misma instancia', () => {
    const a = SimulationConfig.getInstance();
    const b = SimulationConfig.getInstance();
    expect(a).toBe(b);
  });

  it('comparte el estado global entre llamadas', () => {
    SimulationConfig.getInstance().tickIntervalMs = 250;
    expect(SimulationConfig.getInstance().tickIntervalMs).toBe(250);
  });
});

describe('createSimulationGraph (Composition Root / DI)', () => {
  afterEach(() => SimulationConfig.resetForTests());

  it('cablea un controlador funcional con las fábricas', () => {
    const repo = new InMemoryTelemetryRepository();
    const graph = createSimulationGraph(repo);
    expect(graph.controller).toBeInstanceOf(VanillaProductionController);
    expect(graph.controller.getSequence()).toHaveLength(4);
    expect(graph.sensors.interior.getName()).toBe('Temp. Interior');
    expect(graph.heater.getName()).toBe('Relé Calefactor');
  });

  it('respeta la configuración (Singleton) inyectada por defecto', () => {
    const expected = SimulationConfig.getInstance().sensors.interior.initialValue;
    const repo = new InMemoryTelemetryRepository();
    const graph = createSimulationGraph(repo);
    expect(graph.sensors.interior.read()).toBe(expected);
  });

  it('el grafo es operable de punta a punta (start + tick)', async () => {
    const repo = new InMemoryTelemetryRepository();
    const { controller } = createSimulationGraph(repo);
    controller.start();
    controller.tick();
    const recent = await repo.findRecent(5);
    expect(recent.length).toBeGreaterThan(0);
  });
});

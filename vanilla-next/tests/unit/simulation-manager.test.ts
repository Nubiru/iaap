import { SimulationManager } from '@/application';
import { InMemoryRunRepository } from '@/infrastructure/persistence/InMemoryRunRepository';
import { InMemoryTelemetryRepository } from '@/infrastructure/persistence/InMemoryTelemetryRepository';

function makeManager() {
  const telemetry = new InMemoryTelemetryRepository();
  const runs = new InMemoryRunRepository();
  const manager = new SimulationManager(telemetry, runs);
  return { manager, telemetry, runs };
}

describe('SimulationManager (motor server-authoritative)', () => {
  it('getState expone el snapshot inicial', () => {
    const { manager } = makeManager();
    const s = manager.getState();
    expect(s.isRunning).toBe(false);
    expect(s.phases).toHaveLength(4);
    expect(s.activePhaseIndex).toBe(0);
    expect(s.readings.interiorTemp).toBe(20);
    manager.dispose();
  });

  it('start() crea una corrida y pone el sistema en marcha', async () => {
    const { manager, runs } = makeManager();
    await manager.start({ autoTick: false });
    const s = manager.getState();
    expect(s.isRunning).toBe(true);
    expect(s.runId).not.toBeNull();
    const active = await runs.findActive();
    expect(active?.status).toBe('RUNNING');
    manager.dispose();
  });

  it('tick() corre la física: el calefactor calienta la cámara', async () => {
    const { manager } = makeManager();
    await manager.start({ autoTick: false });
    manager.tick();
    expect(manager.getState().heater.on).toBe(true);
    const before = manager.getState().readings.interiorTemp;
    manager.tick();
    manager.tick();
    expect(manager.getState().readings.interiorTemp).toBeGreaterThan(before);
    manager.dispose();
  });

  it('persiste telemetría en cada tick (Repository)', async () => {
    const { manager, telemetry } = makeManager();
    await manager.start({ autoTick: false });
    manager.tick();
    const recent = await telemetry.findRecent(10);
    expect(recent.length).toBeGreaterThan(0);
    manager.dispose();
  });

  it('notifica a observadores (Observer) en cada cambio', async () => {
    const { manager } = makeManager();
    let calls = 0;
    const unsub = manager.subscribe(() => {
      calls++;
    });
    await manager.start({ autoTick: false });
    manager.tick();
    expect(calls).toBeGreaterThanOrEqual(2);
    unsub();
    manager.dispose();
  });

  it('calibrate ajusta el offset y la lectura', () => {
    const { manager } = makeManager();
    manager.calibrate('interior', 5);
    expect(manager.getState().offsets.interior).toBe(5);
    expect(manager.getState().readings.interiorTemp).toBe(25);
    manager.dispose();
  });

  it('setEnvironment cambia la temperatura exterior', () => {
    const { manager } = makeManager();
    manager.setEnvironment({ exteriorTemp: 35 });
    expect(manager.getState().readings.exteriorTemp).toBe(35);
    manager.dispose();
  });

  it('setManualOverride fuerza el estado del calefactor', () => {
    const { manager } = makeManager();
    manager.setManualOverride(true);
    const s = manager.getState();
    expect(s.heater.manualOverride).toBe(true);
    expect(s.heater.on).toBe(true);
    manager.dispose();
  });

  it('stop() finaliza la corrida (STOPPED) con finishedAt', async () => {
    const { manager, runs } = makeManager();
    await manager.start({ autoTick: false });
    const runId = manager.getState().runId;
    expect(runId).not.toBeNull();
    await manager.stop();
    expect(manager.getState().isRunning).toBe(false);
    const run = runId ? await runs.findById(runId) : null;
    expect(run?.status).toBe('STOPPED');
    expect(run?.finishedAt).not.toBeNull();
    manager.dispose();
  });
});

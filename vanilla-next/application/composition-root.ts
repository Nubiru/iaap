import type { IActuator, ITelemetryRepository, Sensor } from '@/domain';
import { VanillaProductionController } from '@/domain';
import { ActuatorFactory, PhaseFactory, SensorFactory } from './factories';
import { SimulationConfig } from './SimulationConfig';

/**
 * Grafo de objetos cableado del sistema. Expone el controlador y las piezas que
 * el motor de simulación necesita manipular (sensores y actuador). Los sensores
 * se exponen como `Sensor` (base concreta) para que el simulador climático pueda
 * escribir su valor físico; el controlador internamente solo ve `ISensor` (DIP).
 */
export interface SimulationGraph {
  controller: VanillaProductionController;
  sensors: {
    interior: Sensor;
    exterior: Sensor;
    humidity: Sensor;
  };
  heater: IActuator;
}

/**
 * Composition Root (Inyección de Dependencias).
 *
 * Único lugar del sistema donde se construye y "cablea" el grafo de objetos:
 * las fábricas crean las piezas concretas y se inyectan al controlador. El
 * resto del código depende solo de abstracciones (DIP). El repositorio de
 * telemetría se recibe desde afuera para poder usar la implementación en
 * memoria (tests/dev) o Prisma (Fase 3) sin cambiar este código.
 */
export function createSimulationGraph(
  telemetryRepo: ITelemetryRepository,
  config: SimulationConfig = SimulationConfig.getInstance(),
): SimulationGraph {
  const sensorFactory = new SensorFactory();
  const actuatorFactory = new ActuatorFactory();
  const phaseFactory = new PhaseFactory();

  const interior = sensorFactory.create({
    type: 'temperature',
    name: config.sensors.interior.name,
    initialValue: config.sensors.interior.initialValue,
  });
  const exterior = sensorFactory.create({
    type: 'temperature',
    name: config.sensors.exterior.name,
    initialValue: config.sensors.exterior.initialValue,
  });
  const humidity = sensorFactory.create({
    type: 'humidity',
    name: config.sensors.humidity.name,
    initialValue: config.sensors.humidity.initialValue,
  });

  const heater = actuatorFactory.create('heater', 'Relé Calefactor');
  const sequence = phaseFactory.createDefaultSequence();

  const controller = new VanillaProductionController(
    interior,
    exterior,
    humidity,
    heater,
    sequence,
    telemetryRepo,
  );

  return {
    controller,
    sensors: { interior, exterior, humidity },
    heater,
  };
}

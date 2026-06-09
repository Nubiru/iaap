// Contracts

// Actuators
export { HeatingResistanceRelay } from './actuators/HeatingResistanceRelay';
// Controller
export { VanillaProductionController } from './controller/VanillaProductionController';
export type {
  IActuator,
  IProcessContext,
  IProcessingPhase,
  IRunRepository,
  ISensor,
  ITelemetryRepository,
  ProductionRun,
} from './interfaces';
// Phases
export {
  AfinadoPhase,
  CuringPhase,
  EscaldadoPhase,
  SecadoPhase,
  SudadoPhase,
} from './phases';
export { HumiditySensor } from './sensors/HumiditySensor';
// Sensors
export { Sensor } from './sensors/Sensor';
export { TemperatureSensor } from './sensors/TemperatureSensor';
export type { Range } from './shared/Range';
export type { Observer } from './shared/Subject';
// Shared value objects & types
export { Subject } from './shared/Subject';
export type { TelemetryEntry, TelemetryLevel } from './shared/telemetry';
export type { User, UserRole } from './shared/user';

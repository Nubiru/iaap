import { z } from 'zod';

/**
 * Esquema de validación de comandos de control de la simulación. (Zod)
 * Es el contrato de entrada del Controller HTTP (`POST /api/simulation`).
 */
export const simulationCommandSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('start') }),
  z.object({ action: z.literal('stop') }),
  z.object({ action: z.literal('reset') }),
  z.object({ action: z.literal('jumpToPhase'), index: z.number().int().min(0) }),
  z.object({
    action: z.literal('calibrate'),
    sensor: z.enum(['interior', 'humidity']),
    offset: z.number().min(-50).max(50),
  }),
  z.object({ action: z.literal('setManualOverride'), state: z.union([z.boolean(), z.null()]) }),
  z.object({
    action: z.literal('setEnvironment'),
    exteriorTemp: z.number().min(-20).max(120).optional(),
    exteriorHumidity: z.number().min(0).max(100).optional(),
  }),
]);

export type SimulationCommand = z.infer<typeof simulationCommandSchema>;

/** Acciones reservadas al rol TECHNICIAN (autorización). */
export const TECHNICIAN_ACTIONS: ReadonlySet<SimulationCommand['action']> = new Set([
  'jumpToPhase',
  'calibrate',
  'setManualOverride',
]);

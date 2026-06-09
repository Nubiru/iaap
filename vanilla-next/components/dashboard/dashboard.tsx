'use client';

import { AlertTriangle, Leaf, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useSimulation } from '@/hooks/use-simulation';
import { useTelemetry } from '@/hooks/use-telemetry';
import { ActuatorPanel } from './actuator-panel';
import { CalibrationPanel } from './calibration-panel';
import { ControlBar } from './control-bar';
import { EnvironmentSliders } from './environment-sliders';
import { PatternsExplorer } from './patterns-explorer';
import { PhaseProgress } from './phase-progress';
import { RoleToggle } from './role-toggle';
import { SensorCards } from './sensor-cards';
import { TelemetryChart } from './telemetry-chart';
import { TelemetryTable } from './telemetry-table';

/**
 * Raíz de la View (cliente). Consume el estado en vivo (SSE) y el historial de
 * telemetría, y compone el dashboard. Toda interacción pasa por `dispatch`, que
 * envía comandos al Controller con el rol actual.
 */
export function Dashboard() {
  const { state, connection, error, dispatch, clearError } = useSimulation();
  // El historial se refresca al avanzar el reloj de la simulación.
  const telemetry = useTelemetry(state ? state.elapsedSeconds + state.activePhaseIndex * 1000 : 0);

  return (
    <div className="mx-auto min-h-screen max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
            <Leaf className="size-5" />
          </span>
          <div>
            <h1 className="text-xl font-semibold leading-tight">Vainilla Gold · Curado</h1>
            <p className="text-sm text-muted-foreground">
              Simulador server-authoritative · Next.js + 6 patrones de diseño
            </p>
          </div>
        </div>
        <RoleToggle />
      </header>

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          <AlertTriangle className="size-4 shrink-0" />
          <span className="flex-1">{error}</span>
          <Button size="icon-xs" variant="ghost" onClick={clearError}>
            <X />
          </Button>
        </div>
      )}

      {!state ? (
        <div className="flex h-64 items-center justify-center text-muted-foreground">
          Conectando con el motor de simulación…
        </div>
      ) : (
        <Tabs defaultValue="panel">
          <TabsList>
            <TabsTrigger value="panel">Panel</TabsTrigger>
            <TabsTrigger value="patrones">Patrones</TabsTrigger>
          </TabsList>

          <TabsContent value="panel" className="space-y-6">
            <ControlBar state={state} connection={connection} dispatch={dispatch} />
            <SensorCards state={state} />
            <PhaseProgress state={state} dispatch={dispatch} />
            <div className="grid gap-4 lg:grid-cols-3">
              <ActuatorPanel state={state} dispatch={dispatch} />
              <EnvironmentSliders state={state} dispatch={dispatch} />
              <CalibrationPanel state={state} dispatch={dispatch} />
            </div>
            <TelemetryChart entries={telemetry} />
            <TelemetryTable entries={telemetry} />
          </TabsContent>

          <TabsContent value="patrones">
            <PatternsExplorer />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

'use client';

import { Check, SkipForward } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useRole } from '@/hooks/use-role';
import type { SimulationCommand, SimulationState } from '@/lib/types';
import { cn } from '@/lib/utils';

interface PhaseProgressProps {
  state: SimulationState;
  dispatch: (command: SimulationCommand) => Promise<boolean>;
}

/**
 * Secuencia de fases del curado (patrón State del dominio) como un stepper, con
 * el progreso dentro de la fase activa. El salto manual de fase es una acción
 * reservada al rol TECHNICIAN.
 */
export function PhaseProgress({ state, dispatch }: PhaseProgressProps) {
  const { isTechnician } = useRole();
  const active = state.phases[state.activePhaseIndex];
  const pct = active ? Math.min(100, (state.elapsedSeconds / active.durationSeconds) * 100) : 0;

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>Secuencia de fases</CardTitle>
        <Badge variant="secondary">
          {state.activePhaseIndex + 1} / {state.phases.length}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {state.phases.map((phase, index) => {
            const done = index < state.activePhaseIndex;
            const current = index === state.activePhaseIndex;
            return (
              <li
                key={phase.index}
                className={cn(
                  'rounded-lg border p-3 transition-colors',
                  current && 'border-primary bg-primary/5',
                  done && 'opacity-60',
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="flex size-5 items-center justify-center rounded-full bg-muted text-xs font-medium">
                    {done ? <Check className="size-3" /> : index + 1}
                  </span>
                  {isTechnician && !current && (
                    <Button
                      size="icon-xs"
                      variant="ghost"
                      title="Saltar a esta fase"
                      onClick={() => dispatch({ action: 'jumpToPhase', index })}
                    >
                      <SkipForward />
                    </Button>
                  )}
                </div>
                <p className="mt-1.5 text-sm font-medium leading-tight">{phase.name}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {phase.targetTempRange.min}–{phase.targetTempRange.max}°C ·{' '}
                  {phase.durationSeconds}s
                </p>
              </li>
            );
          })}
        </ol>

        <div className="space-y-1">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{active?.name}</span>
            <span className="font-mono tabular-nums">
              {state.elapsedSeconds}s / {active?.durationSeconds}s
            </span>
          </div>
          <Progress value={pct} />
        </div>
      </CardContent>
    </Card>
  );
}

'use client';

import { Flame, Power } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useRole } from '@/hooks/use-role';
import type { SimulationCommand, SimulationState } from '@/lib/types';
import { cn } from '@/lib/utils';

interface ActuatorPanelProps {
  state: SimulationState;
  dispatch: (command: SimulationCommand) => Promise<boolean>;
}

/**
 * Estado del actuador (resistencia calefactora) y override manual. El lazo de
 * control automático enciende/apaga el calefactor por histéresis; el TECHNICIAN
 * puede forzar ON/OFF o devolverlo a automático.
 */
export function ActuatorPanel({ state, dispatch }: ActuatorPanelProps) {
  const { isTechnician } = useRole();
  const { heater } = state;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Flame
            className={cn('size-4', heater.on ? 'text-orange-500' : 'text-muted-foreground')}
          />
          {heater.name}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Estado</span>
          <Badge variant={heater.on ? 'warning' : 'secondary'}>
            {heater.on ? 'ENCENDIDO' : 'APAGADO'}
          </Badge>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Modo</span>
          <Badge variant={heater.manualOverride ? 'default' : 'outline'}>
            {heater.manualOverride ? 'Manual' : 'Automático'}
          </Badge>
        </div>

        {isTechnician ? (
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              className="border-orange-500/30 bg-orange-500/15 text-orange-600 hover:bg-orange-500/25 dark:text-orange-400"
              onClick={() => dispatch({ action: 'setManualOverride', state: true })}
            >
              <Flame /> Forzar ON
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => dispatch({ action: 'setManualOverride', state: false })}
            >
              <Power /> Forzar OFF
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => dispatch({ action: 'setManualOverride', state: null })}
            >
              Auto
            </Button>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            El control manual del calefactor requiere rol Técnico.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

'use client';

import { SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { useRole } from '@/hooks/use-role';
import type { SensorKey, SimulationCommand, SimulationState } from '@/lib/types';

interface CalibrationPanelProps {
  state: SimulationState;
  dispatch: (command: SimulationCommand) => Promise<boolean>;
}

/**
 * Calibración de sensores: aplica un offset a la lectura cruda (acción reservada
 * al rol TECHNICIAN). Demuestra a la vez la autorización por rol y el método
 * `calibrate` del dominio (LSP: todo `Sensor` lo soporta).
 */
export function CalibrationPanel({ state, dispatch }: CalibrationPanelProps) {
  const { isTechnician } = useRole();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <SlidersHorizontal className="size-4" />
          Calibración de sensores
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {isTechnician ? (
          <>
            <OffsetSlider
              label="Sensor interior"
              sensor="interior"
              value={state.offsets.interior}
              dispatch={dispatch}
            />
            <OffsetSlider
              label="Sensor de humedad"
              sensor="humidity"
              value={state.offsets.humidity}
              dispatch={dispatch}
            />
          </>
        ) : (
          <p className="text-xs text-muted-foreground">La calibración requiere rol Técnico.</p>
        )}
      </CardContent>
    </Card>
  );
}

interface OffsetSliderProps {
  label: string;
  sensor: SensorKey;
  value: number;
  dispatch: (command: SimulationCommand) => Promise<boolean>;
}

function OffsetSlider({ label, sensor, value, dispatch }: OffsetSliderProps) {
  const [local, setLocal] = useState(value);
  useEffect(() => setLocal(value), [value]);

  return (
    <div className="space-y-2">
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-mono tabular-nums">
          offset {local > 0 ? '+' : ''}
          {local.toFixed(1)}
        </span>
      </div>
      <Slider
        min={-10}
        max={10}
        step={0.5}
        value={local}
        onValueChange={(v) => setLocal(Array.isArray(v) ? v[0] : v)}
        onValueCommitted={(v) =>
          dispatch({ action: 'calibrate', sensor, offset: Array.isArray(v) ? v[0] : v })
        }
      />
    </div>
  );
}

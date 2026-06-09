'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import type { SimulationCommand, SimulationState } from '@/lib/types';

interface EnvironmentSlidersProps {
  state: SimulationState;
  dispatch: (command: SimulationCommand) => Promise<boolean>;
}

/**
 * Controles del entorno simulado (temperatura y humedad exteriores). Alimentan
 * el `ClimateSimulator` del servidor vía `setEnvironment`. Acción de OPERATOR:
 * cambiar el entorno no requiere rol Técnico.
 */
export function EnvironmentSliders({ state, dispatch }: EnvironmentSlidersProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Entorno simulado</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <EnvSlider
          label="Temperatura exterior"
          unit="°C"
          min={-20}
          max={120}
          step={1}
          value={state.environment.exteriorTemp}
          onCommit={(v) => dispatch({ action: 'setEnvironment', exteriorTemp: v })}
        />
        <EnvSlider
          label="Humedad exterior"
          unit="%"
          min={0}
          max={100}
          step={1}
          value={state.environment.exteriorHumidity}
          onCommit={(v) => dispatch({ action: 'setEnvironment', exteriorHumidity: v })}
        />
      </CardContent>
    </Card>
  );
}

interface EnvSliderProps {
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onCommit: (value: number) => void;
}

function EnvSlider({ label, unit, min, max, step, value, onCommit }: EnvSliderProps) {
  // Estado local para arrastre fluido; el servidor se actualiza al soltar.
  const [local, setLocal] = useState(value);
  useEffect(() => setLocal(value), [value]);

  return (
    <div className="space-y-2">
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-mono tabular-nums">
          {Math.round(local)}
          {unit}
        </span>
      </div>
      <Slider
        min={min}
        max={max}
        step={step}
        value={local}
        onValueChange={(v) => setLocal(Array.isArray(v) ? v[0] : v)}
        onValueCommitted={(v) => onCommit(Array.isArray(v) ? v[0] : v)}
      />
    </div>
  );
}

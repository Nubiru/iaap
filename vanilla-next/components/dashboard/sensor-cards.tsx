'use client';

import { Droplets, Thermometer, ThermometerSnowflake } from 'lucide-react';
import type * as React from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { PhaseInfo, Range, SimulationState } from '@/lib/types';

function inRange(value: number, range: Range): boolean {
  return value >= range.min && value <= range.max;
}

/**
 * Tarjetas de lectura de sensores. Comparan la lectura actual contra el rango
 * objetivo de la fase activa (cuando aplica) y señalan si está dentro o fuera.
 */
export function SensorCards({ state }: { state: SimulationState }) {
  const phase: PhaseInfo | undefined = state.phases[state.activePhaseIndex];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <SensorCard
        icon={<Thermometer className="text-amber-500" />}
        title="Temperatura interior"
        value={state.readings.interiorTemp}
        unit="°C"
        range={phase?.targetTempRange}
        offset={state.offsets.interior}
      />
      <SensorCard
        icon={<Droplets className="text-sky-500" />}
        title="Humedad"
        value={state.readings.humidity}
        unit="%"
        range={phase?.targetHumidityRange}
        offset={state.offsets.humidity}
      />
      <SensorCard
        icon={<ThermometerSnowflake className="text-slate-400" />}
        title="Temperatura exterior"
        value={state.readings.exteriorTemp}
        unit="°C"
      />
    </div>
  );
}

interface SensorCardProps {
  icon: React.ReactNode;
  title: string;
  value: number;
  unit: string;
  range?: Range;
  offset?: number;
}

function SensorCard({ icon, title, value, unit, range, offset }: SensorCardProps) {
  const ok = range ? inRange(value, range) : null;

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground [&_svg]:size-4">
          {icon}
          {title}
        </CardTitle>
        {ok !== null && (
          <Badge variant={ok ? 'success' : 'warning'}>{ok ? 'En rango' : 'Fuera de rango'}</Badge>
        )}
      </CardHeader>
      <CardContent>
        <div className="flex items-baseline gap-1">
          <span className="font-mono text-3xl font-semibold tabular-nums">{value.toFixed(1)}</span>
          <span className="text-lg text-muted-foreground">{unit}</span>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {range
            ? `Objetivo ${range.min}–${range.max}${unit}`
            : 'Variable de entorno (sin objetivo)'}
          {offset !== undefined && offset !== 0 && (
            <span className="ml-1 text-amber-500">
              · offset {offset > 0 ? '+' : ''}
              {offset}
            </span>
          )}
        </p>
      </CardContent>
    </Card>
  );
}

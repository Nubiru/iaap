'use client';

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { TelemetryEntry } from '@/lib/types';

/**
 * Gráfica de telemetría en el tiempo (recharts). Lee el historial persistido por
 * el Repository y lo presenta cronológicamente: temperaturas interior/exterior
 * y humedad. Es solo de lectura — refleja lo que el motor ya escribió.
 */
export function TelemetryChart({ entries }: { entries: TelemetryEntry[] }) {
  // El repositorio devuelve lo más reciente primero; la gráfica va de viejo a nuevo.
  const data = [...entries].reverse().map((e) => ({
    t: new Date(e.timestamp).toLocaleTimeString('es', { minute: '2-digit', second: '2-digit' }),
    interior: Number(e.interiorTemp.toFixed(1)),
    exterior: Number(e.exteriorTemp.toFixed(1)),
    humedad: Number(e.humidity.toFixed(1)),
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Telemetría en el tiempo</CardTitle>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            Sin datos todavía. Inicia una corrida para ver la telemetría.
          </p>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  dataKey="t"
                  tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                  minTickGap={24}
                />
                <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                <Tooltip
                  contentStyle={{
                    background: 'var(--popover)',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    fontSize: 12,
                    color: 'var(--popover-foreground)',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                  type="monotone"
                  dataKey="interior"
                  name="Interior °C"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="exterior"
                  name="Exterior °C"
                  stroke="#94a3b8"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="humedad"
                  name="Humedad %"
                  stroke="#38bdf8"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

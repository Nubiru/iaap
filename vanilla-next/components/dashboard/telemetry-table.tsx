'use client';

import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { TelemetryEntry, TelemetryLevel } from '@/lib/types';

const levelVariant: Record<TelemetryLevel, 'secondary' | 'success' | 'warning' | 'destructive'> = {
  INFO: 'secondary',
  SUCCESS: 'success',
  WARNING: 'warning',
  ERROR: 'destructive',
};

/**
 * Historial de telemetría (lo más reciente primero) leído del Repository.
 * Cada fila es un evento o muestra persistida por el controlador en el servidor.
 */
export function TelemetryTable({ entries }: { entries: TelemetryEntry[] }) {
  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <CardTitle>Historial de telemetría</CardTitle>
      </CardHeader>
      <ScrollArea className="h-80">
        <Table>
          <TableHeader className="sticky top-0 bg-card">
            <TableRow>
              <TableHead>Hora</TableHead>
              <TableHead>Nivel</TableHead>
              <TableHead>Fase</TableHead>
              <TableHead className="text-right">Int °C</TableHead>
              <TableHead className="text-right">Hum %</TableHead>
              <TableHead className="text-center">Calef.</TableHead>
              <TableHead>Mensaje</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                  Sin registros.
                </TableCell>
              </TableRow>
            ) : (
              entries.map((e) => (
                <TableRow key={`${e.timestamp}-${e.level}-${e.message}`}>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {new Date(e.timestamp).toLocaleTimeString('es')}
                  </TableCell>
                  <TableCell>
                    <Badge variant={levelVariant[e.level]}>{e.level}</Badge>
                  </TableCell>
                  <TableCell className="text-xs">{e.phase}</TableCell>
                  <TableCell className="text-right font-mono tabular-nums">
                    {e.interiorTemp.toFixed(1)}
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums">
                    {e.humidity.toFixed(1)}
                  </TableCell>
                  <TableCell className="text-center">{e.heaterStatus ? '🔥' : '—'}</TableCell>
                  <TableCell className="max-w-md truncate text-xs text-muted-foreground">
                    {e.message}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </ScrollArea>
    </Card>
  );
}

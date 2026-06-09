import { Boxes, Database, Eye, Factory, Layers, Lock } from 'lucide-react';
import type * as React from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface PatternEntry {
  icon: React.ReactNode;
  name: string;
  category: 'Creacional' | 'Estructural' | 'Comportamiento' | 'Arquitectura';
  summary: string;
  files: string[];
}

const PATTERNS: PatternEntry[] = [
  {
    icon: <Layers className="text-violet-400" />,
    name: 'MVC',
    category: 'Arquitectura',
    summary:
      'La View (este dashboard) habla con el Controller (rutas /api) que despacha al Model (dominio + SimulationManager). La UI nunca toca el dominio directamente.',
    files: ['app/api/simulation/route.ts', 'app/page.tsx', 'application/SimulationManager.ts'],
  },
  {
    icon: <Database className="text-emerald-400" />,
    name: 'Repository',
    category: 'Arquitectura',
    summary:
      'El controlador persiste a través de las abstracciones ITelemetryRepository / IRunRepository. La implementación Prisma/SQLite es intercambiable con una en memoria (DIP/LSP).',
    files: [
      'domain/interfaces.ts',
      'infrastructure/persistence/prisma/PrismaTelemetryRepository.ts',
      'infrastructure/persistence/InMemoryRunRepository.ts',
    ],
  },
  {
    icon: <Factory className="text-amber-400" />,
    name: 'Factory',
    category: 'Creacional',
    summary:
      'SensorFactory / ActuatorFactory / PhaseFactory crean los objetos de dominio por tipo, de modo que el composition root no usa `new` sobre clases concretas.',
    files: [
      'application/factories/SensorFactory.ts',
      'application/factories/ActuatorFactory.ts',
      'application/factories/PhaseFactory.ts',
    ],
  },
  {
    icon: <Lock className="text-sky-400" />,
    name: 'Singleton',
    category: 'Creacional',
    summary:
      'Un único motor vivo en el servidor (SimulationManager) cacheado en globalThis, y un único cliente Prisma. Garantiza un solo estado autoritativo de la simulación.',
    files: ['lib/simulation-manager.ts', 'infrastructure/persistence/prisma/client.ts'],
  },
  {
    icon: <Eye className="text-rose-400" />,
    name: 'Observer',
    category: 'Comportamiento',
    summary:
      'SimulationManager extiende Subject y hace notify() en cada tick/comando. El endpoint SSE se suscribe y reenvía el estado; este dashboard se actualiza en vivo.',
    files: [
      'domain/shared/Subject.ts',
      'app/api/simulation/stream/route.ts',
      'hooks/use-simulation.ts',
    ],
  },
  {
    icon: <Boxes className="text-cyan-400" />,
    name: 'Dependency Injection',
    category: 'Arquitectura',
    summary:
      'El controlador recibe sensores, actuador, secuencia de fases y repositorios por constructor. Un composition root cablea todo, así nada construye sus propias dependencias.',
    files: ['application/composition-root.ts', 'domain/controller/VanillaProductionController.ts'],
  },
];

/**
 * Pestaña explicativa: mapea cada patrón de diseño a los archivos donde vive.
 * Hace visible la arquitectura que el resto del dashboard ejercita.
 */
export function PatternsExplorer() {
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Este sistema implementa <strong>6 patrones de diseño</strong> sobre un núcleo SOLID. Cada
        tarjeta enlaza el patrón con los archivos donde se concreta.
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        {PATTERNS.map((p) => (
          <Card key={p.name}>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2 [&_svg]:size-5">
                {p.icon}
                {p.name}
              </CardTitle>
              <Badge variant="outline">{p.category}</Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">{p.summary}</p>
              <ul className="space-y-1">
                {p.files.map((f) => (
                  <li
                    key={f}
                    className="rounded bg-muted px-2 py-1 font-mono text-xs text-foreground/80"
                  >
                    {f}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

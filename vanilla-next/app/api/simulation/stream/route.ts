import { getSimulationManager } from '@/lib/simulation-manager';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Stream SSE del estado de la simulación. (Observer → tiempo real)
 *
 * El `SimulationManager` es un `Subject`; este endpoint se suscribe y reenvía el
 * estado a la UI cada vez que cambia (cada tick o comando), como eventos
 * `text/event-stream`. Al cortarse la conexión, cancela la suscripción.
 */
export async function GET(req: Request) {
  const manager = getSimulationManager();
  const encoder = new TextEncoder();
  let unsubscribe: () => void = () => {};

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = () => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(manager.getState())}\n\n`));
        } catch {
          // El stream ya está cerrado; ignorar.
        }
      };

      send(); // estado inicial inmediato
      unsubscribe = manager.subscribe(send);

      req.signal.addEventListener('abort', () => {
        unsubscribe();
        try {
          controller.close();
        } catch {
          // Ya cerrado.
        }
      });
    },
    cancel() {
      unsubscribe();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}

import type { IProcessingPhase } from '@/domain';
import { AfinadoPhase, EscaldadoPhase, SecadoPhase, SudadoPhase } from '@/domain';

export type PhaseKey = 'escaldado' | 'sudado' | 'secado' | 'afinado';

/**
 * Factory de Fases de curado. (Factory Pattern + OCP)
 * Crea una fase por clave y arma la secuencia por defecto del proceso. El
 * controlador recibe la secuencia ya construida (DI) y no conoce estas clases.
 */
export class PhaseFactory {
  /** Orden canónico del proceso de curado. */
  public static readonly DEFAULT_ORDER: readonly PhaseKey[] = [
    'escaldado',
    'sudado',
    'secado',
    'afinado',
  ];

  public create(key: PhaseKey): IProcessingPhase {
    switch (key) {
      case 'escaldado':
        return new EscaldadoPhase();
      case 'sudado':
        return new SudadoPhase();
      case 'secado':
        return new SecadoPhase();
      case 'afinado':
        return new AfinadoPhase();
      default: {
        const exhaustive: never = key;
        throw new Error(`Fase no soportada: ${exhaustive}`);
      }
    }
  }

  /** Construye la secuencia completa de fases en su orden canónico. */
  public createDefaultSequence(): IProcessingPhase[] {
    return PhaseFactory.DEFAULT_ORDER.map((key) => this.create(key));
  }
}

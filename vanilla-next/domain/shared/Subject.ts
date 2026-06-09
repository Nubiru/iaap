/**
 * Patrón Observer (Subject / Observable).
 *
 * Clase base reutilizable que gestiona la suscripción de observadores y su
 * notificación. Cualquier clase que deba avisar de cambios (p. ej. el
 * controlador hacia la UI) hereda de `Subject` en lugar de reimplementar la
 * lógica de listeners. (DRY + OCP)
 */
export type Observer = () => void;

export abstract class Subject {
  private observers: Observer[] = [];

  /**
   * Suscribe un observador. Devuelve una función para cancelar la suscripción.
   */
  public subscribe(observer: Observer): () => void {
    this.observers.push(observer);
    return () => {
      this.observers = this.observers.filter((o) => o !== observer);
    };
  }

  /**
   * Notifica a todos los observadores suscriptos. Protegido: solo las subclases
   * deciden cuándo emitir.
   */
  protected notify(): void {
    for (const observer of this.observers) {
      observer();
    }
  }

  /**
   * Cantidad de observadores activos (útil para diagnóstico / tests).
   */
  public observerCount(): number {
    return this.observers.length;
  }
}

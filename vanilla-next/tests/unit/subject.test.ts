import { Subject } from '@/domain';

// Subclase mínima para probar la base abstracta Subject (Observer).
class Counter extends Subject {
  public value = 0;
  public increment(): void {
    this.value++;
    this.notify();
  }
}

describe('Subject (patrón Observer)', () => {
  it('notifica a los observadores al emitir', () => {
    const c = new Counter();
    let seen = 0;
    c.subscribe(() => {
      seen = c.value;
    });
    c.increment();
    expect(seen).toBe(1);
  });

  it('soporta múltiples observadores', () => {
    const c = new Counter();
    let a = 0;
    let b = 0;
    c.subscribe(() => {
      a++;
    });
    c.subscribe(() => {
      b++;
    });
    expect(c.observerCount()).toBe(2);
    c.increment();
    expect(a).toBe(1);
    expect(b).toBe(1);
  });

  it('cancela la suscripción con la función devuelta', () => {
    const c = new Counter();
    let calls = 0;
    const unsubscribe = c.subscribe(() => {
      calls++;
    });
    c.increment();
    unsubscribe();
    c.increment();
    expect(calls).toBe(1);
    expect(c.observerCount()).toBe(0);
  });
});

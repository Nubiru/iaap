import type { IActuator, Sensor } from '@/domain';

/**
 * Simulador termodinámico de la cámara de curado. (SRP)
 *
 * Avanza el modelo físico un paso: calcula cómo evolucionan la temperatura y la
 * humedad interiores según el estado del calefactor, la temperatura exterior y
 * la fase activa, y escribe los nuevos valores "crudos" en los sensores.
 *
 * Es el equivalente server-side del bucle de simulación que en el proyecto
 * original vivía dentro del `setInterval` del componente React. Separar esta
 * responsabilidad del controlador mantiene al controlador enfocado en el
 * control de lazo cerrado, no en simular el ambiente.
 */
export class ClimateSimulator {
  constructor(
    private readonly interior: Sensor,
    private readonly humidity: Sensor,
    private readonly exterior: Sensor,
    private readonly heater: IActuator,
  ) {}

  /**
   * @param activePhaseName Nombre de la fase activa (define la humedad objetivo).
   * @param exteriorHumidity Humedad ambiente exterior (slider del entorno).
   */
  public step(activePhaseName: string, exteriorHumidity: number): void {
    const heaterOn = this.heater.isOn();
    const extTemp = this.exterior.read();

    let intTemp = this.interior.getRawValue();
    let intHum = this.humidity.getRawValue();

    if (heaterOn) {
      // Calefactor encendido: la temperatura sube ~1.2 °C por tick.
      intTemp += 1.2;
    } else {
      // Apagado: tiende al equilibrio con el exterior (disipación térmica).
      intTemp += (extTemp - intTemp) * 0.08;
    }

    // La humedad tiende al ambiente, salvo en fases húmedas (vapor intrínseco).
    let targetHumidity = exteriorHumidity;
    if (activePhaseName.includes('Escaldado')) {
      targetHumidity = 88.0;
    } else if (activePhaseName.includes('Sudado')) {
      targetHumidity = 78.0;
    }
    intHum += (targetHumidity - intHum) * 0.12;

    this.interior.setRawValue(Math.round(intTemp * 10) / 10);
    this.humidity.setRawValue(Math.round(intHum * 10) / 10);
  }
}

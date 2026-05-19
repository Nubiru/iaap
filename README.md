# 🍂 Vanilla Gold Curing System - Simulador OOP SOLID

Este proyecto es un simulador industrial interactivo de alto rendimiento para el **Sistema de Producción y Curado de Esencia de Vainilla a partir de la vaina**. El sistema está diseñado en **TypeScript**, **React** y **Vite**, y estructurado bajo los pilares de la **Programación Orientada a Objetos (POO)** y los principios **SOLID**.

---

## 💎 Explicación de la Programación Orientada a Objetos (POO) en este Proyecto

El dominio del sistema de curado (sensores, actuadores, lazo de control y almacenamiento) se encuentra modelado en la carpeta `src/core/`. En lugar de utilizar programación estructurada o procedural, cada entidad física y lógica está representada por una clase autocontenida que interactúa con otras mediante paso de mensajes.

A continuación, se detalla cómo se aplican los **4 pilares fundamentales de la POO** en el código del simulador:

### 1. 🏛️ Abstracción
La abstracción consiste en modelar los objetos concentrándose únicamente en sus características esenciales para el negocio, abstrayéndose de la complejidad de la infraestructura física.
*   **Implementación:** Se define en [interfaces.ts](file:///c:/Users/PC/Documents/FULLSTACK2/POO/iaap/src/core/interfaces.ts). El motor central `VanillaProductionController` no conoce los detalles concretos del hardware. Solo interactúa con las abstracciones `ISensor`, `IActuator`, `IDataLogger` e `IWiFiClient`.
*   **Beneficio:** Si en el futuro el sistema se despliega en un dispositivo IoT físico (ej. ESP32, Raspberry Pi), solo se requiere escribir las implementaciones concretas de esas interfaces, sin necesidad de modificar una sola línea de código del controlador principal.

### 2. 🔒 Encapsulamiento
El encapsulamiento protege el estado interno de los objetos restringiendo el acceso directo a sus variables, permitiendo su modificación u obtención exclusivamente a través de interfaces públicas controladas.
*   **Implementación:** 
    *   En `Sensor` ([sensors.ts](file:///c:/Users/PC/Documents/FULLSTACK2/POO/iaap/src/core/sensors.ts)), las variables críticas `rawValue` y `offset` son `protected`. React y otros componentes no pueden modificarlas arbitrariamente. Para calibrar se debe usar el método público `.calibrate(offset)`, y para leer el valor compensado se usa `.read()`.
    *   En `HeatingResistanceRelay` ([actuators.ts](file:///c:/Users/PC/Documents/FULLSTACK2/POO/iaap/src/core/actuators.ts)), el estado del interruptor eléctrico `active` es `private`. Nadie fuera de la clase puede forzar su estado sin utilizar las funciones de control automatizado o el bypass técnico (`setManualOverride`).

### 3. 🧬 Herencia
La herencia permite estructurar jerarquías de clases compartiendo atributos y comportamientos comunes de una clase base hacia clases secundarias o especializadas, evitando la duplicación de código.
*   **Implementación:** 
    *   **Sensores:** `TemperatureSensor` y `HumiditySensor` heredan de la clase base abstracta `Sensor`. Toda la lógica del cálculo de calibración por offset, asignación de nombre y getters es heredada automáticamente.
    *   **Fases del Proceso:** Las etapas (`EscaldadoPhase`, `SudadoPhase`, `SecadoPhase`, `AfinadoPhase` en [phases.ts](file:///c:/Users/PC/Documents/FULLSTACK2/POO/iaap/src/core/phases.ts)) heredan de la clase abstracta `CuringPhase`. Esta superclase les hereda la lógica común del termostato de lazo cerrado (histéresis térmica).

### 🎭 Polimorfismo
El polimorfismo es la capacidad de objetos de clases diferentes de responder al mismo método ejecutando comportamientos específicos de su propio tipo en tiempo de ejecución.
*   **Implementación:**
    *   **Polimorfismo en Sensores:** El controlador procesa colecciones de tipo `ISensor`. Al solicitar la lectura, invoca polimórficamente `.read()`. Si el objeto en memoria es un `HumiditySensor`, el método está **sobrescrito** (`override`) para restringir matemáticamente los valores en los límites del $0\%$ al $100\%$, independientemente del offset de calibración aplicado, comportamiento que no requiere el `TemperatureSensor`.
    *   **Polimorfismo en Fases (Patrón State):** El controlador tiene una referencia a la interfaz `activePhase: IProcessingPhase`. Al invocar `activePhase.execute(context)`, el runtime ejecuta el algoritmo de histéresis con los parámetros térmicos específicos y comportamientos dinámicos de la fase activa en curso.

---

## 📊 Matriz de Roles y Responsabilidades de las Clases (SOLID)

Cada objeto instanciado en memoria tiene una única razón para cambiar (**SRP**):

| Clase | Responsabilidad de Negocio | Principios SOLID Destacados |
| :--- | :--- | :--- |
| `VanillaProductionController` | Orquestar la secuencia de fases, tiempos transcurridos, flujo de red y lazo cerrado de telemetría. | **DIP:** Recibe sensores y actuadores por inyección de dependencias. |
| `Sensor` | Representar un dispositivo transductor físico de variables analógicas. | **LSP:** Reemplazable de forma transparente por sensores de humedad o temperatura. |
| `HeatingResistanceRelay` | Regular la conmutación eléctrica del actuador de la resistencia térmica. | **ISP / SRP:** Interfaz segregada y limpia de control eléctrico simple. |
| `CuringPhase` | Encapsular las metas climáticas y las lógicas de termostato de cada etapa de maduración. | **OCP:** Extensible para nuevas etapas de secado sin modificar el controlador. |
| `TelemetryLogger` | Gestionar la persistencia e historial del muestreo local de datos en el almacenamiento. | **SRP:** Aísla el guardado de datos locales de la lógica de red inalámbrica. |
| `MockWiFiClient` | Administrar el estado de la conexión inalámbrica y simular peticiones síncronas de telemetría. | **DIP / SRP:** Permite desacoplar el envío remoto de datos del dispositivo. |

### 📐 Diagrama de Clases UML (Estructura y Relaciones POO)

El siguiente diagrama representa las clases del dominio, sus atributos, métodos principales y cómo se relacionan entre sí mediante abstracciones e inyección de dependencias:

```mermaid
classDiagram
    direction TB
    
    class ISensor~T~ {
        <<interface>>
        +read() T
        +getName() string
        +calibrate(offset: number) void
    }
    
    class IActuator {
        <<interface>>
        +turnOn() void
        +turnOff() void
        +isOn() boolean
        +getName() string
    }
    
    class IWiFiClient {
        <<interface>>
        +connect() Promise~boolean~
        +disconnect() void
        +isConnected() boolean
        +sendTelemetry(data: LogEntry) Promise~boolean~
    }
    
    class IDataLogger {
        <<interface>>
        +log(event: LogEntry) void
        +getLogs() LogEntry[]
        +clear() void
    }
    
    class Sensor {
        <<abstract>>
        #name: string
        #rawValue: number
        #offset: number
        +read() number
        +calibrate(offset: number) void
    }
    
    class TemperatureSensor {
        +read() number
    }
    
    class HumiditySensor {
        +read() number
    }
    
    class HeatingResistanceRelay {
        -name: string
        -active: boolean
        -manualOverride: boolean
        +turnOn() void
        +turnOff() void
        +isOn() boolean
        +setManualOverride(forceState: boolean | null) void
    }
    
    class IProcessingPhase {
        <<interface>>
        +name: string
        +targetTempRange: Range
        +targetHumidityRange: Range
        +durationSeconds: number
        +execute(context: IProcessContext) void
    }
    
    class CuringPhase {
        <<abstract>>
        +name: string
        +targetTempRange: Range
        +targetHumidityRange: Range
        +durationSeconds: number
        +execute(context: IProcessContext) void
    }
    
    class EscaldadoPhase {
        +name: string
        +durationSeconds: number
    }
    class SudadoPhase {
        +name: string
        +durationSeconds: number
    }
    class SecadoPhase {
        +name: string
        +durationSeconds: number
    }
    class AfinadoPhase {
        +name: string
        +durationSeconds: number
    }

    class VanillaProductionController {
        -interiorTempSensor: ISensor
        -exteriorTempSensor: ISensor
        -humiditySensor: ISensor
        -heaterRelay: IActuator
        -wifiClient: IWiFiClient
        -dataLogger: IDataLogger
        -sequence: IProcessingPhase[]
        -currentPhaseIndex: number
        -elapsedPhaseSeconds: number
        +start() void
        +stop() void
        +reset() void
        +tick() void
    }

    ISensor <|.. Sensor
    Sensor <|-- TemperatureSensor
    Sensor <|-- HumiditySensor
    IActuator <|.. HeatingResistanceRelay
    IProcessingPhase <|.. CuringPhase
    CuringPhase <|-- EscaldadoPhase
    CuringPhase <|-- SudadoPhase
    CuringPhase <|-- SecadoPhase
    CuringPhase <|-- AfinadoPhase
    VanillaProductionController --> ISensor : "usa (DIP)"
    VanillaProductionController --> IActuator : "usa (DIP)"
    VanillaProductionController --> IProcessingPhase : "mantiene y ejecuta"
    VanillaProductionController --> IWiFiClient : "usa"
    VanillaProductionController --> IDataLogger : "registra eventos"
```

---

## 🔄 Diagrama de Interacción en Tiempo Real

Cuando el sistema está corriendo de forma activa, la comunicación fluida entre objetos ocurre a través del siguiente paso de mensajes en cada ciclo de simulación:

```mermaid
sequenceDiagram
    participant ReactUI as App (React UI)
    participant Ctrl as VanillaProductionController
    participant Phase as EscaldadoPhase (IProcessingPhase)
    participant Sensor as TemperatureSensor (ISensor)
    participant Actuator as HeatingResistanceRelay (IActuator)
    
    ReactUI->>Ctrl: start()
    Note over Ctrl: Inicia ciclo de reloj (tick) cada segundo
    
    loop Ciclo Activo
        Ctrl->>Sensor: read()
        Sensor-->>Ctrl: Retorna 20°C (Interior)
        
        Ctrl->>Phase: execute(context)
        Note over Phase: Compara: 20°C < Mínimo Ideal (65°C)
        Phase->>Ctrl: setHeating(true)
        
        Ctrl->>Actuator: turnOn()
        Note over Actuator: Relé cambia a estado ENCENDIDO
        
        Note over ReactUI: React redibuja el panel y activa las ondas animadas de calor
    end
```

---

## 🚦 Instalación y Ejecución Local

Para instalar y arrancar la simulación interactiva con panel premium de forma inmediata:

### 1. Clonar e Instalar dependencias
Asegúrate de estar en el directorio `iaap` e instala las dependencias del proyecto de forma local:
```bash
cd POO/iaap
npm install
```

### 2. Iniciar el Servidor de Desarrollo
Corre el servidor de Vite:
```bash
npm run dev
```

### 3. Compilar para Producción
Para verificar la integridad estricta del compilador TypeScript y empaquetar el sitio estático:
```bash
npm run build
```
La carpeta optimizada `dist/` se generará lista para producción.

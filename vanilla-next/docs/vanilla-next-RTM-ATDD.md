# 🍂 Vainilla Gold — RTM y ATDD para Completar el Sistema

**Proyecto:** Planta de Curado Comunitaria de Vainilla (IIAP — Fortalecimiento de modelos productivos y bioeconomía territorial)
**Base de ingeniería:** `junio/vanilla-next/` (reconstrucción OOP en Next.js del simulador `iaap`)
**Fuente de requisitos:** `/.claude/project-info/` — diagnóstico (`proyecto-diagnostico.md`), deck «Diagnóstico de la Cadena de Valor de la Vainilla» (`Chocó_Vanilla_Tech_Transition.pdf`), `Proyecto IIAP - 2026.docx` (consigna del instructor) + `vanilla-next-ROADMAP.md`
**Preguntas abiertas:** `vanilla-next-preguntas-cliente.md`
**Estado:** Borrador v2 — actualizado con el deck y la consigna del instructor. Términos de dominio en español; palabras clave Gherkin en inglés (sintaxis del runner).

> **El proyecto son DOS sistemas** (consigna `Proyecto IIAP - 2026.docx`): **Sistema 1 — Producción/Curado** (control de proceso = `vanilla-next`, capa L1) y **Sistema 2 — Gestión del proceso completo** (productores, lotes, trazabilidad = capa L2). El deck enmarca todo como la **transición del modelo artesanal al piloto tecnológico**: el sistema que construimos modela el **estado tecnificado (futuro)**, con el **estado artesanal** disponible por configuración.

---

## 0. Por qué existe este documento

El roadmap traza los *patrones de diseño del simulador*. Este documento traza los **requisitos reales del diagnóstico del cliente** hacia los elementos de diseño y hacia **pruebas de aceptación escritas antes del código** (ATDD). Además señala cada punto donde el modelo actual del simulador **contradice** el proceso real del cliente, porque esas contradicciones son defectos latentes, no funcionalidades.

### 0.1 Hallazgo central — desajuste de proceso

| Tema | El simulador modelaba… | Las fuentes dicen… | Acción |
|---|---|---|---|
| Escaldado (blanching) | Fase 1, agua caliente **65–75 °C** | Artesanal: **NO se realiza** (déficit). Estado Futuro/tecnificado: **choque térmico 63–65 °C** (instructor lo lista como estado) | **CORREGIDO a 63–65 °C** y presente en la secuencia tecnificada (por defecto); ausente en el modo artesanal (`{escaldado:false}`) |
| Carga de Producto | no modelada | el instructor lista «Carga de producto» como estado inicial | **AÑADIDO** `CargaProductoPhase` al inicio del estado tecnificado |
| Variable de control primaria | Temperatura (`HeatingResistanceRelay`) | El problema #1 es **humedad ambiental 90 %+ → moho/hongos** | Añadir **actuador de humedad**; el Estado Futuro usa **cámaras con monitoreo exacto de T° y HR** (cámara climática Tecnal) |
| Cámara de bombillos | no modelada | luz amarilla incandescente, **4 h, solo sin sol**; el piloto la reemplaza por cámara controlada | modelar como actuador con disparo *sin sol* (FR-03) |
| Afinado | fase con histéresis | reposo 2–3 meses; Estado Futuro = **aislamiento hermético (vacío/parafinado)** | refinar `AfinadoPhase` como sellado hermético |
| Duraciones de etapa | 30/60/90/120 seg-simulación | ciclo artesanal ~90 días; sudado/afinado en meses | duraciones desde configuración, no constantes fijas |
| Alcance | un lote, una cámara | **63 productores, 10,16 ha, cosecha escalonada, 2 cosechas/año** → **Sistema 2** | registro de lote/batch + productores (capa L2) |
| Conectividad | buffer offline + WiFi simulado | terreno remoto, acceso por mareas, caminos irregulares | **conservar** — offline-first es real, no decorativo |

**Conclusión:** **Sistema 1** = MVP de control + telemetría de una sola cámara, modelando el **estado tecnificado por defecto** (con escaldado 63–65 °C) y el **artesanal** por configuración. **Sistema 2** (gestión de planta) es la capa L2, supeditada a las preguntas abiertas (§5).

> **Estado de implementación (al día):** `iaap/src/core/phases.ts` reescrito con **toggle de secuencia** (`crearSecuenciaCuradoDefault({ escaldado })`): por defecto **tecnificado** (Carga → Escaldado 63–65 °C → Sudado → Secado 25–32 % → Afinado hermético); con `{escaldado:false}` el **artesanal** (Desinfección → Sudado → Secado → Afinado). Cableado en `controller.ts`. Cubre **FR-04 ✅** y FR-06 ✅; FR-02/03/10 siguen pendientes del actuador de humedad.

---

## 1. Capas de alcance (alineadas con los dos sistemas de la consigna)

- **L1 = Sistema 1 — Control de Curado** (construible ya): una cámara, lazo de sensores, actuadores de humedad+calor, secuencia de fases (toggle tecnificado/artesanal), telemetría offline, conmutador de roles, dashboard. ≈ roadmap actual, corregido.
- **L2 = Sistema 2 — Gestión del Proceso Completo** (necesita respuestas del cliente): productores, lotes/batches, logística cosecha→planta, multi-cámara, compuertas de calidad, reportería/trazabilidad.
- **L3 — Red/Programa** (futuro): múltiples plantas comunitarias, dashboards agregados, seguimiento de mercado/precio.

El RTM etiqueta cada requisito con su capa.

---

## 2. Matriz de Trazabilidad de Requisitos (RTM)

Leyenda — **Pri** (MoSCoW): M=Must, S=Should, C=Could, W=Won't-yet. **Estado**: ✅ Especificado · ❓ Requiere insumo del cliente · ⚠️ Conflicto con el sim actual · 🛠️ Implementado este turno.

| ID | Requisito | Fuente § | Capa | Elemento de diseño (archivo/componente) | Patrón | Pri | Prueba | Estado |
|---|---|---|---|---|---|---|---|---|
| **FR-01** | Mantener la **temperatura** interior dentro del rango por etapa mediante histéresis de lazo cerrado | §3–4 | L1 | `domain/phases/*`, `VanillaProductionController.tick()` | State, DI | M | AT-01 | ✅ |
| **FR-02** | Mantener la **humedad** dentro del rango por etapa; la humedad es variable **controlada**, no solo registrada | §3,§4,§5 (moho) | L1 | nuevo `HumidityActuator` (deshumidificar/ventilar); extender `IProcessContext.setHumidityControl` | State, OCP | **M** | AT-02 | ⚠️ falta hoy |
| **FR-03** | Modelar la **cámara de bombillos**: se activa ~4 h **solo cuando "no hay sol"** para sostener actividad enzimática y secar el aire | §3 | L1 | actuador `LightBulbChamber` + entrada de entorno `sunAvailable` | Strategy | S | AT-03 | ❓ setpoint |
| **FR-04** | Secuencia con **toggle** tecnificado/artesanal. Tecnificado (default): Carga → **Escaldado 63–65 °C** → Sudado → Secado → Afinado. Artesanal: Desinfección → Sudado → Secado → Afinado | §3–4, deck, instructor | L1 | `phases.ts`: `crearSecuenciaCuradoDefault({escaldado})` | OCP, Factory | **M** | AT-04 | ✅ |
| **FR-05** | Duraciones y rangos objetivo por etapa son **configuración**, no constantes; soportar escala tiempo-sim vs tiempo-real | §3–4 | L1 | `PhaseFactory` lee config; `durationSeconds`→`durationConfig` | Factory | S | AT-05 | ✅ |
| **FR-06** | Objetivo de **Secado**: llevar a humedad final **25–32 %** (proxy "prueba de flexibilidad") | §4 | L1 | `SecadoPhase.targetHumidityRange = {25,32}` (antes {25,35}) | — | M | AT-06 | 🛠️ |
| **FR-07** | Etapa de **Afinado/reposo** de 2–3 meses antes de salir al mercado | §4 | L1/L2 | `AfinadoPhase` + compuerta de liberación de lote | State | M | AT-07 | ✅ |
| **FR-08** | Telemetría muestreada cada tick: temp int/ext, humedad, estados de actuadores, timestamp | §6 (piloto) | L1 | `ITelemetryRepository`, `PrismaTelemetryRepository` | Repository | M | AT-08 | ✅ |
| **FR-09** | **Offline-first**: bufferizar telemetría cuando cae el enlace; vaciar en orden al reconectar; cap del buffer | §2,§5 (terreno) | L1 | `offlineBuffer`, `flushOfflineBuffer()` | — | M | AT-09 | ✅ |
| **FR-10** | **Alerta de riesgo de moho**: si la humedad supera el máx. de etapa durante N ticks, emitir WARNING + respuesta del actuador | §3,§5 (moho) | L1 | regla del controlador + evento Observer | Observer | **M** | AT-10 | ❓ umbral |
| **FR-11** | **Calibración** de sensores (offset) restringida a TECHNICIAN; humedad acotada 0–100 % | §5 (análisis) | L1 | `Sensor.calibrate()`, override en `HumiditySensor` (LSP) | LSP | S | AT-11 | ✅ |
| **FR-12** | **Override manual / bypass** de actuadores (solo TECHNICIAN), con registro de auditoría | §5 | L1 | `setManualOverride`, guard de rol, log de evento | — | S | AT-12 | ✅ |
| **FR-13** | **Separación de roles** OPERATOR vs TECHNICIAN para acciones de control | roadmap | L1 | conmutador de rol en UI + guard en servidor | — | M | AT-13 | ✅ |
| **FR-14** | Dashboard en vivo: tarjetas de sensores, estado de actuadores, progreso de fase, gráfico de telemetría, alertas | §6 (piloto) | L1 | `app/(dashboard)`, recharts, hook SSE | MVC, Observer | M | AT-14 | ✅ |
| **FR-15** | Empuje en tiempo real del estado a la UI | roadmap | L1 | SSE `api/simulation/stream` | Observer | M | AT-14 | ✅ |
| **FR-16** | **Registro de productores**: 63 productores, hectáreas, ubicación | §1 | L2 | entidad `Producer` + repo | Repository | S | AT-15 | ❓ campos |
| **FR-17** | **Trazabilidad de lote/batch**: fecha de cosecha, productor, kg verde → corrida de cámara → kg/calidad final | §1,§2,§5 | L2 | agregado `Batch`/`Lote` enlazando `Run` ↔ `Producer` | Repository | **M** (L2) | AT-16 | ❓ granularidad |
| **FR-18** | Captura de **latencia cosecha→procesamiento** (objetivo 6 h, a menudo excedido) como métrica de riesgo de calidad | §2 | L2 | `Batch.harvestedAt`, `processingStartedAt`, retraso derivado | — | S | AT-17 | ❓ |
| **FR-19** | **Compuertas de calidad** en liberación: humedad final 25–32 %, longitud 14–16 cm, % vainillina | §4,§5 | L2 | objeto de valor `QualitySpec` + chequeo de liberación | Specification | S | AT-18 | ❓ umbrales |
| **FR-20** | **Reportería/exportación** de corrida/lote (historial de telemetría + resultado) para trazabilidad y compradores | §5 (exporta) | L2 | tabla de historial + export CSV/PDF | — | C | AT-19 | ❓ |
| **FR-21** | Soporte **multi-cámara / multi-planta** | §6 | L3 | entidades `Chamber`, `Plant`; `SimulationManager` por cámara | Singleton-por-clave | W | — | ❓ |
| **FR-22** | **Programación de cosecha escalonada** (polinización flor a flor) — muchos lotes pequeños solapados | §2 | L3 | vista de programación sobre lotes | — | W | — | ❓ |
| **NFR-01** | La capa de dominio no tiene dependencias de infraestructura (SOLID/DIP preservados) | roadmap | L1 | `domain/` puro; solo interfaces | DIP | M | AT-20 | ✅ |
| **NFR-02** | Lógica de control determinista y testeada (histéresis, acotado, transiciones) | roadmap | L1 | tests unitarios Jest | — | M | AT-01,02,06 | ✅ |
| **NFR-03** | Resiliencia: sin pérdida de datos ante caídas de enlace dentro del cap del buffer | §2 | L1 | test de buffer offline | — | M | AT-09 | ✅ |
| **NFR-04** | Localización: vocabulario de dominio en español, etiquetas de UI orientadas al cliente | cliente | L1 | strings i18n | — | C | — | ✅ |
| **NFR-05** | Caveat de despliegue: el driver de ticks de larga vida necesita node/`next dev` o un driver cron/poll bajo serverless | roadmap | L1 | nota en `SimulationManager` | Singleton | S | AT-21 | ✅ |

---

## 3. ATDD — Escenarios de aceptación (Given/When/Then)

Escritos **antes** de implementar; cada uno mapea a IDs del RTM. El formato Gherkin se traduce directo a specs Jest/Playwright. Donde un valor aparece como `<TBD>` está **bloqueado por una respuesta del cliente** (ver §5 y `vanilla-next-preguntas-cliente.md`).

```gherkin
# AT-01  FR-01  Histéresis de temperatura
Scenario: El calentador enciende bajo el mínimo de etapa y apaga sobre el máximo
  Given la cámara corre la etapa "Sudado" con objetivo de temp 40–50 °C
  When la temperatura interior lee 38 °C
  Then el actuador calentador está ON
  When la temperatura interior lee 52 °C
  Then el actuador calentador está OFF
  When la temperatura interior lee 45 °C
  Then el calentador conserva su estado previo   # histéresis, sin parpadeo

# AT-02  FR-02  La humedad se controla activamente  (NUEVO — hoy no existe en el sim)
Scenario: La deshumidificación se activa sobre el máximo de humedad de etapa
  Given la etapa "Secado" con objetivo de humedad 25–32 %
  When el sensor de humedad lee 40 %
  Then el actuador de control de humedad se activa (deshumidificar/ventilar)
  When la humedad lee 28 %
  Then el actuador de control de humedad se desactiva

# AT-03  FR-03  Cámara de bombillos — disparo "sin sol"
Scenario: La cámara de bombillos corre solo cuando no hay sol
  Given la etapa "Sudado" y entorno sunAvailable = false
  When corre un tick de control
  Then el actuador LightBulbChamber está ON durante la ventana configurada (~4 h)
  Given sunAvailable = true
  Then el actuador LightBulbChamber está OFF

# AT-04  FR-04  Secuencia con toggle tecnificado/artesanal
Scenario: La secuencia por defecto es el estado tecnificado (con escaldado)
  Given un controlador construido con crearSecuenciaCuradoDefault()
  Then la secuencia es [Carga de Producto, Escaldado, Sudado, Secado, Afinado]
  And la etapa "Escaldado" tiene objetivo de temperatura 63–65 °C

Scenario: El modo artesanal omite el escaldado
  Given un controlador construido con crearSecuenciaCuradoDefault({ escaldado: false })
  Then la secuencia es [Desinfección/Envoltura, Sudado, Secado, Afinado]
  And no existe una etapa de "Escaldado" en agua caliente

# AT-05  FR-05  Duraciones por configuración
Scenario: Las duraciones de etapa provienen de configuración
  Given una PhaseFactory configurada con sudado.durationDays = 90
  When se construye la fase Sudado
  Then su duración refleja el valor configurado escalado por el modo de tiempo activo

# AT-06  FR-06  Objetivo de humedad final del Secado
Scenario: El Secado apunta a humedad final 25–32 %
  Given la etapa "Secado"
  Then targetHumidityRange es igual a {min: 25, max: 32}

# AT-07  FR-07  Compuerta de liberación por Afinado
Scenario: Un lote no se libera antes de cumplir el periodo de afinado
  Given un lote que terminó el Secado hace <TBD: 60 días>
  When se solicita la liberación
  Then la liberación se bloquea con motivo "Afinado incompleto"

# AT-08  FR-08  Telemetría persistida cada tick
Scenario: Cada tick registra una entrada de telemetría
  Given una cámara en marcha
  When se ejecuta un tick
  Then se persiste una TelemetryEntry con temp int/ext, humedad, estados de actuadores, timestamp

# AT-09  FR-09  Buffer offline y vaciado ordenado
Scenario: La telemetría sobrevive una caída de enlace y sincroniza en orden
  Given el enlace WiFi está caído
  When se ejecutan 5 ticks
  Then 5 entradas quedan en el buffer offline marcadas savedOffline
  When el enlace se reconecta
  Then las 5 entradas bufferizadas se envían en su orden original antes de las nuevas
  And el buffer nunca excede su cap (se descarta la más antigua con un WARNING registrado)

# AT-10  FR-10  Alerta de riesgo de moho  (problema #1 del cliente)
Scenario: La sobre-humedad sostenida dispara una alerta de moho
  Given la humedad ha superado el máximo de etapa durante <TBD: N> ticks consecutivos
  When corre el siguiente tick
  Then se emite un evento WARNING "Riesgo de moho" a los suscriptores
  And el actuador de control de humedad se activa

# AT-11  FR-11  Calibración con rol y humedad acotada
Scenario: El operador no puede calibrar; la humedad se mantiene entre 0–100 %
  Given el rol activo es OPERATOR
  When se invoca calibrate(offset)
  Then la acción se rechaza (403 / deshabilitada)
  Given un HumiditySensor con offset que llevaría la lectura a 120 %
  When se llama a read()
  Then el valor devuelto se acota a 100 %   # override LSP

# AT-12  FR-12  Override manual auditado
Scenario: El override del técnico queda registrado
  Given el rol activo es TECHNICIAN
  When se invoca setManualOverride(heater, ON)
  Then el calentador está ON sin importar la histéresis
  And un evento de auditoría registra actor, actuador, valor, timestamp

# AT-13  FR-13  Controles según rol
Scenario Outline: Solo los técnicos realizan acciones sensibles
  Given el rol activo es <role>
  When se intenta <action>
  Then el resultado es <result>
  Examples:
    | role       | action            | result     |
    | OPERATOR   | start/stop/reset  | permitido  |
    | OPERATOR   | calibrate         | bloqueado  |
    | OPERATOR   | jumpToPhase       | bloqueado  |
    | TECHNICIAN | calibrate         | permitido  |

# AT-14  FR-14/15  Dashboard en vivo + tiempo real
Scenario: El dashboard refleja cambios de estado casi en tiempo real
  Given el dashboard está abierto con una conexión SSE
  When un tick cambia la fase activa
  Then el componente de progreso de fase se actualiza sin refresco manual

# AT-15  FR-16  Registro de productores
Scenario: Se puede registrar un productor con hectáreas y ubicación
  Given <TBD: campos de productor confirmados>
  When se crea un productor
  Then queda recuperable y enlazable a lotes

# AT-16  FR-17  Trazabilidad de lote de punta a punta
Scenario: Un lote enlaza productor → cosecha → corrida de cámara → resultado
  Given un lote cosechado por el productor P con 20 kg de vainilla verde
  When se procesa a través de una corrida de cámara
  Then la telemetría de la corrida y el resultado final (kg, calidad) son consultables desde el lote

# AT-17  FR-18  Latencia cosecha→procesamiento
Scenario: La latencia pre-curado excesiva se marca
  Given un lote con harvestedAt y processingStartedAt
  When la brecha excede <TBD: objetivo 6 h>
  Then el lote se marca "Riesgo por transporte"

# AT-18  FR-19  Compuerta de calidad en liberación
Scenario: La liberación exige cumplir la especificación de calidad
  Given un lote con humedad final 28 %, longitud 15 cm, vainillina <TBD>%
  When se chequea la liberación contra QualitySpec {humedad 25–32, longitud 14–16, vainillina ≥ <TBD>}
  Then el lote aprueba
  And un lote al 40 % de humedad falla nombrando el criterio incumplido

# AT-19  FR-20  Exportar reporte de corrida
Scenario: El operador exporta un reporte de trazabilidad de lote
  Given un lote completado
  When se solicita la exportación
  Then se produce un CSV/PDF con el historial de telemetría + resultado

# AT-20  NFR-01  Pureza del dominio
Scenario: La capa de dominio no importa infraestructura
  Given el grafo de módulos de domain/
  Then referencia solo interfaces, nunca Prisma/Next/HTTP

# AT-21  NFR-05  Ciclo de vida del driver de ticks
Scenario: Un único motor en vivo hace tick de forma confiable
  Given SimulationManager es la única instancia del motor (Singleton)
  When se llama a start dos veces
  Then corre un solo driver de intervalo
```

---

## 4. Consolidado de trazabilidad (chequeo de cobertura)

- **Requisitos L1 MVP (FR-01…15, NFR-01…05):** todos tienen un elemento de diseño **y** una prueba de aceptación → construibles ya. FR-04 y FR-06 quedaron **🛠️ implementados este turno** (secuencia corregida). Falta FR-02 (actuador de humedad) como prerequisito real antes de cerrar el MVP.
- **Requisitos L2 (FR-16…20):** diseños esbozados, pero cada uno tiene un `<TBD>`/❓ → **bloqueados por §5**. **No** fijar el esquema Prisma de productores/lotes/calidad hasta responder.
- **L3 (FR-21…22):** aparcados.

---

## 5. Preguntas abiertas para el cliente

El detalle completo (con la información faltante y los vacíos numerados V1–V10) vive en **`vanilla-next-preguntas-cliente.md`**. Resumen de las **bloqueantes**:

1. **¿La planta *replica* el método artesanal bajo control o *introduce* escaldado?** → decide la vida de `EscaldadoPhase` (FR-04).
2. **Setpoints objetivo de T°/HR por etapa** para la cámara controlada (hoy PROVISIONALES en `phases.ts`) (FR-01/02/04).
3. **Umbral de la alarma anti-moho** (%HR y duración) (FR-10).
4. **Lista de hardware** (actuadores/sensores) de la planta (FR-02/03).
5. **Granularidad de lote/batch** y campos del productor (FR-16/17).
6. **Unidad y moneda del precio** ("3000 el gramo"): ambigüedad de 1000× (FR-20).

---

## 6. Próximas acciones recomendadas

1. **Reconciliar el modelo de proceso** (FR-04): ✔️ hecho este turno (`phases.ts` reescrito, escaldado fuera del default). Confirmar P1 con el cliente para cerrar.
2. **Añadir la humedad como variable controlada** (FR-02/03/10): extender `IProcessContext` con `setHumidityControl`, crear `HumidityActuator` y la `LightBulbChamber`. Es el problema real del cliente; el modelo solo-calor enviaría el sistema equivocado.
3. Construir el **MVP L1** según el roadmap (corregido) con AT-01…AT-14 como suite de aceptación ejecutable.
4. **Congelar el esquema L2** (productores/lotes/calidad) hasta responder §5 P4–P6, luego escribir AT-15…AT-19 contra el modelo acordado.

*Este documento es la fuente de verdad de requisitos. Actualizar la columna Estado del RTM a medida que se resuelven los `<TBD>` y las pruebas pasan a verde.*

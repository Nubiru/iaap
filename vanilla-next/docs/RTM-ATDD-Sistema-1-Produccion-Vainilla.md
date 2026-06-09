# Sistema 1 — Producción de Esencia de Vainilla · RTM & ATDD (orientado a aceptación)

**Proyecto:** Planta de Curado Comunitaria de Vainilla (IIAP — Fortalecimiento de modelos productivos y bioeconomía territorial), Chocó Biogeográfico.
**Alcance de este documento:** el **Sistema 1** del brief IIAP-2026 — *"Sistema de producción de esencia de vainilla a partir de la vaina"*: control de proceso de una cámara de curado (sensores → relé), secuencia de fases, conectividad y panel. Usuarios: **Operador** y **Técnico**.
**Base de ingeniería:** `junio/vanilla-next/` (reconstrucción OOP en Next.js del simulador `junio/iaap/`).
**Fuentes de requisitos:** `oop/.claude/proyecto-diagnostico.md` (diagnóstico de campo, AS-IS) · `junio/vanilla-next-ROADMAP.md` (diseño TO-BE) · `junio/iaap/src/core/*` (núcleo SOLID existente) · `junio/vanilla-next-preguntas-cliente.md` (preguntas P1–P18 / vacíos V1–V10).
**Tipo:** Especificación orientada a aceptación — el WE_EXPECT se escribe **antes** del código. Las pruebas de aceptación que define este documento se vuelven las *pairings* de la tarea de construcción; este documento no entrega código.
**Estado:** Borrador v1 para revisión. Vocabulario de dominio en español; estructura de ingeniería en inglés (nombres de clases del núcleo `iaap`).

> **Cómo leer este documento (autocontenido).** No hace falta abrir el diagnóstico: cada requisito cita el hecho relevante *en cursiva* en su columna de fuente. La idea central: **el simulador es el gemelo digital de la planta tecnificada FUTURA; el diagnóstico describe el presente ARTESANAL.** La brecha entre ambos *es* el requisito del piloto. Donde el diagnóstico no da un número, la celda dice **`DATO-CLIENTE REQUERIDO → Pn`** (apunta a `vanilla-next-preguntas-cliente.md`), nunca un valor inventado.
>
> **Relación con el Sistema 2.** Este documento cubre el **control de la cámara**. La gestión del proceso completo (productores, lotes, cosecha, trazabilidad, calidad, exportación) es el **Sistema 2** (`RTM-ATDD-Sistema-2-Gestion-Proceso.md`). El punto de integración entre ambos es la **CorridaDeCurado**: el Sistema 2 crea/consume una corrida que el Sistema 1 ejecuta y cuya telemetría persiste.

---

## 0. Reconciliación AS-IS (diagnóstico) vs TO-BE (simulador)

El simulador se modeló sobre un proceso Bourbon genérico. El proceso real del cliente es artesanal y propio del Chocó. Cada divergencia es un **defecto latente** del gemelo, no una característica: la construcción debe reconciliarla antes de afirmar que modela esta planta.

Convención: ❌ CONFLICTO (el sim modela algo que el cliente **no** hace) · ⚠️ CORRECCIÓN (hay que cambiar un valor/modelo) · ✅ CONSERVAR (el sim ya coincide).

| # | Aspecto | AS-IS — diagnóstico (real) | TO-BE — simulador hoy (`iaap/src/core`) | Veredicto y acción | P/V |
|---|---------|----------------------------|------------------------------------------|--------------------|-----|
| 1 | **Escaldado (agua caliente)** | *"¿Realizan escaldado en agua caliente? ( ) Sí (X) No"* (§3). El cliente **no** escalda. | `EscaldadoPhase` es la **fase 1**: `targetTempRange {65,75}`, `durationSeconds 30`. | ❌ **CONFLICTO** — el gemelo inventa una etapa que el cliente nunca realiza. **Eliminar o condicionar `EscaldadoPhase`**; que sea opt-in **solo si** la planta tecnificada la *introduce*. | P1 / V2 |
| 2 | **Variable de control principal** | Problema #1: *"Moho y desarrollo de hongos por exceso de humedad relativa ambiental y falta de infraestructura de control climático"* (§5). | Único actuador: `HeatingResistanceRelay` (temperatura). La humedad se **lee, no se controla**. | ⚠️ **CORRECCIÓN** — el gemelo controla la variable *equivocada*. Agregar **actuador de humedad** (deshumidificar/ventilar) y volver la humedad de primera clase. | P7 / V4 |
| 3 | **Método de sudado** | *"se lleva al sol dos horas en la mañana y dos horas en la tarde durante 3 meses"*; *"en ausencia de sol se emplea una cámara de bombillos con luz amarilla incandescente… operada por 4 horas continuas"*; masaje *"a partir del cuarto día… semanalmente"* (§3). | `SudadoPhase`: cámara térmica `{45,52}`°C, `{70,85}`%HR, `60` s-sim. | ⚠️ **CORRECCIÓN** — modelar **`LightBulbChamber`** (cámara de bombillos) con disparador *sin-sol*; los setpoints no los da el cliente. | P2,P3 / V1 |
| 4 | **Humedad objetivo del secado** | *"Días: [90] … contenido de humedad de entre 25% y 32%"* — prueba de flexibilidad (§4). | `SecadoPhase.targetHumidityRange = {25,35}`. | ⚠️ **CORRECCIÓN (número confirmado)** — ajustar a **`{25,32}`**. Es el **único** setpoint de producción que el diagnóstico da explícito. | P5 |
| 5 | **Afinado / reposo** | *"deben permanecer en reposo de 2 a 3 meses antes de su salida al mercado"* (§4). | `AfinadoPhase` existe (`{15,20}`°C) pero **no hay compuerta de liberación**. | ⚠️ **CORRECCIÓN** — agregar **compuerta de liberación** que bloquee la salida antes de cumplir el reposo. Exacto 2 vs 3 meses desconocido. | P6 / V10 |
| 6 | **Duraciones / escala de tiempo** | *desinfección 24 h → sudado ~3 meses → secado 90 días → afinado 2–3 meses*. | Constantes fijas `30 / 60 / 90 / 120` **s-sim**. | ⚠️ **CORRECCIÓN** — duraciones por **configuración**, con un factor explícito de compresión tiempo-sim ↔ tiempo-real. | P6 / V10 |
| 7 | **Conectividad** | Terreno remoto, *"dependencia de mareas, caminos irregulares"* (§2). | `offlineBuffer` + `MockWiFiClient`, sincronización ordenada al reconectar. | ✅ **CONSERVAR** — offline-first es real, no decoración. Confirmar el transporte real. | P17 / V8 |
| 8 | **Roles** | Operación comunitaria; piloto tecnológico *"con alta pertinencia territorial"* (§6). | `UserRole = 'OPERATOR' \| 'TECHNICIAN'`. | ✅ **CONSERVAR** para el Sistema 1 (dos roles bastan para el control). Roles ampliados → Sistema 2 (P18 / P-Sistema2). | P18 |

**Conclusión de reconciliación.** El Sistema 1 v1 es el **MVP de control + telemetría de una sola cámara** — *pero corrigiendo primero las filas 1–6*, porque entregar el gemelo con `EscaldadoPhase` y control solo de calor modelaría la **planta equivocada**. Las filas con `DATO-CLIENTE REQUERIDO` se construyen como **mecanismo** y corren con un valor PROVISIONAL claramente marcado hasta tener la respuesta.

---

## 1. Reglas de trazabilidad

- Cada requisito de **Tier-1 (construible ahora)** traza **HACIA ARRIBA** (fase del roadmap / sección del diagnóstico / patrón) **y HACIA ABAJO** (ID de prueba de aceptación).
- Los **mecanismos** de control (histéresis, transición, clamp) son Tier-1; los **valores de setpoint de producción** que consumen son `DATO-CLIENTE REQUERIDO` (🧩 P1/P2/P3/P5/P6). La prueba corre contra un valor PROVISIONAL marcado y se re-corre contra el valor real al responderse.
- **Estado:** ✅ especificado y construible · ⚠️ corrección al sim actual · 🧩 el setpoint es `DATO-CLIENTE REQUERIDO` (el mecanismo sí se construye).

Abreviaturas de patrón: MVC, REPO (Repository), FAC (Factory), SGL (Singleton), OBS (Observer), DI (Inyección de Dependencias); etiquetas SOLID (SRP/OCP/LSP/ISP/DIP) y State/Template-Method donde el núcleo los usa.

---

## 2. Matriz de Trazabilidad de Requisitos (RTM)

**Columnas:** IDReq · Requisito · Fuente (fase roadmap / § diagnóstico / patrón) · Patrón(es) · Clase/archivo de dominio · Prueba de aceptación · Estado.

### R-1 · Dominio (núcleo SOLID — portado de `iaap/src/core`)

| IDReq | Requisito | Fuente | Patrón | Clase / archivo | Prueba | Estado |
|-------|-----------|--------|--------|------------------|--------|--------|
| R-1.1 | **Termostato de histéresis** de lazo cerrado: calentador ON bajo el mínimo, OFF sobre el máximo, **mantiene** dentro de banda (sin chatter) | Roadmap F1 · `phases.ts` | State, Template-Method, SRP | `CuringPhase.execute()` | AT-D1a/b/c | ✅ (setpoints 🧩 P2/V1) |
| R-1.2 | **Humedad acotada a 0–100 %** incluso tras calibración errónea | §5 (análisis) · roadmap F1 | LSP, OCP | `HumiditySensor.read()` (override) | AT-D2 | ✅ |
| R-1.3 | **Calibración** de sensor por offset (`read = raw + offset`, 1 decimal) | §5 · roadmap F1 | SRP, LSP | `Sensor.calibrate()/getOffset()` | AT-D3 | ✅ |
| R-1.4 | **Transición de fase** cuando `elapsedPhaseSeconds ≥ durationSeconds`; la fase final termina la corrida | `controller.tick()` | State | `VanillaProductionController.transitionToNextPhase()` | AT-D4 | ✅ (duraciones 🧩 P6/V10) |
| R-1.5 | **Secuencia refleja el proceso artesanal real** — Desinfección/Envoltura → Sudado → Secado → Afinado; **sin Escaldado por defecto** | §3 (*"escaldado… (X) No"*) | OCP, FAC | reescribir `sequence` / `PhaseFactory` | AT-D8 | ⚠️ CONFLICTO (P1/V2) |
| R-1.6 | **Humedad objetivo del secado = {25,32}** (hoy {25,35}) | §4 (*"entre 25% y 32%"*) | — | `SecadoPhase.targetHumidityRange` | AT-D6 | ⚠️ ajuste |
| R-1.7 | **Compuerta de afinado** — bloquear liberación antes de cumplir el reposo | §4 (*"reposo de 2 a 3 meses"*) | State, Specification | `AfinadoPhase` + verificación de liberación | AT-D7 | ✅ (duración 🧩 P6) |
| R-1.8 | **Sustituibilidad LSP** — cualquier `ISensor`/`IActuator` es intercambiable en el controlador | Roadmap (DIP) | LSP, DIP | implementaciones de `ISensor`, `IActuator` | AT-D5 | ✅ |
| R-1.9 | **Humedad como variable controlada** (deshumidificar/ventilar), no solo registrada | §3,§5 (moho) | OCP, State | nuevo `HumidityActuator` + `IProcessContext.setHumidityControl` | AT-I6 | ⚠️ falta hoy (P7/V4) |
| R-1.10 | **`LightBulbChamber`** (cámara de bombillos) corre ~4 h **solo cuando "no hay sol"** | §3 (*"cámara de bombillos… 4 horas… en ausencia de sol"*) | Strategy, OCP | `LightBulbChamber` + entrada `sunAvailable` | AT-I8 | 🧩 P2/P3 |

### R-2 · Patrones (los 6 patrones de diseño — exigidos genuinamente, criterio de nota POO)

| IDReq | Requisito | Fuente | Patrón | Clase / archivo | Prueba | Estado |
|-------|-----------|--------|--------|------------------|--------|--------|
| R-2.1 | **MVC** — Vista(páginas) → Controlador(API/actions) → Modelo(dominio); el controlador no importa vista/BD | mapa roadmap | MVC | `app/` ↔ `app/api/` ↔ `domain/` | AT-P-MVC | ✅ |
| R-2.2 | **Repository** — `ITelemetryRepository`/`IRunRepository`; impl Prisma intercambiable por un mock | Roadmap F3 | REPO, DIP | `infrastructure/persistence/prisma/*` | AT-P-REPO | ✅ |
| R-2.3 | **Factory** — crear sensores / actuadores / fases por tipo | Roadmap F2 | FAC | `application/factories/*` | AT-P-FAC | ✅ |
| R-2.4 | **Singleton** — un solo motor vivo; un solo cliente Prisma | Roadmap F2/F3 | SGL | `application/SimulationManager.ts` | AT-P-SGL | ✅ |
| R-2.5 | **Observer** — `subscribe/notify` formalizado como `Subject`, expuesto vía SSE | `controller.subscribe()` | OBS | `domain/shared/Subject.ts` | AT-P-OBS | ✅ |
| R-2.6 | **Inyección de Dependencias** — el controlador recibe todas sus dependencias por constructor | ctor `VanillaProductionController` | DI, DIP | raíz de composición en `lib/` | AT-P-DI | ✅ |

### R-3 · Infraestructura / persistencia

| IDReq | Requisito | Fuente | Patrón | Clase / archivo | Prueba | Estado |
|-------|-----------|--------|--------|------------------|--------|--------|
| R-3.1 | **Telemetría persistida en cada tick** (temp int/ext, humedad, estados de actuadores, timestamp) | Roadmap F3 · §6 (piloto) | REPO | `PrismaTelemetryRepository` (reemplaza `TelemetryLogger`) | AT-I1 | ✅ |
| R-3.2 | **Buffer offline-first** + sincronización ordenada al reconectar + tope | §2,§5 (terreno) · `controller.ts` | — | `offlineBuffer`, `flushOfflineBuffer()` (tope 100) | AT-I2 | ✅ |
| R-3.3 | **Intercambio de repositorio** SQLite ↔ mock en memoria detrás de la interfaz | Roadmap F3 | REPO, DIP | implementaciones de `ITelemetryRepository` | AT-P-REPO | ✅ |
| R-3.4 | Esquema Prisma **`Run`, `TelemetryEntry`** | Roadmap F3 | REPO | `prisma/schema.prisma` | AT-I1 | ✅ |

### R-4 · Motor de servidor + API (Controlador MVC)

| IDReq | Requisito | Fuente | Patrón | Clase / archivo | Prueba | Estado |
|-------|-----------|--------|--------|------------------|--------|--------|
| R-4.1 | **`SimulationManager` Singleton** sostiene el controlador vivo + un único driver de tick | Roadmap F4 | SGL | `SimulationManager.ts` | AT-I4 | ✅ |
| R-4.2 | **API de control** — start / stop / reset / jumpToPhase / calibrate / setManualOverride / getState | métodos de `controller.ts` · roadmap F4 | MVC | `app/api/simulation/route.ts` | AT-I5 | ✅ |
| R-4.3 | **Stream SSE** (Observer → UI) | Roadmap F4 | OBS | `app/api/simulation/stream/route.ts` | AT-E1 | ✅ |
| R-4.4 | **Validación Zod** + manejo de errores en cada endpoint | Roadmap F4 | — | `app/api/*` | AT-I5 | ✅ |
| R-4.5 | **Anulación manual auditada** (solo TÉCNICO) | §5 · `HeatingResistanceRelay.setManualOverride()` | — | controlador + evento de auditoría | AT-I7 | ✅ |
| R-4.6 | **Alerta de riesgo de moho** — humedad > máximo de etapa durante N ticks → WARNING `"Riesgo de moho"` + respuesta del actuador | §3,§5 (*"moho… exceso de humedad"*) | OBS | regla del controlador + evento `Subject` | AT-I6 | 🧩 umbral P4/V3 |

### R-5 · Frontend (Vista)

| IDReq | Requisito | Fuente | Patrón | Clase / archivo | Prueba | Estado |
|-------|-----------|--------|--------|------------------|--------|--------|
| R-5.1 | **Panel en vivo** — tarjetas de sensores, estado de actuadores, progreso de fase, gráfico recharts, botones de control | Roadmap F5 · §6 | MVC, OBS | `app/(dashboard)/page.tsx` | AT-E1 | ✅ |
| R-5.2 | **Tiempo real por SSE** sin refresco manual | Roadmap F5 | OBS | hook SSE | AT-E3 | ✅ |
| R-5.3 | **Toggle de rol** que restringe acciones de TÉCNICO (calibrar, anular, jumpToPhase) | `UserRole` | — | guard de UI + guard de servidor | AT-E4 | ✅ |
| R-5.4 | **Tabla de historial** de telemetría | §6 (piloto) | REPO | componente de historial | AT-E2 | ✅ |

### R-6 · Documentación / pruebas / pedagogía

| IDReq | Requisito | Fuente | Patrón | Clase / archivo | Prueba | Estado |
|-------|-----------|--------|--------|------------------|--------|--------|
| R-6.1 | **README** con mapa de patrones + UML Mermaid portado | Roadmap F6 | — | `README.md` | revisión manual | ✅ |
| R-6.2 | **`PATTERNS.md`** mapeando cada uno de los 6 patrones a su(s) archivo(s) | Roadmap F6 | — | `PATTERNS.md` | AT-P-* | ✅ |
| R-6.3 | **Prueba pedagógica** — 4 pilares POO + SOLID demostrablemente presentes (nota del curso) | criterio POO | todos | núcleo completo | bloque §3.E | ✅ |
| R-6.4 | **Suite de aceptación ejecutable** — cada AT de §3 es un spec real Jest/Playwright | este documento | — | `tests/**` | sí | ✅ |

### 2.1 Resumen de cobertura

- **R-1…R-6 (Tier-1):** cada hoja tiene elemento de diseño **y** prueba de aceptación → construible ahora. Las filas **R-1.5 / R-1.6 / R-1.9** llevan ⚠️ correcciones al sim: son **prerrequisitos**, van primero. Las filas 🧩 se construyen como mecanismo; sus **valores** de producción esperan a P1/P2/P3/P5/P6/P4 (la prueba corre contra un valor PROVISIONAL mientras tanto).
- **Sin Tier-2 aquí.** Productores, lotes, calidad, exportación y multi-cámara son el **Sistema 2**.

---

## 3. Suite de aceptación ATDD (WE_EXPECT, escrita antes del código)

Cada escenario es orientado-a-aceptación y tiene un **oráculo concreto** (un valor exacto que se puede afirmar). Los marcadores `<…>` son `DATO-CLIENTE REQUERIDO` y enlazan a una pregunta `Pn`. Capas: **(A) unidad de dominio (Jest, puro)** · **(B) integración** · **(C) e2e (Playwright)** · **(D) conformidad de patrones** · **(E) conformidad pedagógica**.

### 3.A Unidad de dominio (Jest, puro — sin infraestructura)

```gherkin
# AT-D1  R-1.1  Histéresis
Escenario: El calentador enciende bajo el mínimo, apaga sobre el máximo, mantiene dentro de banda
  Dado SudadoPhase con banda PROVISIONAL targetTempRange = {min:45, max:52}   # 🧩 valores reales P2/V1
    Y el sensor de temperatura interior setRawValue(43)
  Cuando el controlador corre un tick (phase.execute(context))
  Entonces heaterRelay.isOn() === true
    Y se registra una entrada de telemetría con heaterStatus:true
  Cuando la temperatura interior setRawValue(53) y corre un tick
  Entonces heaterRelay.isOn() === false
  Cuando la temperatura interior setRawValue(48) y corre un tick
  Entonces heaterRelay.isOn() conserva su estado previo          # sin chatter

# AT-D2  R-1.2  Clamp de humedad 0–100 (override LSP)
Escenario: Una mala calibración no puede sacar la humedad de los límites físicos
  Dado new HumiditySensor("Hum", 95) y calibrate(+30)
  Cuando se llama read()
  Entonces read() === 100        # no 125
  Dado calibrate(-200)
  Entonces read() === 0          # no -105

# AT-D3  R-1.3  Offset de calibración
Escenario: La calibración desplaza la lectura exactamente por el offset
  Dado new TemperatureSensor("Int", 20.0) y calibrate(+1.5)
  Entonces read() === 21.5 y getOffset() === 1.5

# AT-D4  R-1.4  Transición de fase en durationSeconds
Escenario: La fase activa avanza justo cuando su duración se cumple
  Dado un controlador corriendo en fase índice 1 (Sudado) con durationSeconds 60   # 🧩 P6
  Cuando corren 60 ticks
  Entonces getActivePhaseIndex() === 2 (Secado) y getElapsedSeconds() === 0

# AT-D5  R-1.8  Sustituibilidad LSP
Escenario: Cualquier implementación de ISensor maneja el controlador de forma idéntica
  Dado un controlador construido con HumiditySensor en la ranura de humedad
    Y un segundo controlador con un Sensor stub que devuelve los mismos valores
  Cuando ambos hacen un tick con entradas crudas idénticas
  Entonces ambos producen una entrada de telemetría idéntica (sin ramas instanceof)

# AT-D6  R-1.6  Humedad final del secado (número confirmado)
Escenario: Secado apunta a la banda de flexibilidad 25–32 %
  Dado el SecadoPhase corregido
  Entonces targetHumidityRange === {min:25, max:32}      # ROJO hasta el fix {25,35}→{25,32}

# AT-D7  R-1.7  Compuerta de afinado
Escenario: Un lote no puede liberarse antes de cumplir el reposo
  Dado un lote que terminó Secado hace <P6: 60> días
  Cuando se solicita la liberación
  Entonces se bloquea con razón "Afinado incompleto"

# AT-D8  R-1.5  Secuencia real por defecto (sin escaldado)
Escenario: Un controlador recién construido omite Escaldado por defecto
  Dado un nuevo controlador para este cliente
  Entonces getSequence().map(p => p.name) === ["Desinfeccion/Envoltura","Sudado","Secado","Afinado"]
    Y no hay ninguna fase llamada "Escaldado"     # opt-in solo si P1 dice que la planta tecnificada la agrega
```

### 3.B Integración

```gherkin
# AT-I1  R-3.1/R-3.4  Telemetría persistida en cada tick
Escenario: Cada tick escribe exactamente una TelemetryEntry
  Dado una cámara corriendo respaldada por PrismaTelemetryRepository
  Cuando corre un tick
  Entonces existe exactamente una fila TelemetryEntry con {interiorTemp, exteriorTemp, humidity, heaterStatus, timestamp}

# AT-I2  R-3.2  Buffer offline + sincronización ordenada + tope
Escenario: La telemetría sobrevive una caída de enlace y sincroniza en orden original
  Dado wifiClient.disconnect()
  Cuando corren 5 ticks
  Entonces getOfflineBufferCount() === 5 y cada entrada en buffer tiene savedOffline:true
  Cuando wifiClient.connect() y corre un tick más
  Entonces las 5 entradas en buffer llegan al servidor remoto antes que la nueva, en orden original
    Y el buffer nunca excede 100 (la más vieja se descarta con un WARNING registrado)

# AT-I5  R-4.2/R-4.4  API de control + guard de rol + Zod
Esquema de escenario: Los endpoints mutan el estado y rechazan entrada/rol inválidos
  Dado el motor SimulationManager y el rol <rol>
  Cuando se llama POST <endpoint> <body>
  Entonces la respuesta es <resultado>
  Ejemplos:
    | rol        | endpoint     | body          | resultado                          |
    | OPERATOR   | /start       | {}            | 200, isSystemRunning() true        |
    | OPERATOR   | /calibrate   | {offset:1.0}  | 403 Prohibido                      |
    | TECHNICIAN | /calibrate   | {offset:"x"}  | 400 error de validación Zod        |
    | TECHNICIAN | /jumpToPhase | {index:2}     | 200, getActivePhaseIndex() 2       |

# AT-I6  R-1.9/R-4.6  Control de humedad + alerta de moho
Escenario: La sobre-humedad sostenida activa el actuador y emite una advertencia
  Dado la etapa Secado con máximo de humedad 32 %
  Cuando el sensor de humedad lee 40 % durante <P4: N> ticks consecutivos
  Entonces el actuador de control de humedad se activa (deshumidifica/ventila)
    Y se emite un evento WARNING "Riesgo de moho" a los suscriptores

# AT-I7  R-4.5  Anulación manual auditada
Escenario: La anulación de un técnico vence a la histéresis y queda registrada
  Dado el rol TECHNICIAN
  Cuando setManualOverride(heater, true) y luego corre un tick con interiorTemp sobre el máximo
  Entonces heaterRelay.isOn() === true (la anulación vence al turnOff)
    Y un evento de auditoría registra {actor, actuator:"heater", value:true, timestamp}

# AT-I8  R-1.10  Disparador sin-sol de la cámara de bombillos
Escenario: La cámara de bombillos corre solo cuando no hay sol
  Dado la etapa Sudado y el entorno sunAvailable=false
  Cuando corre un tick
  Entonces LightBulbChamber.isOn() === true durante la ventana configurada (~4 h)  # 🧩 P2/P3
  Dado sunAvailable=true
  Entonces LightBulbChamber.isOn() === false
```

### 3.C Extremo a extremo (Playwright)

```gherkin
# AT-E1  R-4.3/R-5.1  El operador inicia una corrida; SSE actualiza las tarjetas
Escenario: Iniciar una corrida transmite datos en vivo al panel
  Dado el panel abierto con conexión SSE y rol OPERATOR
  Cuando el operador hace clic en "Iniciar"
  Entonces las tarjetas de sensores (temp int/ext, humedad) se actualizan en un tick sin refrescar la página

# AT-E2  R-5.4  Render de historial + gráfico
Escenario: El gráfico de telemetría y la tabla de historial muestran datos persistidos
  Dado que una corrida produjo ≥ 10 entradas de telemetría
  Cuando el operador abre la pestaña de historial
  Entonces se renderiza una serie temporal recharts y la tabla lista ≥ 10 filas (más nuevas primero)

# AT-E3  R-5.2  Progreso de fase en tiempo real
Escenario: Una transición de fase actualiza la UI sin refrescar
  Dado el panel abierto durante una corrida activa
  Cuando un tick avanza la fase activa
  Entonces el componente de progreso de fase refleja la nueva fase vía SSE

# AT-E4  R-5.3  Restricción por rol extremo a extremo
Esquema de escenario: Solo los técnicos pueden ejecutar acciones sensibles
  Dado que el rol activo es <rol>
  Entonces el control <acción> está <estado>
  Ejemplos:
    | rol        | acción       | estado       |
    | OPERATOR   | start/stop   | habilitado   |
    | OPERATOR   | calibrate    | deshabilitado|
    | OPERATOR   | jumpToPhase  | deshabilitado|
    | TECHNICIAN | calibrate    | habilitado   |
```

### 3.D Conformidad de patrones (una prueba que *demuestra* que cada patrón se usa de verdad)

```gherkin
# AT-P-SGL  R-2.4  Singleton
  Dado SimulationManager.getInstance() llamado dos veces
  Entonces las dos referencias son === idénticas
    Y llamar start() dos veces corre UN solo driver de tick

# AT-P-FAC  R-2.3  Factory
  Entonces SensorFactory.create("humidity")    instanceof HumiditySensor
   Y     SensorFactory.create("temperature") instanceof TemperatureSensor
   Y     ActuatorFactory.create("heater")    instanceof HeatingResistanceRelay
   Y     PhaseFactory.create("secado")       instanceof SecadoPhase

# AT-P-OBS  R-2.5  Observer
  Dado controller.subscribe(spy)
  Cuando corre controller.tick()
  Entonces spy fue llamado (notify en el tick)
  Cuando se invoca el unsubscribe() devuelto y corre tick() otra vez
  Entonces spy NO se llama de nuevo

# AT-P-DI   R-2.6  Inyección de Dependencias
  Dado new VanillaProductionController(fakeIntTemp, fakeExtTemp, fakeHum, fakeRelay, fakeWifi, fakeLogger)
  Cuando corre tick()
  Entonces fakeLogger.log fue llamado y fakeRelay fue accionado
    Y el controlador nunca hace `new` de un sensor/actuador/logger concreto internamente   # todo inyectado

# AT-P-REPO R-2.2/R-3.3  Repository
  Dado el controlador cableado con PrismaTelemetryRepository, luego recableado con InMemoryTelemetryRepository
  Cuando corre la misma secuencia de ticks contra cada uno
  Entonces ambos satisfacen ITelemetryRepository y persisten/leen el mismo conteo (sin cambiar el controlador)

# AT-P-MVC  R-2.1  Separación MVC
  Entonces el grafo de módulos de domain/ NO importa ningún símbolo de React / Next / Prisma / HTTP   # escaneo estático de imports
   Y ningún archivo de ruta API (Controlador) importa un componente de vista
```

### 3.E Conformidad pedagógica (4 pilares POO + SOLID — criterios de nota)

Cada fila es una afirmación concreta y calificable que cita la clase que la demuestra.

| Concepto | WE_EXPECT (oráculo concreto) | Clase evidencia |
|----------|------------------------------|-----------------|
| **Abstracción** | Los campos del controlador son del tipo `ISensor`/`IActuator`/`IDataLogger`/`IWiFiClient` — nunca una clase concreta | ctor `VanillaProductionController` |
| **Encapsulamiento** | `Sensor.rawValue`/`offset` son `protected/private`; `HeatingResistanceRelay.active` es `private` — se mutan solo por métodos (`setRawValue`, `calibrate`, `turnOn`) | `Sensor`, `HeatingResistanceRelay` |
| **Herencia** | `TemperatureSensor` y `HumiditySensor` extienden `Sensor`; las 4 fases extienden `CuringPhase` | `sensors.ts`, `phases.ts` |
| **Polimorfismo** | `sequence: IProcessingPhase[]` — cada `execute()` difiere; `HumiditySensor.read()` sobreescribe `Sensor.read()` y AT-D2 prueba que el override cambia el comportamiento | `phases.ts`, `HumiditySensor` |
| **SRP** | `HeatingResistanceRelay` solo conmuta el calentador; `TelemetryLogger` solo persiste logs | cada clase del núcleo |
| **OCP** | Una fase nueva se agrega extendiendo `CuringPhase` / implementando `IProcessingPhase` con **cero** ediciones al controlador (lo prueba AT-D8 al agregar `Desinfeccion`) | `CuringPhase` |
| **LSP** | `HumiditySensor` sustituye a `Sensor` sin romper el contrato de lectura (el clamp queda en 0–100) — AT-D2/AT-D5 | `HumiditySensor` |
| **ISP** | Interfaces pequeñas y enfocadas: `ISensor` ≠ `IActuator` ≠ `IDataLogger` ≠ `IWiFiClient` — sin interfaz gorda | `interfaces.ts` |
| **DIP** | El `VanillaProductionController` de alto nivel depende de abstracciones inyectadas en la raíz de composición — AT-P-DI | ctor + raíz `lib/` |

---

## 4. Insumos abiertos — preguntas que bloquean al Sistema 1

Las respuestas viven en `vanilla-next-preguntas-cliente.md`. El diagnóstico da *comportamiento artesanal*, nunca *setpoints de control*, así que estas preguntas desbloquean los **valores** de producción detrás de los mecanismos Tier-1 (las celdas 🧩). Hasta responderse, esas celdas quedan `DATO-CLIENTE REQUERIDO`.

| P | Pregunta (resumen) | Desbloquea | Base del diagnóstico |
|---|--------------------|-----------|----------------------|
| **P1** | ¿La planta tecnificada **incluye o elimina el Escaldado**? | R-1.5 | *"escaldado… (X) No"* — el sim lo tiene como fase 1. |
| **P2** | **Rangos de temperatura y HR objetivo por etapa** de la cámara controlada | R-1.1, R-1.10 (🧩) | El diagnóstico da sol/bombillos, **no** °C/%HR objetivo. |
| **P3** | Cámara de bombillos: ¿qué T°/HR logra y cómo se define "no hay sol"? | R-1.10 (🧩) | *"cámara de bombillos… 4 horas… en ausencia de sol"*. |
| **P4** | **Umbral de alarma de moho** — %HR y cuántos ticks/cuánto tiempo | R-4.6 (🧩) | *"moho… por exceso de humedad relativa"* — problema #1. |
| **P5** | Confirmar banda de **humedad final del secado** (25–32 % vs sim 25–35) | R-1.6 | *"entre 25% y 32%"* — único número de producción dado. |
| **P6** | Duración exacta del **afinado** (2 vs 3 meses) + ¿sudado/secado secuenciales o solapados? | R-1.7, R-1.4 (🧩) | *"reposo de 2 a 3 meses"*; *"~3 meses"* / *"90 días"*. |
| **P7** | Conjunto de **actuadores de control de humedad** (solo calor, o +deshumidificador/ventilación) | R-1.9, R-4.6 | El sim controla solo calor hoy. |
| **P17** | **Conectividad real** en los sitios (celular/LoRa/offline con sync) | R-3.2 | Terreno remoto, mareas, caminos irregulares. |
| **P18** | Quién **opera** (OPERATOR) vs **mantiene/calibra** (TECHNICIAN) | R-5.3 | Operación comunitaria. |

> Las preguntas P8–P16 (granularidad de lote, campos de productor, vainillina mínima, precio/moneda, reportería, multi-cámara) pertenecen al **Sistema 2** y se tratan en `RTM-ATDD-Sistema-2-Gestion-Proceso.md`.

---

## 5. Riesgos y mitigaciones (para la tarea de construcción)

| Riesgo | Mitigación |
|--------|------------|
| Construir el gemelo con el proceso equivocado (Escaldado, solo calor) | Hacer **primero** las correcciones R-1.5 / R-1.6 / R-1.9; AT-D6/AT-D8 quedan ROJOS hasta lograrlo — son la compuerta. |
| Inventar setpoints para "desbloquear" la construcción | Prohibido — las celdas 🧩 muestran `DATO-CLIENTE REQUERIDO → Pn`; la prueba corre sobre un PROVISIONAL marcado y se re-corre con el real. |
| Driver de tick muriendo en serverless | Nota de `SimulationManager`: corre bajo `next dev`/node; serverless requiere un driver cron/poll (roadmap NFR-05). |
| Patrones presentes solo de nombre (riesgo de nota) | Los bloques §3.D (conformidad de patrones) y §3.E (pedagogía) hacen de cada patrón/pilar una afirmación ejecutable y calificable. |

---

## 6. Descomposición en tareas de construcción (atómicas, orientadas a aceptación)

Cada ítem es una tarea atómica; sus **pairings = las AT nombradas**. La secuencia respeta "corregir el proceso primero".

1. **Corregir el dominio** (R-1.5, R-1.6) — reescribir la secuencia por defecto (sin Escaldado), ajustar Secado a {25,32}. Pairings: AT-D6, AT-D8.
2. **Humedad como variable controlada** (R-1.9, R-1.10, R-4.6) — `HumidityActuator`, `LightBulbChamber`, regla de moho. Pairings: AT-I6, AT-I8.
3. **Capa de patrones** (R-2.*) — factories, `Subject`, `SimulationManager`, raíz de composición. Pairings: AT-P-*.
4. **Persistencia** (R-3.*) — Prisma `Run`/`TelemetryEntry`, `PrismaTelemetryRepository`, flush offline. Pairings: AT-I1, AT-I2.
5. **Motor de servidor + API** (R-4.*) — driver SimulationManager, rutas, SSE, Zod, auditoría de anulación. Pairings: AT-I5, AT-I7, AT-E1/E3.
6. **Frontend** (R-5.*) — panel, hook SSE, restricción por rol, historial. Pairings: AT-E1…E4.
7. **Docs + pedagogía** (R-6.*) — README/PATTERNS.md + la suite calificable §3.E. Pairings: §3.E, AT-P-*.

---

*Este documento es la fuente de verdad de requisitos del **Sistema 1 (Producción de Esencia de Vainilla)**. Actualizar cada celda Estado / 🧩 a medida que se respondan las preguntas y las pruebas pasen a verde. Complementa (no reemplaza) a `vanilla-next-RTM-ATDD.md` y se integra con el Sistema 2 vía la **CorridaDeCurado**.*

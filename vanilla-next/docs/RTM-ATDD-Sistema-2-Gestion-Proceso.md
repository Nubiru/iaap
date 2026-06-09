# Sistema 2 — Gestión del Proceso Completo · RTM & ATDD (orientado a aceptación)

**Proyecto:** Planta de Curado Comunitaria de Vainilla (IIAP — Fortalecimiento de modelos productivos y bioeconomía territorial), Chocó Biogeográfico.
**Alcance de este documento:** el **Sistema 2** del brief IIAP-2026 — *"Sistema de gestión del proceso completo"*: la cadena de valor de la vainilla — **productores, cosechas, lotes, trazabilidad, calidad, liberación, reportería/exportación** y roles. Es una **aplicación web de gestión** (CRUD + trazabilidad + reportes), no el control de la cámara (ese es el Sistema 1).
**Base de ingeniería:** `junio/vanilla-next/` (misma arquitectura por capas y mismos 6 patrones; entidades nuevas de gestión).
**Fuentes de requisitos:** `oop/.claude/proyecto-diagnostico.md` (diagnóstico, AS-IS) · `junio/vanilla-next-ROADMAP.md` · `junio/vanilla-next-preguntas-cliente.md` (preguntas P8–P16 / vacíos V5–V7).
**Tipo:** Especificación orientada a aceptación — WE_EXPECT antes del código. Las pruebas definidas aquí son las *pairings* de la construcción.
**Estado:** Borrador v1 para revisión. Vocabulario de dominio en español.

> **Cómo leer este documento (autocontenido).** No hace falta abrir el diagnóstico: cada requisito cita el hecho relevante *en cursiva*. Idea central: el Sistema 1 controla **una cámara**; el Sistema 2 administra **la cadena completa** — *"63 productores, 10,16 ha, 31 545 kg verde/año, 2 cosechas, cosecha escalonada"* (§1–2) que alimentan lotes que pasan por corridas de curado y se liberan al mercado con trazabilidad de calidad (*"vainillina vía Swissaid", "14–16 cm", "exporta a Francia, España, Suiza, EE. UU."*, §5).
>
> **Integración con el Sistema 1.** El puente es la **`CorridaDeCurado`**: el Sistema 2 crea un `Lote` y solicita una corrida; el Sistema 1 la **ejecuta** (control de cámara, telemetría) y devuelve su **resultado** (fase final, kg curado, resumen de telemetría); el Sistema 2 usa ese resultado para la **compuerta de liberación** y los reportes. Contrato compartido en §6.
>
> **Donde el diagnóstico no da un número, la celda dice `DATO-CLIENTE REQUERIDO → Pn`** (apunta a `vanilla-next-preguntas-cliente.md`), nunca un valor inventado. Buena parte del **esquema** de datos de gestión está **BLOQUEADO** hasta responder P10–P13 — pero la **lógica de dominio** (máquina de estados del lote, compuerta de calidad, métrica de latencia) es construible ya con valores PROVISIONALES marcados.

---

## 0. Estado actual (AS-IS) vs sistema propuesto (TO-BE)

A diferencia del Sistema 1 (que parte de un simulador existente), el Sistema 2 es **greenfield**: hoy la gestión es manual y sin trazabilidad, y eso *causa* pérdidas. Cada entidad propuesta nace de un hecho del diagnóstico.

| Aspecto de gestión | AS-IS — hoy (diagnóstico) | TO-BE — Sistema 2 propone | Entidad / requisito | P/V |
|--------------------|---------------------------|---------------------------|---------------------|-----|
| **Productores** | *"63 productores", "10,16 hectáreas"*; sin registro digital (§1) | Registro de productores con comunidad/ubicación y rinde | `Productor` (G-1.1) | P11 / V5 |
| **Cosecha** | *"2 cosechas/año", "temporada ~6 semanas", escalonada flor a flor*; madurez visual verde→amarillo (§2) | Registro de cosechas (fecha, kg verde, productor) | `Cosecha` (G-1.2) | P16 |
| **Lote / trazabilidad** | Sin trazabilidad cosecha→curado→venta; *"deterioro durante el transporte previo al curado, con pérdidas"* (§5) | Lote que une productor → cosecha → corrida → resultado | `Lote` (G-1.3) | P10 / V5 |
| **Latencia cosecha→proc.** | *"intervalo de 6 h… lapso crítico"*, *"en la práctica este tiempo se extiende"* (§2) | Métrica/alerta de latencia por lote | `Lote.latencia()` (G-1.4) | P13 |
| **Calidad** | *"vainillina vía Swissaid", "longitud 14–16 cm"*, humedad final 25–32 % (§4–5) | Compuerta de calidad a la liberación | `EspecificacionCalidad` (G-1.5) | P12 / V6 |
| **Mercado / exportación** | *"exporta a Francia, España, Suiza y EE. UU."*; venden a restaurantes/repostería (§5–6) | Reporte/exportación de trazabilidad para compradores | `Reporte` (G-1.7) | P15 |
| **Valor económico** | *"3000 y 3200 el gramo"* (moneda/unidad ambigua) (§6) | Cálculo de valor por lote (bloqueado por ambigüedad) | `Lote.valor()` | P14 / V7 |
| **Escala / piloto** | *"plantas de curado comunitarias"*, interés en piloto (§6) | ¿una planta/cámara o multi-planta? | `Planta`/`Camara` (G-1.6) | P9 |
| **Roles** | Operación comunitaria; hoy solo OPERATOR/TECHNICIAN en el control | ¿productor, coordinador, admin IIAP/Swissaid? | `Rol` (G-1.8) | P18 + nueva |

**Conclusión.** El Sistema 2 se especifica como un **sistema de dominio completo** (entidades + reglas + integración), pero su **esquema persistente no se fija** hasta responder P10–P13. La lógica de negocio (máquina de estados, compuerta de calidad, latencia, rinde) se construye y se prueba ya con valores PROVISIONALES.

---

## 1. Reglas de trazabilidad y tiers

- **Tier-1 (construible ahora):** lógica de dominio pura y mecanismos cuya prueba no necesita un número del cliente (máquina de estados del lote, forma de la compuerta de calidad, fórmula de latencia). Trazan ARRIBA (§ diagnóstico / patrón) y ABAJO (AT).
- **Tier-2 / 🔒 BLOQUEADO:** todo lo que fija **esquema** o **umbrales** (campos del productor, granularidad del lote, vainillina mínima, ratio de rinde, alcance multi-planta). Cada hoja BLOQUEADA nombra **la pregunta que la desbloquea**.
- Estado: ✅ construible · 🧩 mecanismo construible / **valor** `DATO-CLIENTE REQUERIDO` · 🔒 BLOQUEADO (esquema/alcance).

Patrones: MVC, REPO, FAC, SGL, OBS, DI + SOLID.

---

## 2. Matriz de Trazabilidad de Requisitos (RTM)

### G-1 · Dominio de gestión (entidades + reglas)

| IDReq | Requisito | Fuente | Patrón | Clase / archivo | Prueba | Estado |
|-------|-----------|--------|--------|------------------|--------|--------|
| G-1.1 | **`Productor`** — id, nombre, comunidad, ubicación, hectáreas, contacto | §1 (*"63 productores", "10,16 ha"*) | REPO, SRP | `domain/gestion/Productor.ts` | AT-I1 | 🔒 campos P11 |
| G-1.2 | **`Cosecha`** — productor, fecha, kg verde, criterio de madurez | §2 (*"2 cosechas", escalonada*) | REPO | `domain/gestion/Cosecha.ts` | AT-I2 | 🔒 P16 |
| G-1.3 | **`Lote`** — une productor(es) → cosecha → `CorridaDeCurado` → resultado (kg curado, calidad) | §1,§2,§5 | REPO, Aggregate | `domain/gestion/Lote.ts` | AT-I3 | 🔒 granularidad P10/V5 |
| G-1.4 | **Latencia cosecha→procesamiento** — `gap > objetivo` ⇒ marca *"Riesgo por transporte"* | §2 (*"intervalo de 6 h… se extiende"*) | — | `Lote.latenciaHoras()` | AT-D3 | 🧩 objetivo P13 |
| G-1.5 | **`EspecificacionCalidad`** (value object) — humedad 25–32 %, longitud 14–16 cm, vainillina ≥ mínimo; `cumple(lote)` nombra el criterio que falla | §4–5 (*"14 a 16 cm"*, Swissaid) | Specification, SRP | `domain/gestion/EspecificacionCalidad.ts` | AT-D1 | 🧩 vainillina mín. P12/V6 |
| G-1.6 | **Máquina de estados del lote** — `cosechado → en_curado → curado → en_afinado → liberado / rechazado`; transiciones inválidas se rechazan | §3–4 (secuencia del proceso) | State, OCP | `Lote.transicionar()` | AT-D2 | ✅ |
| G-1.7 | **Compuerta de liberación** — un lote se libera solo si (a) la corrida cumplió afinado **y** (b) `EspecificacionCalidad.cumple()` | §4 (*"reposo… antes de su salida al mercado"*) | Specification | `Lote.puedeLiberar()` | AT-D4 | ✅ (umbral 🧩 P12) |
| G-1.8 | **Rinde verde→curado** por lote/productor (kg entrada vs kg salida) | §1 (volumen) | — | `Lote.rinde()` | AT-D5 | 🧩 ratio P16 |
| G-1.9 | **`Planta` / `Camara`** — alcance multi-cámara / multi-planta | §6 (plantas comunitarias) | SGL-por-clave | `domain/gestion/Planta.ts` | AT-I6 | 🔒 P9 |
| G-1.10 | **Roles** — OPERATOR/TECHNICIAN + ¿PRODUCTOR / COORDINADOR / ADMIN (IIAP/Swissaid)? | §6 | — | `domain/gestion/Rol.ts` | AT-E4 | 🔒 P18 + nueva |

### G-2 · Patrones (los 6 — exigidos genuinamente, criterio de nota POO)

| IDReq | Requisito | Patrón | Clase / archivo | Prueba | Estado |
|-------|-----------|--------|------------------|--------|--------|
| G-2.1 | **MVC** — páginas → API/actions → servicios de dominio; el servicio no importa vista/HTTP | MVC | `app/gestion/*` ↔ `app/api/gestion/*` ↔ `domain/gestion/*` | AT-P-MVC | ✅ |
| G-2.2 | **Repository** — `IProductorRepository`, `ILoteRepository`, `ICosechaRepository`, `ICorridaRepository`; Prisma ↔ mock | REPO, DIP | `infrastructure/persistence/*` | AT-P-REPO | ✅ |
| G-2.3 | **Factory** — `ReporteFactory.crear("csv"\|"pdf")` crea el exportador correcto | FAC | `application/ReporteFactory.ts` | AT-P-FAC | ✅ |
| G-2.4 | **Singleton** — único cliente Prisma compartido por todos los repos | SGL | `infrastructure/prismaClient.ts` | AT-P-SGL | ✅ |
| G-2.5 | **Observer** — eventos de dominio (`LoteLiberado`, `AlertaCalidad`, `LoteRechazado`) notifican a panel/reportería | OBS | `domain/shared/Subject.ts` + eventos | AT-P-OBS | ✅ |
| G-2.6 | **Inyección de Dependencias** — los servicios reciben sus repos por constructor | DI, DIP | servicios en `application/` | AT-P-DI | ✅ |

### G-3 · Infraestructura / persistencia

| IDReq | Requisito | Patrón | Clase / archivo | Prueba | Estado |
|-------|-----------|--------|------------------|--------|--------|
| G-3.1 | Esquema Prisma de gestión (`Productor`, `Cosecha`, `Lote`, `CorridaDeCurado`, `Calidad`) | REPO | `prisma/schema.prisma` | AT-I3 | 🔒 P10/P11/P12 |
| G-3.2 | Repos Prisma + **intercambio por mock** detrás de la interfaz | REPO, DIP | `*PrismaRepository` / `InMemory*Repository` | AT-P-REPO | ✅ (mecanismo) |
| G-3.3 | **Exportación** CSV/PDF de la trazabilidad de un lote | FAC | `infrastructure/export/*` | AT-I5 | 🧩 formato P15 |

### G-4 · Servicios + API

| IDReq | Requisito | Patrón | Clase / archivo | Prueba | Estado |
|-------|-----------|--------|------------------|--------|--------|
| G-4.1 | **CRUD** de Productor / Cosecha / Lote vía servicios + API REST | MVC, REPO | `app/api/gestion/*/route.ts` | AT-I1/I2/I3 | ✅ (campos 🔒) |
| G-4.2 | **Crear lote desde una cosecha** y **asociarlo a una `CorridaDeCurado`** (integración Sistema 1) | DI | `LoteService.crearDesdeCosecha()` | AT-I4 | ✅ |
| G-4.3 | **Liberar lote** → valida compuerta → emite `LoteLiberado` (Observer) | OBS, Specification | `LoteService.liberar()` | AT-I7 | ✅ (umbral 🧩 P12) |
| G-4.4 | **Validación Zod** + manejo de errores en cada endpoint | — | `app/api/gestion/*` | AT-I1 | ✅ |

### G-5 · Frontend (Vista de gestión)

| IDReq | Requisito | Patrón | Clase / archivo | Prueba | Estado |
|-------|-----------|--------|------------------|--------|--------|
| G-5.1 | **Panel de gestión** — listado de productores, cosechas y lotes con su estado | MVC | `app/gestion/page.tsx` | AT-E1 | ✅ |
| G-5.2 | **Vista de trazabilidad** de un lote (cosecha→productor→corrida→calidad→liberación) | MVC | `app/gestion/lote/[id]/page.tsx` | AT-E2 | ✅ |
| G-5.3 | **Acción de exportar** reporte de trazabilidad (CSV/PDF) | FAC | botón + descarga | AT-E3 | 🧩 P15 |
| G-5.4 | **Restricción por rol** — productor ve solo lo suyo; coordinador gestiona; admin exporta | — | guards de UI + servidor | AT-E4 | 🔒 P18 + nueva |

### G-6 · Integración con el Sistema 1 (`CorridaDeCurado`)

| IDReq | Requisito | Patrón | Clase / archivo | Prueba | Estado |
|-------|-----------|--------|------------------|--------|--------|
| G-6.1 | **Contrato `CorridaDeCurado`** — {id, loteId, camaraId, inicio, fin, faseFinal, telemetriaResumen, kgCurado, resultado} | — | `domain/shared/CorridaDeCurado.ts` | AT-I4 | ✅ |
| G-6.2 | El Sistema 2 **lee el resultado** de la corrida (faseFinal === Afinado, telemetría) para la compuerta | Specification | `Lote.puedeLiberar()` | AT-D4 | ✅ |
| G-6.3 | El Sistema 2 **no controla la cámara** — solo crea/consume corridas (separación de responsabilidades) | SRP | frontera de módulos | AT-P-MVC | ✅ |

### G-7 · Documentación / pruebas / pedagogía

| IDReq | Requisito | Clase / archivo | Prueba | Estado |
|-------|-----------|------------------|--------|--------|
| G-7.1 | **README** de gestión + UML del modelo de dominio | `README.md` | revisión | ✅ |
| G-7.2 | **`PATTERNS.md`** mapeando los 6 patrones del Sistema 2 a sus archivos | `PATTERNS.md` | AT-P-* | ✅ |
| G-7.3 | **Prueba pedagógica** — 4 pilares POO + SOLID (nota del curso) | dominio de gestión | bloque §3.E | ✅ |
| G-7.4 | **Suite de aceptación ejecutable** | `tests/**` | sí | ✅ |

### 2.1 Resumen de cobertura

- **Tier-1 (construible ya):** la lógica de dominio (G-1.4 latencia, G-1.5/G-1.7 calidad+compuerta, G-1.6 máquina de estados, G-1.8 rinde) y todos los patrones (G-2.*) e integración (G-6.*). Sus **valores** (objetivo de latencia, vainillina mínima, ratio de rinde) son 🧩 hasta P12/P13/P16.
- **🔒 BLOQUEADO:** el **esquema** persistente (G-1.1/G-1.2/G-1.3/G-3.1) y el **alcance** (G-1.9 multi-planta, G-1.10 roles ampliados) — **no fijar Prisma** hasta P10–P13.

---

## 3. Suite de aceptación ATDD (WE_EXPECT, antes del código)

Capas: **(A) unidad de dominio (Jest, puro)** · **(B) integración** · **(C) e2e (Playwright)** · **(D) conformidad de patrones** · **(E) conformidad pedagógica**. `<…>` = `DATO-CLIENTE REQUERIDO → Pn`.

### 3.A Unidad de dominio (Jest, puro)

```gherkin
# AT-D1  G-1.5  Compuerta de calidad nombra el criterio que falla
Escenario: La especificación de calidad acepta un lote en rango y rechaza nombrando el criterio
  Dado EspecificacionCalidad{ humedad:[25,32], longitud:[14,16], vainillinaMin:<P12> }
    Y un lote con humedad 28 %, longitud 15 cm, vainillina (P12 cumplida)
  Cuando se evalúa cumple(lote)
  Entonces cumple(lote) === true
  Dado un lote con humedad 40 %
  Cuando se evalúa cumple(lote)
  Entonces cumple(lote) === false y el criterio que falla es "humedad: 40 fuera de [25,32]"

# AT-D2  G-1.6  Máquina de estados del lote
Escenario: Solo se permiten transiciones válidas
  Dado un lote en estado "cosechado"
  Cuando transicionar("en_curado")
  Entonces el estado es "en_curado"
  Cuando transicionar("liberado")        # salto inválido
  Entonces se lanza/rechaza con "Transición inválida: en_curado → liberado"

# AT-D3  G-1.4  Latencia cosecha→procesamiento
Escenario: Una latencia excesiva marca riesgo de transporte
  Dado un lote con harvestedAt y processingStartedAt separados por 9 h
    Y el objetivo de latencia <P13: 6> h
  Cuando se evalúa latenciaHoras() y la regla de riesgo
  Entonces latenciaHoras() === 9 y el lote queda marcado "Riesgo por transporte"

# AT-D4  G-1.7/G-6.2  Compuerta de liberación
Escenario: No se libera un lote sin afinado completo y sin calidad
  Dado un lote cuya CorridaDeCurado tiene faseFinal !== "Afinado"
  Cuando se evalúa puedeLiberar()
  Entonces puedeLiberar() === false con razón "Afinado incompleto"
  Dado una corrida con faseFinal === "Afinado" y EspecificacionCalidad.cumple() === true
  Entonces puedeLiberar() === true

# AT-D5  G-1.8  Rinde verde→curado
Escenario: El rinde se calcula como kg curado / kg verde
  Dado un lote con kgVerde 20 y kgCurado <ratio P16> 
  Cuando se evalúa rinde()
  Entonces rinde() === kgCurado/20 expresado como porcentaje   # ratio real = P16
```

### 3.B Integración

```gherkin
# AT-I1  G-4.1  CRUD de Productor (con guard de validación)
Escenario: Un productor se registra y se recupera
  Dado un ProductorService con InMemoryProductorRepository
  Cuando se crea Productor{ nombre, comunidad, hectareas:0.16, <campos P11> }
  Entonces es recuperable por id y aparece en listar()

# AT-I2  G-4.1  Cosecha vinculada a productor
Escenario: Una cosecha se asocia a su productor
  Dado un productor P existente
  Cuando se crea Cosecha{ productorId:P.id, fecha, kgVerde:20 }
  Entonces la cosecha es consultable desde el productor P

# AT-I3  G-1.3/G-3.2  Lote como agregado de trazabilidad
Escenario: Un lote une productor → cosecha → corrida → resultado
  Dado un productor P y su cosecha C de 20 kg verde
  Cuando se crea un Lote desde C y se procesa por una CorridaDeCurado
  Entonces la telemetría de la corrida y el resultado (kg, calidad) son consultables desde el lote

# AT-I4  G-4.2/G-6.1  Asociar lote a una corrida (integración Sistema 1)
Escenario: El Sistema 2 solicita una corrida y el Sistema 1 la ejecuta
  Dado un lote en estado "en_curado"
  Cuando se asocia a una CorridaDeCurado y el Sistema 1 completa el ciclo
  Entonces la corrida devuelve {faseFinal, kgCurado, telemetriaResumen} y el lote pasa a "curado"

# AT-I5  G-3.3  Exportación de trazabilidad
Escenario: Un lote liberado exporta su reporte
  Dado un lote liberado
  Cuando se exporta en formato <P15>
  Entonces se produce un CSV/PDF con cosecha → productor → corrida(telemetría resumen) → calidad

# AT-I6  G-1.9  Multi-cámara (cuando P9 lo defina)
Escenario: Una planta agrupa varias cámaras
  Dado <P9: N cámaras por planta>
  Cuando se asignan corridas a cámaras distintas
  Entonces cada corrida referencia su camaraId y no se mezclan telemetrías

# AT-I7  G-4.3  Liberar lote emite evento (Observer)
Escenario: La liberación notifica a los suscriptores
  Dado un lote que cumple puedeLiberar() y un suscriptor espía
  Cuando LoteService.liberar(lote)
  Entonces el lote queda "liberado" y el espía recibe el evento "LoteLiberado"
```

### 3.C Extremo a extremo (Playwright)

```gherkin
# AT-E1  G-5.1  Panel de gestión
Escenario: El coordinador ve productores, cosechas y lotes con su estado
  Dado el rol COORDINADOR
  Cuando abre /gestion
  Entonces ve la lista de productores y los lotes con su estado actual

# AT-E2  G-5.2  Trazabilidad de un lote
Escenario: La vista de lote muestra la cadena completa
  Dado un lote procesado y liberado
  Cuando se abre /gestion/lote/[id]
  Entonces se muestra cosecha → productor → corrida (resumen telemetría) → calidad → liberación

# AT-E3  G-5.3  Exportar reporte
Escenario: El coordinador exporta la trazabilidad de un lote
  Dado un lote liberado
  Cuando hace clic en "Exportar"
  Entonces se descarga un archivo <P15> con la trazabilidad

# AT-E4  G-5.4/G-1.10  Restricción por rol
Esquema de escenario: Cada rol ve/hace solo lo que le corresponde
  Dado el rol <rol>
  Entonces <acción> está <estado>
  Ejemplos:
    | rol         | acción                | estado        |
    | PRODUCTOR   | ver lotes propios     | habilitado    |
    | PRODUCTOR   | ver lotes de otros    | deshabilitado |
    | COORDINADOR | crear/gestionar lotes | habilitado    |
    | ADMIN       | exportar reportes     | habilitado    |
  # Conjunto de roles más allá de OPERATOR/TECHNICIAN: DATO-CLIENTE REQUERIDO → P18 + nueva
```

### 3.D Conformidad de patrones (una prueba por patrón)

```gherkin
# AT-P-SGL  G-2.4  Singleton
  Entonces prismaClient.getInstance() === prismaClient.getInstance()
    Y todos los repos comparten la misma instancia

# AT-P-FAC  G-2.3  Factory
  Entonces ReporteFactory.crear("csv") instanceof ReporteCSV
   Y     ReporteFactory.crear("pdf") instanceof ReportePDF

# AT-P-OBS  G-2.5  Observer
  Dado un suscriptor al evento "LoteLiberado"
  Cuando LoteService.liberar(lote) tiene éxito
  Entonces el suscriptor es notificado; tras unsubscribe() ya no recibe

# AT-P-DI   G-2.6  Inyección de Dependencias
  Dado new LoteService(fakeLoteRepo, fakeCorridaRepo)
  Cuando se ejecuta una operación
  Entonces usa los repos inyectados y nunca hace `new` de un repo concreto

# AT-P-REPO G-2.2/G-3.2  Repository
  Dado el servicio con LotePrismaRepository, luego con InMemoryLoteRepository
  Cuando corre la misma operación contra cada uno
  Entonces ambos satisfacen ILoteRepository sin cambiar el servicio

# AT-P-MVC  G-2.1/G-6.3  Separación MVC y de sistemas
  Entonces domain/gestion NO importa React/Next/Prisma/HTTP   # escaneo estático
   Y el Sistema 2 NO importa el controlador de cámara del Sistema 1 (solo el contrato CorridaDeCurado)
```

### 3.E Conformidad pedagógica (4 pilares POO + SOLID)

| Concepto | WE_EXPECT (oráculo concreto) | Clase evidencia |
|----------|------------------------------|-----------------|
| **Abstracción** | Los servicios dependen de `IProductorRepository`/`ILoteRepository`, no de Prisma | `LoteService` |
| **Encapsulamiento** | `Lote.estado` es privado; solo cambia por `transicionar()` (rechaza saltos inválidos) | `Lote` |
| **Herencia** | `ReporteCSV` y `ReportePDF` extienden `Reporte` (base con plantilla de exportación) | `Reporte` |
| **Polimorfismo** | `ReporteFactory` devuelve un `Reporte` cuyo `exportar()` difiere por subtipo | `Reporte`/`ReporteFactory` |
| **SRP** | `EspecificacionCalidad` solo evalúa calidad; `LoteService` solo orquesta lotes | clases de gestión |
| **OCP** | Un nuevo estado de lote / un nuevo formato de reporte se agrega sin modificar el servicio | `Lote`, `ReporteFactory` |
| **LSP** | Cualquier `I...Repository` mock sustituye al Prisma sin romper el servicio — AT-P-REPO | repos |
| **ISP** | Repos por entidad (`IProductorRepository` ≠ `ILoteRepository`) — sin interfaz gorda | interfaces de repo |
| **DIP** | Los servicios de alto nivel dependen de abstracciones inyectadas — AT-P-DI | `application/*Service` |

---

## 4. Insumos abiertos — preguntas que bloquean al Sistema 2

Referencian `vanilla-next-preguntas-cliente.md`. Mientras no se respondan, las celdas 🔒/🧩 quedan `DATO-CLIENTE REQUERIDO`.

| P | Pregunta (resumen) | Desbloquea | Base del diagnóstico |
|---|--------------------|-----------|----------------------|
| **P9** | ¿Cuántas **cámaras por planta** y cuántas **plantas** en el piloto? | G-1.9, AT-I6 | *"plantas de curado comunitarias"* (§6). |
| **P10** | **Granularidad del lote/batch** (¿por productor por día de cosecha? ¿por carga de cámara?) | G-1.3, G-3.1 | Cosecha escalonada; sin trazabilidad hoy. |
| **P11** | **Campos del productor** además de cantidad/hectáreas (GPS, comunidad, contacto) | G-1.1, G-3.1 | *"63 productores", "10,16 ha"*. |
| **P12** | **Vainillina mínima** aceptable para liberar (y quién la registra: Swissaid) | G-1.5, G-1.7 (🧩) | análisis de vainillina vía Swissaid (§5). |
| **P13** | ¿Capturar **latencia cosecha→procesamiento** (objetivo 6 h)? ¿Compuerta dura o métrica? | G-1.4 (🧩) | *"intervalo de 6 h… se extiende"* (§2). |
| **P14** | **Moneda y unidad** del precio (*"3000 el gramo"* / "USD/Local" — difiere 1000×) | `Lote.valor()` | §6 — ambigüedad de 1000×. |
| **P15** | Quién necesita **reportes/exportaciones** y en qué **formato** | G-3.3, G-5.3 | compradores FR/ES/CH/US, IIAP, cooperativa (§5). |
| **P16** | Volumen: 31 545 kg/año vs *"20 kg promedio por temporada"* — ¿por productor o error? + ratio de rinde | G-1.2, G-1.8 (🧩) | §1 — sanity del modelo de escala. |
| **nueva** | **Roles más allá de OPERATOR/TECHNICIAN** — ¿PRODUCTOR / COORDINADOR / ADMIN (IIAP/Swissaid)? | G-1.10, G-5.4 | Operación comunitaria (§6); P18 confirma solo los dos de control. |

---

## 5. Riesgos y mitigaciones

| Riesgo | Mitigación |
|--------|------------|
| Fijar el esquema Prisma (productores/lotes/calidad) antes de las respuestas | Mantener 🔒 G-3.1; construir la **lógica de dominio** sobre interfaces y mocks hasta P10–P13. |
| Inventar la vainillina mínima o el ratio de rinde | Prohibido — celdas 🧩 `DATO-CLIENTE REQUERIDO`; la prueba corre con PROVISIONAL marcado. |
| Acoplar el Sistema 2 al control del Sistema 1 | Integrar **solo** por el contrato `CorridaDeCurado` (G-6); AT-P-MVC prueba que no se importa el controlador de cámara. |
| Ambigüedad de precio (1000×) propagándose a reportes económicos | Bloquear cualquier cálculo de `valor()` hasta P14; mostrar el valor crudo sin convertir. |
| Patrones presentes solo de nombre (riesgo de nota) | Bloques §3.D y §3.E hacen de cada patrón/pilar una afirmación ejecutable y calificable. |

---

## 6. Contrato de integración con el Sistema 1 — `CorridaDeCurado`

```ts
// domain/shared/CorridaDeCurado.ts  — frontera entre Sistema 2 (gestión) y Sistema 1 (control)
interface CorridaDeCurado {
  id: string;
  loteId: string;            // Sistema 2 es dueño del Lote
  camaraId: string;          // qué cámara la ejecuta (P9)
  inicio: string;            // ISO timestamp
  fin: string | null;
  faseFinal: string | null;  // p. ej. "Afinado (Conditioning)" — alimenta la compuerta de liberación
  telemetriaResumen: { tempProm: number; humProm: number; alertas: number } | null;
  kgCurado: number | null;   // resultado para el rinde
  resultado: "en_proceso" | "completada" | "fallida";
}
```

- **El Sistema 2 crea** la corrida (al pasar un lote a `en_curado`) y **lee su resultado**; **no** controla la cámara.
- **El Sistema 1 ejecuta** la corrida (su `VanillaProductionController` + telemetría) y **publica** `faseFinal`, `kgCurado` y el resumen.
- La compuerta `Lote.puedeLiberar()` (G-1.7) exige `faseFinal === "Afinado"` **y** `EspecificacionCalidad.cumple()`.

---

## 7. Descomposición en tareas de construcción (atómicas)

1. **Modelo de dominio puro** (G-1.4–G-1.8) — `EspecificacionCalidad`, máquina de estados `Lote`, latencia, compuerta, rinde. Pairings: AT-D1…D5.
2. **Contrato de integración** (G-6) — `CorridaDeCurado` + `puedeLiberar()`. Pairings: AT-D4, AT-I4.
3. **Patrones + repos** (G-2, G-3.2) — interfaces de repo, mocks, `ReporteFactory`, Prisma Singleton, eventos Observer. Pairings: AT-P-*.
4. **Servicios + API** (G-4) — CRUD, crearDesdeCosecha, liberar+evento, Zod. Pairings: AT-I1…I3, AT-I7.
5. **Exportación** (G-3.3, G-5.3) — exportadores CSV/PDF. Pairings: AT-I5, AT-E3. *(formato 🧩 P15)*
6. **Frontend de gestión** (G-5) — panel, trazabilidad, restricción por rol. Pairings: AT-E1…E4.
7. **Docs + pedagogía** (G-7) — README/PATTERNS.md + §3.E. Pairings: §3.E, AT-P-*.
8. **Esquema persistente + alcance** (G-1.1–G-1.3, G-1.9, G-1.10, G-3.1) — **solo tras** responder P9–P13. Pairings: AT-I1…I3, AT-I6.

---

*Este documento es la fuente de verdad de requisitos del **Sistema 2 (Gestión del Proceso Completo)**. Se integra con el **Sistema 1** vía `CorridaDeCurado`. No fijar esquema persistente hasta responder P9–P13. Actualizar cada celda 🔒/🧩 a medida que se respondan las preguntas y las pruebas pasen a verde.*

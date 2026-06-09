# 🍂 Vainilla Gold — Preguntas para el Cliente e Información Faltante

**Proyecto:** Planta de Curado Comunitaria de Vainilla (IIAP — Fortalecimiento de modelos productivos y bioeconomía territorial)
**Base de ingeniería:** `junio/vanilla-next/` (reconstrucción OOP del simulador `iaap`)
**Fuente:** `/.claude/proyecto-diagnostico.md` (diagnóstico de campo) + `vanilla-next-RTM-ATDD.md`
**Estado:** Borrador v1 — para enviar al cliente / equipo IIAP.

> **Cómo leer este documento.** El diagnóstico describe muy bien el proceso **artesanal tal como se practica hoy**. Lo que falta es la información para diseñar la **planta de curado tecnificada** que se nos pide construir (setpoints, hardware, trazabilidad y reglas de negocio). Abajo se separa lo que **ya sabemos**, lo que **nos falta** y las **preguntas concretas** (las bloqueantes en **negrita**).

---

## 1. Lo que YA sabemos (confirmado por el diagnóstico)

- **Escala:** 63 productores, 10,16 ha, ~31 545 kg de vainilla verde/año, 2 cosechas/año. Crecimiento proyectado desde el 4.º año (Plan de Negocios IIAP).
- **Cosecha:** meses jun, jul, oct, nov, dic; temporada ~6 semanas, **escalonada** (polinización flor a flor). Madurez ~9 meses, criterio visual verde→amarillo.
- **Ventana crítica:** objetivo de 6 h entre cosecha y procesamiento (en la práctica se extiende por transporte/mareas/caminos).
- **Almacenamiento pre-curado:** artesanal, sombra y ventilación natural, cajones de madera, cubierto con tela de algodón, **sin control de T°/HR**.
- **Proceso de curado real (SIN escaldado en agua caliente):**
  1. Desinfección + envoltura en tela de algodón blanca, 24 h.
  2. Sudado/marchitado: sol 2 h AM + 2 h PM (~3 meses); sin sol, **cámara de bombillos** (luz amarilla incandescente, ~4 h); de noche en mantas dentro de cajones oscuros; masaje suave desde el 4.º día, semanal.
  3. Secado: al sol, ~90 días, hasta **humedad final 25–32 %** (prueba de flexibilidad).
  4. Afinado/reposo: 2–3 meses antes del mercado.
- **Calidad/mercado:** análisis de vainillina vía Swissaid; longitud de vaina 14–16 cm; ya exportan (Francia, España, Suiza, EE. UU.); venden a restaurantes/repostería.
- **Problema principal:** moho/hongos por exceso de **humedad relativa ambiental** y falta de control climático; pérdida de aroma por curado incompleto/interrumpido; deterioro en el transporte previo al curado.
- **Objetivo del apoyo:** mejorar calidad (tecnificación del curado) **y** aumentar volumen; eje central = **plantas de curado comunitarias**. Interés alto en piloto tecnológico (sensores/cámaras automatizadas).

---

## 2. Información que NOS FALTA (vacíos que impiden completar el sistema)

| # | Vacío | Por qué bloquea | Afecta a |
|---|---|---|---|
| V1 | **Setpoints objetivo de la cámara tecnificada** (T° y HR por etapa) | El diagnóstico describe el proceso artesanal, no las metas de control automatizado. Hoy los números en `phases.ts` son **PROVISIONALES**. | FR-01, FR-02, FR-04 (control) |
| V2 | **¿Se introduce escaldado o se replica el método artesanal bajo control?** | Decide si `EscaldadoPhase` vive o se elimina; cambia toda la secuencia. | FR-04 |
| V3 | **Reglas de humedad / alarma anti-moho** (umbral %HR y tiempo) | Es el problema #1 del cliente; sin umbral no podemos disparar la alerta ni el actuador. | FR-02, FR-10 |
| V4 | **Lista de hardware de la planta** (actuadores y sensores reales) | El modelo de actuadores actual es solo "resistencia/calentador". Falta deshumidificación, ventilación, cámara de bombillos, etc. | FR-02, FR-03 |
| V5 | **Granularidad del lote/batch y campos del productor** | Define el esquema de datos de trazabilidad (no se puede fijar Prisma sin esto). | FR-16, FR-17 |
| V6 | **Umbrales de los criterios de calidad** (vainillina mínima, etc.) | Sin el mínimo aceptable no se puede implementar la compuerta de liberación. | FR-19 |
| V7 | **Unidad y moneda del precio** ("3000 el gramo" / "USD/Local") | Ambigüedad de **1000×** (gramo vs kg) y de moneda; afecta cualquier cálculo económico/reporte. | FR-20, negocio |
| V8 | **Conectividad real en los sitios** | Valida el diseño offline-first (buffer/sincronización). | FR-09, NFR-03 |
| V9 | **N.º de cámaras por planta y N.º de plantas del piloto** | Define si el sistema es de una cámara (MVP) o multi-cámara/multi-planta. | FR-21 (alcance) |
| V10 | **Duraciones exactas para las compuertas** (afinado 2 vs 3 meses; solape sudado/secado) | El diagnóstico mezcla "sudado ~3 meses" y "secado 90 días"; necesitamos la secuencia/tiempos definitivos. | FR-05, FR-07 |

---

## 3. Preguntas para el cliente (las **bloqueantes** en negrita)

### A. Proceso y setpoints de control
1. **¿La planta tecnificada *replica* el método artesanal bajo control climático, o *introduce* pasos nuevos (p. ej. escaldado en agua caliente)?** *(Decide si conservamos o eliminamos `EscaldadoPhase`.)*
2. **Para la cámara controlada, ¿cuáles son las metas de temperatura y humedad relativa por etapa** (desinfección/envoltura, sudado, secado, afinado)? *(El diagnóstico da el comportamiento artesanal, no los setpoints.)*
3. La **cámara de bombillos**: ¿qué T°/HR logra realmente y cómo se define "no hay sol" en términos operativos (umbral de luz, horario, interruptor del operador)?
4. **Alarma de riesgo de moho: ¿a qué %HR y durante cuánto tiempo sostenido debe alertar el sistema?** *(Umbral de FR-10/AT-10.)*
5. Confirmar la banda de **humedad final del secado**: el diagnóstico dice **25–32 %** (el simulador original tenía 25–35 %). ¿Correcto?
6. Duración exacta del **afinado/reposo** para la compuerta de liberación: ¿**2 o 3 meses**? ¿El sudado (~3 meses) y el secado (90 días) son secuenciales o se solapan?

### B. Hardware / planta
7. ¿Qué **actuadores** tendrá realmente la planta? (deshumidificador, calentador, ventilación, cámara de bombillos, UV, otros).
8. ¿Qué **sensores** y cuántos por cámara? Se confirman temperatura interior + exterior y humedad; ¿algo más (CO₂, flujo de aire, peso/merma)?
9. ¿Cuántas **cámaras por planta** y cuántas **plantas** en el piloto?

### C. Datos / trazabilidad
10. **¿Cuál es la granularidad del lote/batch?** (¿por productor por día de cosecha? ¿por carga de cámara?). *(Define FR-17 y el esquema.)*
11. ¿Qué **campos del productor** se registran además de cantidad/hectáreas (GPS, comunidad, contacto)?
12. **Vainillina:** ¿quién la registra (Swissaid) y cuál es el **mínimo aceptable** para liberar un lote?
13. ¿Se debe capturar la **latencia cosecha→procesamiento** (objetivo 6 h)? ¿Es una compuerta dura de calidad o solo una métrica?

### D. Negocio / reportería
14. **Aclaración de precio:** el diagnóstico dice "**3000–3200 el gramo**" y también "USD/Local". Confirmar **moneda (¿COP?) y unidad (gramo vs kg)**.
15. ¿Quién necesita **reportes/exportaciones** y en qué formato (compradores en FR/ES/CH/US, IIAP, la cooperativa)?
16. Verificación de volumen: 31 545 kg/año total vs "**20 kg promedio por temporada**". ¿Los 20 kg son **por productor** o es un dato a corregir?

### E. Conectividad / operación
17. ¿Cómo es la **conectividad real** en los sitios de planta (celular intermitente, LoRa, totalmente offline con sincronización periódica)?
18. ¿Quién **opera** la planta día a día (OPERATOR) vs quién **mantiene/calibra** (TECHNICIAN)? *(Confirma el modelo de roles.)*

---

## 4. Verificación rápida (3 datos críticos a confirmar)

- Vainilla fresca por temporada (kg): **31 545** — ¿total del proyecto?
- Método de curado principal: **artesanal con exposición al sol y almacenado en oscuro** — ¿correcto que NO hay escaldado?
- Precio de venta actual: **3000 (¿COP?) por gramo** — confirmar moneda y unidad (ver P14).

---

*Las respuestas a la Sección 3 desbloquean el diseño definitivo del backend (esquema de datos) y del frontend (reportes y compuertas de calidad). Hasta entonces, el MVP de control de una cámara (capa L1 del RTM) avanza con valores PROVISIONALES claramente marcados.*

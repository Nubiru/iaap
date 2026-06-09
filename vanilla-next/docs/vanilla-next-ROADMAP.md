# 🍂 Vanilla Gold Curing System — Next.js Rebuild Roadmap

Full-stack Next.js port of the `iaap` simulator, rebuilt as a layered OOP application
that demonstrates **6 design patterns** (MVC, Repository, Factory, Singleton, Observer,
Dependency Injection) on top of the existing **SOLID** core.

## Locked decisions

| Decision | Choice |
|---|---|
| Architecture template | **anan-yarok** — Clean Architecture (`domain` / `application` / `infrastructure`), real OOP classes, `I*Repository` interfaces |
| Simulation execution | **Server-authoritative** — the controller ticks on the server, persists telemetry, frontend reads via API/SSE |
| Database | **SQLite + Prisma** (same Repository code as Postgres; swap adapter later) |
| Location | **`junio/vanilla-next/`** (new sibling to `iaap/`) |
| Auth | **Simple role toggle** (OPERATOR / TECHNICIAN) in the UI for now; NextAuth deferred |
| Stack | Next.js 15 (App Router, no `src/`), React 19, TypeScript strict, Tailwind v4, shadcn **new-york / slate**, Biome, Zod, recharts, Jest + Playwright |

## Design-pattern → system mapping

| Pattern | Where it lives |
|---|---|
| **MVC** | App Router pages (View) → Server Actions / API routes (Controller) → Domain + Application services (Model) |
| **Repository** | `ITelemetryRepository`, `IRunRepository` (Prisma impls) replace the localStorage `TelemetryLogger` and `MockWiFiClient` |
| **Factory** | `SensorFactory`, `ActuatorFactory`, `PhaseFactory` create domain objects by type |
| **Singleton** | Prisma client; `SimulationManager` (the single live engine) |
| **Observer** | The controller's existing `subscribe/notify` — formalized as a `Subject`, surfaced to the UI via SSE |
| **Dependency Injection** | `VanillaProductionController` already injects all deps via constructor — kept and wired through a composition root |

## Target layout (mirrors anan-yarok)

```
junio/vanilla-next/
├── app/
│   ├── (dashboard)/page.tsx          # View: live panel
│   ├── api/
│   │   ├── simulation/route.ts        # Controller: start/stop/reset/state
│   │   ├── simulation/stream/route.ts # SSE (Observer → UI)
│   │   └── telemetry/route.ts         # history
│   ├── actions/                       # server actions (control, calibration)
│   ├── layout.tsx, globals.css
├── domain/
│   ├── interfaces.ts                  # ISensor, IActuator, IProcessingPhase, ITelemetryRepository...
│   ├── sensors/  actuators/  phases/  # ported OOP hierarchies (SOLID intact)
│   ├── controller/VanillaProductionController.ts
│   ├── shared/Subject.ts  Range.ts    # Observer base, value objects
├── application/
│   ├── SimulationManager.ts           # Singleton server engine + tick driver
│   └── factories/                     # Sensor/Actuator/Phase factories
├── infrastructure/
│   └── persistence/prisma/            # PrismaTelemetryRepository + mappers, client singleton
├── components/ui/                     # shadcn
├── lib/                               # utils, env (zod), composition root / DI
├── prisma/schema.prisma               # SQLite: Run, TelemetryEntry
└── components.json, biome.json, tsconfig.json ...
```

## Phases

### Phase 0 — Scaffold & tooling
Generate the Next.js app, shadcn (new-york/slate), Biome, Prisma+SQLite, path aliases
(`@/domain`, `@/application`, `@/infrastructure`). Confirm `dev` + `build` boot clean.

### Phase 1 — Domain layer (port `core/`, SOLID + interfaces)
Port `interfaces.ts`, `Sensor`→`Temperature/HumiditySensor`, `HeatingResistanceRelay`,
`CuringPhase`→4 phases, `Range`. Rename `IDataLogger`→`ITelemetryRepository`,
drop browser-only `IWiFiClient`. Add domain repo interfaces. Unit-test hysteresis,
LSP clamping, phase transitions.

### Phase 2 — Patterns layer (Factory, Singleton, DI)
`SensorFactory` / `ActuatorFactory` / `PhaseFactory`. Formalize Observer as a reusable
`Subject`. Composition root that wires the controller with factories + repositories.

### Phase 3 — Infrastructure (persistence)
Prisma schema (`Run`, `TelemetryEntry`), `PrismaTelemetryRepository` + mappers,
Prisma client Singleton, migrations + seed.

### Phase 4 — Server engine + backend (MVC Controller)
`SimulationManager` Singleton holding the live controller + `setInterval` tick driver,
persisting telemetry each tick. API routes / server actions: start, stop, reset,
jumpToPhase, calibrate, setManualOverride, setEnv, getState. SSE stream endpoint
(Observer → UI). Zod validation + error handling. (Note deployment caveat: long-lived
interval works under `next dev`/node; serverless would need a cron/poll driver.)

### Phase 5 — Frontend (View) with shadcn
Dashboard: sensor cards, actuator state, phase progress, recharts telemetry, control
buttons, environment sliders. Realtime via SSE hook. Role toggle gating TECHNICIAN-only
actions (calibration, manual override, jump phase). Telemetry history table. SOLID/
patterns explorer tab (port the README content).

### Phase 6 — Docs, tests, polish
README with the pattern map + ported Mermaid UML. Integration tests (API + repo),
e2e happy path. A `PATTERNS.md` mapping each pattern to its file(s).

---
*This roadmap is the source of truth. We execute phase by phase, reviewing at each gate.*

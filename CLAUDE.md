# Bridge-Template — Agent Guide

This is a public skeleton from Bridge2AI for building Vue 3 + Express micro-tools (reports, dashboards, 3D views). Designed to be navigated and extended by an AI agent. If you're picking this up cold, read this top-to-bottom; everything you need is here.

## What this is

A two-app monorepo (`backend/` + `frontend/`) with a shared `data/` folder. Both ends auto-discover modules at startup/build via filesystem glob. The "Templates" menu shows three working layout examples; clients copy the closest one and customize.

## What this is NOT

- **No auth**, no login, no user accounts.
- **No database** — data lives in JSON files under `/data`. The backend exposes a `DataSource<T>` interface so clients can swap in a real source.
- **No admin UI**.
- **No multi-tenant logic** (the parent project Core has multi-tenancy; this skeleton deliberately does not).

If you're tempted to add any of the above, stop and check with the user first.

## Architecture

```
Bridge-Template/
├── Makefile                     # entry point: make install, make start, make build, make test
├── README.md
├── CLAUDE.md                    # this file
├── data/                        # JSON sample data
├── backend/
│   └── src/
│       ├── core/
│       │   ├── module-loader.ts # globs modules/*/module.config.ts
│       │   └── data/            # DataSource<T> + JsonFileDataSource
│       └── modules/             # auto-discovered
└── frontend/
    └── src/
        ├── core/
        │   ├── module-loader.ts # vite glob via import.meta.glob
        │   ├── router.ts        # builds vue-router routes from modules
        │   └── shell/           # Header, Sidebar, Layout
        └── modules/             # auto-discovered
```

`make start` runs both ends. Vite proxies `/api/*` to the backend on port 3000.

## Module system

A module is a self-registering folder.

### Backend module shape

`backend/src/modules/<name>/`:

- `module.config.ts` — exports `config: BackendModuleConfig` with `{ name, basePath }`
- `routes.ts` — exports a `Router` as default
- `service.ts` — business logic, instantiates a `DataSource<T>`
- `types.ts` — types specific to this module

The core loader globs `modules/*/module.config.ts`, mounts each module's router at `basePath`, and exposes `GET /api/_modules` returning the list of registered modules.

### Frontend module shape

`frontend/src/modules/<name>/`:

- `module.config.ts` — exports `config: FrontendModuleConfig` with `{ name, route, view, menu: { group, label, icon? } }`
- `views/<Page>.vue` — the page component
- `components/` — module-local components
- `store.ts` — optional Pinia store

The frontend `core/module-loader.ts` uses `import.meta.glob('../modules/*/module.config.ts', { eager: true })`, builds vue-router routes, and groups sidebar entries by `menu.group`.

## The three example templates

All three live under `modules/template-*` on both ends and group under the "Templates" sidebar menu.

| Template | Route | Layout demonstrates |
|---|---|---|
| `template-jobs` | `/templates/jobs` | Multi-tab table report with filter/refresh/export actions |
| `template-dashboard` | `/templates/dashboard` | KPI grid + Chart.js charts + status list, refresh-only |
| `template-3d` | `/templates/3d` | Three.js canvas + click-to-open bottom panel with tabs |

Pick the closest one as a starting point when adding a new module.

## Data layer

```ts
interface DataSource<T> {
  list(): Promise<T[]>
  get(id: string): Promise<T | null>
}
```

The default `JsonFileDataSource<T>` reads from `/data/<filename>.json`. To use a real source, implement the interface (e.g., `PostgresDataSource`) and change the one line in `service.ts` that instantiates it.

CSV is **not** included — it's a one-file extension. See the `wiring-a-data-source` skill.

## How to add a module

> Tip: invoke the `adding-a-module` skill instead of doing this by hand. It generates the files for you.

1. Pick the closest existing template as a reference.
2. Create `backend/src/modules/<name>/` with `module.config.ts`, `routes.ts`, `service.ts`, `types.ts`.
3. Create `frontend/src/modules/<name>/` with `module.config.ts`, `views/<View>.vue`, optional `store.ts`.
4. Restart `make start` (Vite picks up frontend modules on save; backend needs a restart for new modules).
5. Verify the new module shows up at `GET /api/_modules` and in the sidebar.

## How to add a report

A report is just a module — typically modeled on `template-jobs` (table + filters + export). See the `creating-a-report` skill.

## Conventions

- TypeScript on both ends.
- Module names are kebab-case and unique across both ends (the same name on both sides identifies a paired full-stack module).
- Backend `basePath` starts with `/api/`.
- Frontend routes are decided by the module — convention is `/templates/<name>` for example modules, free-form for client modules.
- Sample data is small (10–50 records) and lives in `/data/<topic>.json`. Larger demo datasets live in `data/demo/` with their own `README.md`.
- No shared types package — each end declares its own. Add a `shared/` folder if you find yourself duplicating heavily.

## Style references — clone these, don't reinvent

The three template modules are the canonical style reference. When building a new module, **read the matching template first** and copy its patterns rather than rolling your own.

| If you're building… | Clone from |
|---|---|
| A 3D scene with bars on a grid | `frontend/src/modules/template-3d/views/SceneView.vue` |
| A bottom detail panel with tabs | `frontend/src/modules/template-3d/components/DetailPanel.vue` |
| A tabular report | `frontend/src/modules/template-jobs/views/JobsView.vue` |
| A KPI dashboard | `frontend/src/modules/template-dashboard/views/DashboardView.vue` |

Specific things future agents have gotten wrong and should not repeat:

- **3D bar colors:** the viridis stops in `SceneView.vue` (`#440154` → `#fde725`) are the house style. Map a `[0, 1]` value through them. Do not introduce discrete red/green/amber zone colors unless the user explicitly asks for traffic-light feedback.
- **Bottom panels:** copy `DetailPanel.vue`'s structure (tabbed, `max-height: 42–48%`, scoped `--bridge-*` tokens). Don't write a panel skeleton from scratch.
- **Sparklines / trends:** prefer Chart.js (already a dep) over hand-rolled SVG paths.
- **Currency:** the `data/demo/` dataset is **CAD**. Format with `Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' })`.
- **Buttons:** the `.btn`, `.btn-primary`, `.btn-outline`, `.btn-icon` utility classes in `frontend/src/assets/global.scss` are the only button styles — don't redefine them per module.

## Commands

| Command | Does |
|---|---|
| `make install` | Install backend + frontend deps |
| `make start` | Run both concurrently (backend `:3000`, frontend `:5173`) |
| `make build` | Backend type-check + frontend production build |
| `make test` | Vitest on both ends |
| `make typecheck` | Type-check both ends without building |
| `make clean` | Remove `node_modules` and `dist` |

Always use `make start` — never `npm run dev` directly.

## When extending, invoke these skills

- **`adding-a-module`** — for any new full-stack module
- **`wiring-a-data-source`** — for any new `DataSource<T>` implementation (CSV, REST, DB)
- **`creating-a-report`** — for the report-style module pattern (table + filters + export)

## "How do I start?"

1. Run `make install && make start`.
2. Visit `http://localhost:5173` and click through the three templates in the sidebar.
3. Pick the one closest to what you want to build.
4. Ask me to invoke the `adding-a-module` skill — I'll scaffold a new module for you.

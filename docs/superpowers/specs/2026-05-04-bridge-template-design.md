# Bridge-Template Design

**Date:** 2026-05-04
**Status:** Approved (brainstorming)
**Repo:** https://github.com/niels-bridge2ai/Bridge-Template

## Purpose

A public-facing, MIT-licensed skeleton derived from Bridge2AI's internal Core. Lets clients fork and build their own micro-tools (reports, dashboards, 3D views) on a familiar stack without inheriting Core's auth, modules, admin, or database. Designed to be navigated and extended by AI agents (Claude Code) as much as humans.

**Out of scope:** auth, login, user management, admin UI, database, multi-tenant architecture, CI workflows.

## Stack

- **Frontend:** Vue 3, Vite, vue-router, Pinia, SCSS, Three.js (3D template), Vitest
- **Backend:** Node.js, Express, TypeScript, Vitest
- **Tooling:** Make (single entry point), ESLint, Prettier
- **License:** MIT (already in repo)

## Repo Structure

```
Bridge-Template/
├── Makefile                        # make install | start | build | test | clean
├── README.md                       # < 120 words, human quick-start
├── CLAUDE.md                       # rich agent guidance (~300-500 lines)
├── LICENSE                         # MIT (already present)
├── .gitignore
├── .env.example
├── .claude/
│   └── skills/
│       ├── adding-a-module/SKILL.md
│       ├── wiring-a-data-source/SKILL.md
│       └── creating-a-report/SKILL.md
├── data/                           # JSON sample data
│   ├── jobs.json
│   ├── production-status.json
│   └── scene.json
├── branding/                       # logo, colors — clients edit on fork
│   ├── logo.svg
│   └── theme.scss
├── backend/
│   ├── package.json
│   ├── tsconfig.json
│   ├── src/
│   │   ├── index.ts                # express bootstrap
│   │   ├── core/
│   │   │   ├── module-loader.ts    # auto-discovery via glob
│   │   │   └── data/
│   │   │       ├── DataSource.ts   # interface
│   │   │       └── JsonFileDataSource.ts
│   │   └── modules/
│   │       ├── template-jobs/
│   │       ├── template-dashboard/
│   │       └── template-3d/
│   └── tests/
└── frontend/
    ├── package.json
    ├── vite.config.ts
    ├── tsconfig.json
    ├── index.html
    ├── src/
    │   ├── main.ts
    │   ├── App.vue
    │   ├── core/
    │   │   ├── shell/              # header, sidebar, layout
    │   │   ├── module-loader.ts    # vite glob for module.config.ts
    │   │   └── router.ts
    │   └── modules/
    │       ├── template-jobs/
    │       ├── template-dashboard/
    │       └── template-3d/
    └── tests/
```

## Module System

A module is a self-registering folder with backend slice + frontend slice. Both ends auto-discover modules at startup/build via filesystem glob.

### Backend Module Shape

`backend/src/modules/<name>/`:
```
template-jobs/
├── module.config.ts    # exports { name, basePath, menu? }
├── routes.ts           # exports an Express Router
├── service.ts          # business logic, uses DataSource
└── types.ts            # shared types for this module
```

The core loader (`backend/src/core/module-loader.ts`) globs `modules/*/module.config.ts`, mounts each module's `routes.ts` Router at `module.config.basePath`, and exposes `GET /api/_modules` returning the list of registered modules (for diagnostic + frontend verification).

### Frontend Module Shape

`frontend/src/modules/<name>/`:
```
template-jobs/
├── module.config.ts    # exports { name, route, menu: { group, label, icon } }
├── views/              # Vue page components
├── components/         # module-local components
└── store.ts            # optional Pinia store
```

Frontend core uses `import.meta.glob('./modules/*/module.config.ts', { eager: true })`, registers each module's route with vue-router, and constructs the sidebar menu by grouping `module.config.menu` entries by `menu.group`. The "Templates" group holds the three example templates.

### Shared Contract

Backend and frontend share only the module **name** as a string and the **basePath** URL convention. Frontend code calls `basePath` URLs directly. No shared types package — each end declares its own types. (CLAUDE.md notes that a `shared/` folder can be added if a client wants to share types.)

## The Three Templates

All three live as real modules under `modules/template-*` and group under a "Templates" sidebar menu entry.

### `template-jobs` — Multi-tab report with actions
- **Frontend route:** `/templates/jobs`
- **Layout:** top bar with filters + action buttons (Export, Refresh); tab strip ("Overview", "Schedule", "Resources"); each tab renders a table view of `data/jobs.json`
- **Backend:** `GET /api/jobs` (list), `GET /api/jobs/:id` (one)
- **Demonstrates:** tabbed views, table rendering, row actions, filter state in URL query params

### `template-dashboard` — Production status dashboard
- **Frontend route:** `/templates/dashboard`
- **Layout:** KPI card grid on top, two charts below (line + bar), status list at bottom; refresh button only — no other interaction
- **Backend:** `GET /api/production-status`
- **Demonstrates:** dashboard grid, chart usage (Chart.js), refresh/polling pattern
- **Chart library:** Chart.js (lightweight, well-known, simple Vue wrapper)

### `template-3d` — 3D view with bottom panel popup
- **Frontend route:** `/templates/3d`
- **Layout:** full-viewport Three.js canvas; clicking a 3D object opens a bottom-anchored panel with tabs ("Details", "History", "Actions"); panel is dismissable
- **Backend:** `GET /api/scene` returns objects: `{ id, position: [x,y,z], type, label }`
- **Demonstrates:** Three.js setup, object picking via raycaster, panel-on-select pattern, tabbed detail view

Each module's `module.config.ts` registers under `menu.group: 'Templates'` so the sidebar auto-groups them.

## Data Layer

File-based by default, behind a swappable interface so clients can plug in real sources later without rewriting modules.

### Interface

`backend/src/core/data/DataSource.ts`:
```ts
export interface DataSource<T> {
  list(): Promise<T[]>
  get(id: string): Promise<T | null>
}
```

### Default Implementation

`backend/src/core/data/JsonFileDataSource.ts`:
- Constructor: `(filename: string)` — relative to `/data` at repo root
- `list()`: reads + parses the file, returns the array
- `get(id)`: returns the matching record or `null`
- Reads on each call (no caching — datasets are small, simplicity wins)
- Throws clear errors if the file is missing or malformed

### Module Usage

Each module's `service.ts` instantiates the data source it needs:
```ts
import { JsonFileDataSource } from '../../core/data/JsonFileDataSource'
const jobsSource = new JsonFileDataSource<Job>('jobs.json')
```
(Or via a `tsconfig` path alias if one is set up — the loader doesn't care.)

### Swapping

To use a real DB, a client implements `DataSource<T>` (e.g., `PostgresDataSource`) and changes the one line in `service.ts`. CLAUDE.md and the `wiring-a-data-source` skill teach this. CSV is **not** shipped — CLAUDE.md notes adding a `CsvFileDataSource` is a one-file extension if needed.

### Sample Data

Three JSON files ship with realistic-but-fake records (10–50 each) so the templates work out of the box:
- `data/jobs.json` — list of job/operation records
- `data/production-status.json` — KPIs + chart series + status entries
- `data/scene.json` — list of placeable 3D objects

## App Shell (Frontend)

- **Header:** Bridge2AI logo (left), page title, footer "Powered by Bridge2AI" in footer
- **Sidebar:** auto-built from module `menu` entries, grouped by `menu.group`
- **Main area:** active route's view
- **No login screen, no user menu, no admin panel**

## AI Agent Guidance

### `CLAUDE.md` (rich, ~300–500 lines)

Sections:
1. **What this is** — one-paragraph summary, link to README
2. **Architecture overview** — backend/frontend/modules/data, with small ASCII diagram
3. **Module system** — contract, auto-discovery, `module.config.ts` shape, examples from the three templates
4. **The three templates** — what each demonstrates, when to use as starting point
5. **Data layer** — interface, JSON default, how to swap
6. **How to add a module** — step-by-step with copy-pasteable starter
7. **How to add a report** — "a report is just a module — here's the typical shape," points at `template-jobs`
8. **Conventions** — naming, file layout, where state lives
9. **Commands** — `make install`, `make start`, `make build`, `make test`, `make clean`
10. **What this repo is NOT** — no auth, no DB, no admin (so the agent doesn't try to add them)
11. **Pointers to skills** — when extending X, invoke skill Y

### `.claude/skills/`

Three custom skills, each a folder with a `SKILL.md` (frontmatter + body), following superpowers skill conventions:

- **`adding-a-module/`** — interactive guide. Asks: name, backend or full-stack, menu group, data source. Generates the folder + files.
- **`wiring-a-data-source/`** — guides creating a new `DataSource<T>` implementation (CSV, REST, DB). Includes the interface contract.
- **`creating-a-report/`** — specialization of `adding-a-module` for the "report" pattern (table + filters + export action). Points at `template-jobs` as the reference.

### Bootstrap Prompt Example

In CLAUDE.md, a "How do I start?" section walks through: read CLAUDE.md → pick a template as a base → invoke `adding-a-module` skill if extending.

## Branding

Bridge2AI-branded out of the box:
- Logo in header (Bridge2AI mark, sourced from Core if available)
- Color palette matches Bridge2AI primary
- Footer: "Powered by Bridge2AI"
- Page title: "Bridge Template"
- Assets in `branding/` so clients can locate-and-replace easily on fork. No config-driven swap — clients edit the files directly.

## Tooling

### Makefile

Single entry point. Targets:
- `make install` — installs backend + frontend dependencies (runs `npm ci` in each)
- `make start` — runs both concurrently (backend on `:3000`, Vite frontend on `:5173` proxying `/api` to backend)
- `make build` — production build of frontend, type-check of backend
- `make test` — runs Vitest on both ends
- `make clean` — removes `node_modules/` and `dist/`

CLAUDE.md and README direct users to `make start` — never `npm run dev` directly.

### Conventions

- TypeScript on both ends
- ESLint + Prettier configs, minimal but present
- `.gitignore` covers `node_modules/`, `dist/`, env files
- `.env.example` only — no real env files committed
- Backend port and frontend port are configurable via env

## Testing

Minimal:
- One example unit test per module showing the pattern (e.g., service returns expected data)
- One integration test hitting `GET /api/_modules` to verify auto-registration works
- One frontend mount test for each template view

Not a heavy suite — clients build out their own. `make test` runs both ends via Vitest.

## Out of Scope (v1)

- CI workflows (`.github/workflows/`) — clients add their own when they fork. CLAUDE.md notes this.
- CSV data source — JSON only out of the box; CLAUDE.md explains how to add CSV
- Auth, user management, admin UI
- Database integrations
- Multi-tenant architecture
- Shared types package between backend and frontend

## README (under 120 words)

Will cover:
1. What it is (one sentence)
2. `make install` then `make start`
3. Where modules live (`modules/`)
4. Where data lives (`data/`)
5. Pointer: "Ask Claude — the repo has rich CLAUDE.md and skills. Try: 'How do I add a report?'"

## Success Criteria

- `git clone` → `make install` → `make start` produces a running app with three working template routes and Bridge2AI branding
- Adding a new module = creating a folder with `module.config.ts` + the slice files; nothing else
- A new contributor (human or agent) can find their way using only CLAUDE.md and skills — no tribal knowledge required
- Clients can swap the JSON data layer for a real DB by implementing one interface and changing one line per module

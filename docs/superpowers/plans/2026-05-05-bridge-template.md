# Bridge-Template Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a public-facing, MIT-licensed Vue 3 + Express skeleton (Bridge-Template) with auto-discovered modules, three example layout templates, JSON-file data layer, rich CLAUDE.md + custom skills, and a Makefile-driven workflow.

**Architecture:** Two top-level apps (`backend/`, `frontend/`) sharing a `data/` folder. Both ends auto-discover `modules/<name>/module.config.ts` at startup/build via filesystem glob. No auth, no DB, no admin. App shell auto-builds sidebar menu from module configs; clicking an entry routes to the module's view, which calls the module's backend endpoint, which reads from a swappable `DataSource<T>` (JSON file by default). Single `make start` command runs everything.

**Tech Stack:** Vue 3, Vite, vue-router, Pinia, SCSS, Three.js, Chart.js, TypeScript, Node.js, Express, Vitest, Make.

**Spec:** [docs/superpowers/specs/2026-05-04-bridge-template-design.md](../specs/2026-05-04-bridge-template-design.md)

**Working directory:** `/home/nvries/github/Bridge-Template`

---

## Phase 0 — Repo Bootstrap

### Task 1: Add .gitignore and .env.example

**Files:**
- Create: `.gitignore`
- Create: `.env.example`

- [ ] **Step 1: Write `.gitignore`**

```
node_modules/
dist/
.env
.env.local
.env.*.local
*.log
.DS_Store
.vscode/
.idea/
coverage/
```

- [ ] **Step 2: Write `.env.example`**

```
# Backend
BACKEND_PORT=3000

# Frontend (used by Vite proxy)
VITE_API_URL=http://localhost:3000
```

- [ ] **Step 3: Commit**

```bash
git add .gitignore .env.example
git commit -m "chore: add .gitignore and .env.example"
```

---

### Task 2: Add stub README.md

A short stub now; the final < 120-word version is written in Task 37 once everything else exists.

**Files:**
- Create: `README.md`

- [ ] **Step 1: Write stub README**

```markdown
# Bridge-Template

A public skeleton from Bridge2AI for building micro-tools on Vue 3 + Express.

> 🚧 Setup in progress. See `docs/superpowers/specs/2026-05-04-bridge-template-design.md` for the design.
```

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "docs: add stub README"
```

---

### Task 3: Add stub Makefile

**Files:**
- Create: `Makefile`

- [ ] **Step 1: Write stub Makefile**

```makefile
.PHONY: install start build test clean

install:
	@echo "TODO: install backend + frontend deps"

start:
	@echo "TODO: start backend + frontend concurrently"

build:
	@echo "TODO: build frontend, type-check backend"

test:
	@echo "TODO: run tests on both ends"

clean:
	rm -rf backend/node_modules frontend/node_modules backend/dist frontend/dist
```

- [ ] **Step 2: Commit**

```bash
git add Makefile
git commit -m "chore: add stub Makefile (targets filled in later)"
```

---

## Phase 1 — Backend Bootstrap

### Task 4: Backend package.json

**Files:**
- Create: `backend/package.json`

- [ ] **Step 1: Write `backend/package.json`**

```json
{
  "name": "bridge-template-backend",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js",
    "test": "vitest run",
    "test:watch": "vitest",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "express": "^4.21.0",
    "cors": "^2.8.5"
  },
  "devDependencies": {
    "@types/express": "^4.17.21",
    "@types/cors": "^2.8.17",
    "@types/node": "^22.0.0",
    "tsx": "^4.19.0",
    "typescript": "~5.7.2",
    "vitest": "^2.1.0",
    "supertest": "^7.0.0",
    "@types/supertest": "^6.0.2"
  }
}
```

- [ ] **Step 2: Install**

```bash
cd backend && npm install
```

Expected: dependencies install cleanly.

- [ ] **Step 3: Commit**

```bash
git add backend/package.json backend/package-lock.json
git commit -m "feat(backend): bootstrap package.json with express + vitest"
```

---

### Task 5: Backend tsconfig

**Files:**
- Create: `backend/tsconfig.json`

- [ ] **Step 1: Write `backend/tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ES2022",
    "moduleResolution": "Bundler",
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "strict": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "outDir": "dist",
    "rootDir": "src",
    "declaration": false,
    "sourceMap": true
  },
  "include": ["src/**/*", "tests/**/*"]
}
```

- [ ] **Step 2: Verify**

```bash
cd backend && npx tsc --noEmit
```

Expected: PASS (no source files yet, succeeds trivially).

- [ ] **Step 3: Commit**

```bash
git add backend/tsconfig.json
git commit -m "feat(backend): add tsconfig"
```

---

### Task 6: Minimal Express server with /health

**Files:**
- Create: `backend/src/index.ts`
- Create: `backend/tests/health.test.ts`

- [ ] **Step 1: Write the failing test**

`backend/tests/health.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/index.js'

describe('GET /health', () => {
  it('returns 200 ok', async () => {
    const app = createApp()
    const res = await request(app).get('/health')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ status: 'ok' })
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd backend && npx vitest run tests/health.test.ts
```

Expected: FAIL — cannot import `createApp`.

- [ ] **Step 3: Write minimal implementation**

`backend/src/index.ts`:

```ts
import express, { Express } from 'express'
import cors from 'cors'

export function createApp(): Express {
  const app = express()
  app.use(cors())
  app.use(express.json())
  app.get('/health', (_req, res) => res.json({ status: 'ok' }))
  return app
}

const PORT = Number(process.env.BACKEND_PORT ?? 3000)

if (import.meta.url === `file://${process.argv[1]}`) {
  const app = createApp()
  app.listen(PORT, () => {
    console.log(`[backend] listening on :${PORT}`)
  })
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
cd backend && npx vitest run tests/health.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add backend/src/index.ts backend/tests/health.test.ts
git commit -m "feat(backend): minimal express server with /health"
```

---

## Phase 2 — Backend Data Layer (TDD)

### Task 7: DataSource interface

**Files:**
- Create: `backend/src/core/data/DataSource.ts`

- [ ] **Step 1: Write the interface**

```ts
export interface DataSource<T> {
  list(): Promise<T[]>
  get(id: string): Promise<T | null>
}

export interface Identifiable {
  id: string
}
```

- [ ] **Step 2: Commit**

```bash
git add backend/src/core/data/DataSource.ts
git commit -m "feat(backend): add DataSource interface"
```

---

### Task 8: JsonFileDataSource — list()

**Files:**
- Create: `backend/src/core/data/JsonFileDataSource.ts`
- Create: `backend/tests/JsonFileDataSource.test.ts`
- Create: `backend/tests/fixtures/widgets.json`

- [ ] **Step 1: Create fixture**

`backend/tests/fixtures/widgets.json`:

```json
[
  { "id": "w1", "name": "Widget One" },
  { "id": "w2", "name": "Widget Two" }
]
```

- [ ] **Step 2: Write the failing test**

`backend/tests/JsonFileDataSource.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { JsonFileDataSource } from '../src/core/data/JsonFileDataSource.js'

interface Widget { id: string; name: string }

const fixturesDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'fixtures')

describe('JsonFileDataSource.list', () => {
  it('returns all records from the JSON file', async () => {
    const ds = new JsonFileDataSource<Widget>('widgets.json', fixturesDir)
    const all = await ds.list()
    expect(all).toHaveLength(2)
    expect(all[0].id).toBe('w1')
  })
})
```

- [ ] **Step 3: Run test to verify it fails**

```bash
cd backend && npx vitest run tests/JsonFileDataSource.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 4: Write implementation**

`backend/src/core/data/JsonFileDataSource.ts`:

```ts
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DataSource, Identifiable } from './DataSource.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
// Resolve `<repo>/data` from this file's location, regardless of cwd.
// Works in dev (src/core/data/) and prod (dist/core/data/).
const DEFAULT_DATA_DIR = path.resolve(__dirname, '..', '..', '..', '..', 'data')

export class JsonFileDataSource<T extends Identifiable> implements DataSource<T> {
  private readonly absolutePath: string

  constructor(filename: string, dataDir: string = DEFAULT_DATA_DIR) {
    this.absolutePath = path.join(dataDir, filename)
  }

  async list(): Promise<T[]> {
    const raw = await fs.readFile(this.absolutePath, 'utf8')
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      throw new Error(`Expected array in ${this.absolutePath}, got ${typeof parsed}`)
    }
    return parsed as T[]
  }

  async get(id: string): Promise<T | null> {
    const all = await this.list()
    return all.find((r) => r.id === id) ?? null
  }
}
```

- [ ] **Step 5: Run test to verify it passes**

```bash
cd backend && npx vitest run tests/JsonFileDataSource.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add backend/src/core/data/JsonFileDataSource.ts backend/tests/JsonFileDataSource.test.ts backend/tests/fixtures/widgets.json
git commit -m "feat(backend): JsonFileDataSource.list()"
```

---

### Task 9: JsonFileDataSource — get() and error cases

**Files:**
- Modify: `backend/tests/JsonFileDataSource.test.ts`

- [ ] **Step 1: Add tests**

Append to `backend/tests/JsonFileDataSource.test.ts`:

```ts
describe('JsonFileDataSource.get', () => {
  it('returns the record matching id', async () => {
    const ds = new JsonFileDataSource<Widget>('widgets.json', fixturesDir)
    const w = await ds.get('w2')
    expect(w?.name).toBe('Widget Two')
  })

  it('returns null when id is not found', async () => {
    const ds = new JsonFileDataSource<Widget>('widgets.json', fixturesDir)
    expect(await ds.get('missing')).toBeNull()
  })
})

describe('JsonFileDataSource error cases', () => {
  it('throws a clear error when file is missing', async () => {
    const ds = new JsonFileDataSource<Widget>('does-not-exist.json', fixturesDir)
    await expect(ds.list()).rejects.toThrow()
  })

  it('throws a clear error when file is not an array', async () => {
    const ds = new JsonFileDataSource<Widget>('not-array.json', fixturesDir)
    await expect(ds.list()).rejects.toThrow(/Expected array/)
  })
})
```

- [ ] **Step 2: Add fixture for not-array case**

`backend/tests/fixtures/not-array.json`:

```json
{ "id": "x" }
```

- [ ] **Step 3: Run tests**

```bash
cd backend && npx vitest run tests/JsonFileDataSource.test.ts
```

Expected: PASS (implementation already covers these).

- [ ] **Step 4: Commit**

```bash
git add backend/tests/JsonFileDataSource.test.ts backend/tests/fixtures/not-array.json
git commit -m "test(backend): cover JsonFileDataSource get() and error cases"
```

---

## Phase 3 — Backend Module Loader (TDD)

### Task 10: ModuleConfig type

**Files:**
- Create: `backend/src/core/module-loader.ts`

- [ ] **Step 1: Write the type and a stub function**

```ts
import { Router } from 'express'

export interface BackendModuleConfig {
  name: string
  basePath: string
}

export interface LoadedModule {
  config: BackendModuleConfig
  router: Router
}

export async function loadModules(_modulesDir: string): Promise<LoadedModule[]> {
  return []
}
```

- [ ] **Step 2: Commit**

```bash
git add backend/src/core/module-loader.ts
git commit -m "feat(backend): add ModuleConfig type and loader stub"
```

---

### Task 11: Module loader discovers modules

**Files:**
- Modify: `backend/src/core/module-loader.ts`
- Create: `backend/tests/module-loader.test.ts`
- Create: `backend/tests/fixtures/modules/example/module.config.ts`
- Create: `backend/tests/fixtures/modules/example/routes.ts`

- [ ] **Step 1: Create fixture module**

`backend/tests/fixtures/modules/example/module.config.ts`:

```ts
import type { BackendModuleConfig } from '../../../../src/core/module-loader.js'
export const config: BackendModuleConfig = {
  name: 'example',
  basePath: '/api/example'
}
```

`backend/tests/fixtures/modules/example/routes.ts`:

```ts
import { Router } from 'express'
const router = Router()
router.get('/', (_req, res) => res.json({ ok: true }))
export default router
```

- [ ] **Step 2: Write the failing test**

`backend/tests/module-loader.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadModules } from '../src/core/module-loader.js'

const fixturesDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'fixtures/modules')

describe('loadModules', () => {
  it('discovers modules and returns config + router', async () => {
    const loaded = await loadModules(fixturesDir)
    expect(loaded).toHaveLength(1)
    expect(loaded[0].config.name).toBe('example')
    expect(loaded[0].config.basePath).toBe('/api/example')
    expect(loaded[0].router).toBeDefined()
  })
})
```

- [ ] **Step 3: Run test to verify it fails**

```bash
cd backend && npx vitest run tests/module-loader.test.ts
```

Expected: FAIL — empty array.

- [ ] **Step 4: Implement loader**

Replace `backend/src/core/module-loader.ts`:

```ts
import fs from 'node:fs/promises'
import path from 'node:path'
import { Router } from 'express'

export interface BackendModuleConfig {
  name: string
  basePath: string
}

export interface LoadedModule {
  config: BackendModuleConfig
  router: Router
}

async function resolveFile(dir: string, basename: string): Promise<string | null> {
  for (const ext of ['.ts', '.js', '.mjs']) {
    const candidate = path.join(dir, `${basename}${ext}`)
    try {
      await fs.access(candidate)
      return candidate
    } catch {
      // try next
    }
  }
  return null
}

export async function loadModules(modulesDir: string): Promise<LoadedModule[]> {
  const entries = await fs.readdir(modulesDir, { withFileTypes: true })
  const loaded: LoadedModule[] = []
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const moduleDir = path.join(modulesDir, entry.name)
    const configPath = await resolveFile(moduleDir, 'module.config')
    const routesPath = await resolveFile(moduleDir, 'routes')
    if (!configPath || !routesPath) continue
    const configMod = await import(configPath)
    const routesMod = await import(routesPath)
    const config = configMod.config as BackendModuleConfig
    const router = routesMod.default as Router
    if (!config?.name || !config?.basePath || !router) {
      throw new Error(`Invalid module at ${moduleDir}: missing config.name/basePath or default router export`)
    }
    loaded.push({ config, router })
  }
  return loaded
}
```

- [ ] **Step 5: Run test to verify it passes**

```bash
cd backend && npx vitest run tests/module-loader.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add backend/src/core/module-loader.ts backend/tests/module-loader.test.ts backend/tests/fixtures/modules
git commit -m "feat(backend): module loader discovers and loads modules"
```

---

### Task 12: Wire loader into server + /api/_modules

**Files:**
- Modify: `backend/src/index.ts`
- Modify: `backend/tests/health.test.ts` (becomes app.test.ts; rename)

- [ ] **Step 1: Rename test file**

```bash
git mv backend/tests/health.test.ts backend/tests/app.test.ts
```

- [ ] **Step 2: Write failing tests**

Replace `backend/tests/app.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import request from 'supertest'
import { createApp } from '../src/index.js'

const fixturesDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'fixtures/modules')

describe('app', () => {
  it('GET /health returns ok', async () => {
    const app = await createApp({ modulesDir: fixturesDir })
    const res = await request(app).get('/health')
    expect(res.status).toBe(200)
  })

  it('GET /api/_modules lists registered modules', async () => {
    const app = await createApp({ modulesDir: fixturesDir })
    const res = await request(app).get('/api/_modules')
    expect(res.status).toBe(200)
    expect(res.body).toEqual([{ name: 'example', basePath: '/api/example' }])
  })

  it('mounts module routes at basePath', async () => {
    const app = await createApp({ modulesDir: fixturesDir })
    const res = await request(app).get('/api/example/')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ ok: true })
  })
})
```

- [ ] **Step 3: Run tests to verify they fail**

```bash
cd backend && npx vitest run tests/app.test.ts
```

Expected: FAIL — `createApp` signature mismatch.

- [ ] **Step 4: Update index.ts**

Replace `backend/src/index.ts`:

```ts
import express, { Express } from 'express'
import cors from 'cors'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadModules } from './core/module-loader.js'

export interface CreateAppOptions {
  modulesDir?: string
}

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const DEFAULT_MODULES_DIR = path.join(__dirname, 'modules')

export async function createApp(options: CreateAppOptions = {}): Promise<Express> {
  const app = express()
  app.use(cors())
  app.use(express.json())

  app.get('/health', (_req, res) => res.json({ status: 'ok' }))

  const modulesDir = options.modulesDir ?? DEFAULT_MODULES_DIR
  const loaded = await loadModules(modulesDir)

  app.get('/api/_modules', (_req, res) => {
    res.json(loaded.map((m) => m.config))
  })

  for (const m of loaded) {
    app.use(m.config.basePath, m.router)
  }

  return app
}

const PORT = Number(process.env.BACKEND_PORT ?? 3000)

if (import.meta.url === `file://${process.argv[1]}`) {
  createApp().then((app) => {
    app.listen(PORT, () => {
      console.log(`[backend] listening on :${PORT}`)
    })
  })
}
```

- [ ] **Step 5: Run tests**

```bash
cd backend && npx vitest run tests/app.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add backend/src/index.ts backend/tests/app.test.ts
git commit -m "feat(backend): wire module loader and /api/_modules"
```

---

## Phase 4 — Sample Data

### Task 13: Sample jobs.json

**Files:**
- Create: `data/jobs.json`

- [ ] **Step 1: Write data**

`data/jobs.json`:

```json
[
  { "id": "j-1001", "title": "Assemble frame", "status": "in_progress", "tab": "Schedule", "assignee": "Alice", "dueDate": "2026-05-20", "resourceGroup": "Welding", "priority": 1 },
  { "id": "j-1002", "title": "Cut steel sheets", "status": "complete", "tab": "Schedule", "assignee": "Bob", "dueDate": "2026-05-12", "resourceGroup": "Cutting", "priority": 2 },
  { "id": "j-1003", "title": "Paint chassis", "status": "queued", "tab": "Resources", "assignee": "Carol", "dueDate": "2026-05-25", "resourceGroup": "Finishing", "priority": 3 },
  { "id": "j-1004", "title": "QA inspection", "status": "in_progress", "tab": "Overview", "assignee": "Dave", "dueDate": "2026-05-15", "resourceGroup": "QA", "priority": 1 },
  { "id": "j-1005", "title": "Pack for shipment", "status": "queued", "tab": "Resources", "assignee": "Eve", "dueDate": "2026-05-28", "resourceGroup": "Logistics", "priority": 4 },
  { "id": "j-1006", "title": "Drill mounting holes", "status": "in_progress", "tab": "Schedule", "assignee": "Frank", "dueDate": "2026-05-18", "resourceGroup": "Machining", "priority": 2 },
  { "id": "j-1007", "title": "Wire control panel", "status": "queued", "tab": "Schedule", "assignee": "Grace", "dueDate": "2026-05-22", "resourceGroup": "Electrical", "priority": 2 },
  { "id": "j-1008", "title": "Final assembly", "status": "blocked", "tab": "Overview", "assignee": "Henry", "dueDate": "2026-05-30", "resourceGroup": "Assembly", "priority": 1 },
  { "id": "j-1009", "title": "Customer walkthrough", "status": "queued", "tab": "Overview", "assignee": "Iris", "dueDate": "2026-06-02", "resourceGroup": "Customer Service", "priority": 5 },
  { "id": "j-1010", "title": "Documentation update", "status": "complete", "tab": "Resources", "assignee": "Jack", "dueDate": "2026-05-10", "resourceGroup": "Documentation", "priority": 3 }
]
```

- [ ] **Step 2: Commit**

```bash
git add data/jobs.json
git commit -m "data: sample jobs"
```

---

### Task 14: Sample production-status.json

**Files:**
- Create: `data/production-status.json`

- [ ] **Step 1: Write data**

`data/production-status.json`:

```json
[
  {
    "id": "snapshot-current",
    "kpis": [
      { "label": "Active Jobs", "value": 12, "delta": "+2" },
      { "label": "Completed Today", "value": 7, "delta": "+1" },
      { "label": "Blocked", "value": 3, "delta": "0" },
      { "label": "On-Time Rate", "value": "94%", "delta": "+0.5%" }
    ],
    "throughput": {
      "labels": ["Mon", "Tue", "Wed", "Thu", "Fri"],
      "datasets": [
        { "label": "Completed", "data": [12, 19, 15, 22, 18] },
        { "label": "Started", "data": [14, 17, 18, 20, 19] }
      ]
    },
    "byResourceGroup": {
      "labels": ["Welding", "Cutting", "Finishing", "QA", "Assembly"],
      "datasets": [{ "label": "Jobs in queue", "data": [4, 2, 3, 1, 5] }]
    },
    "recentEvents": [
      { "ts": "2026-05-05T09:14:00Z", "level": "info", "message": "Job j-1002 completed" },
      { "ts": "2026-05-05T09:02:00Z", "level": "warn", "message": "Job j-1008 blocked: parts pending" },
      { "ts": "2026-05-05T08:48:00Z", "level": "info", "message": "Job j-1001 started" }
    ]
  }
]
```

- [ ] **Step 2: Commit**

```bash
git add data/production-status.json
git commit -m "data: sample production status"
```

---

### Task 15: Sample scene.json

**Files:**
- Create: `data/scene.json`

- [ ] **Step 1: Write data**

`data/scene.json`:

```json
[
  { "id": "s-1", "label": "Station A", "type": "machine", "position": [-3, 0, -2], "color": "#4f46e5" },
  { "id": "s-2", "label": "Station B", "type": "machine", "position": [0, 0, -2], "color": "#10b981" },
  { "id": "s-3", "label": "Station C", "type": "machine", "position": [3, 0, -2], "color": "#f59e0b" },
  { "id": "s-4", "label": "Buffer 1", "type": "buffer", "position": [-1.5, 0, 1], "color": "#94a3b8" },
  { "id": "s-5", "label": "Buffer 2", "type": "buffer", "position": [1.5, 0, 1], "color": "#94a3b8" },
  { "id": "s-6", "label": "Output", "type": "output", "position": [0, 0, 3], "color": "#ef4444" }
]
```

- [ ] **Step 2: Commit**

```bash
git add data/scene.json
git commit -m "data: sample 3D scene"
```

---

## Phase 5 — Backend Modules

### Task 16: template-jobs backend module

**Files:**
- Create: `backend/src/modules/template-jobs/module.config.ts`
- Create: `backend/src/modules/template-jobs/types.ts`
- Create: `backend/src/modules/template-jobs/service.ts`
- Create: `backend/src/modules/template-jobs/routes.ts`
- Create: `backend/tests/modules/template-jobs.test.ts`

- [ ] **Step 1: Write types and config**

`backend/src/modules/template-jobs/types.ts`:

```ts
export interface Job {
  id: string
  title: string
  status: 'queued' | 'in_progress' | 'complete' | 'blocked'
  tab: 'Overview' | 'Schedule' | 'Resources'
  assignee: string
  dueDate: string
  resourceGroup: string
  priority: number
}
```

`backend/src/modules/template-jobs/module.config.ts`:

```ts
import type { BackendModuleConfig } from '../../core/module-loader.js'
export const config: BackendModuleConfig = {
  name: 'template-jobs',
  basePath: '/api/jobs'
}
```

- [ ] **Step 2: Write service**

`backend/src/modules/template-jobs/service.ts`:

```ts
import { JsonFileDataSource } from '../../core/data/JsonFileDataSource.js'
import type { Job } from './types.js'

const source = new JsonFileDataSource<Job>('jobs.json')

export const jobsService = {
  list: () => source.list(),
  get: (id: string) => source.get(id)
}
```

- [ ] **Step 3: Write the failing test**

`backend/tests/modules/template-jobs.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import path from 'node:path'
import request from 'supertest'
import express from 'express'
import jobsRouter from '../../src/modules/template-jobs/routes.js'

// Override data dir to point at repo /data — service uses default which is repo /data
// Tests run from backend/ cwd, so DEFAULT_DATA_DIR resolves to ../data which is the real /data
describe('template-jobs routes', () => {
  const app = express()
  app.use('/api/jobs', jobsRouter)

  it('GET /api/jobs returns the list', async () => {
    const res = await request(app).get('/api/jobs')
    expect(res.status).toBe(200)
    expect(Array.isArray(res.body)).toBe(true)
    expect(res.body.length).toBeGreaterThan(0)
    expect(res.body[0]).toHaveProperty('id')
  })

  it('GET /api/jobs/:id returns one job', async () => {
    const res = await request(app).get('/api/jobs/j-1001')
    expect(res.status).toBe(200)
    expect(res.body.id).toBe('j-1001')
  })

  it('GET /api/jobs/:id returns 404 for unknown id', async () => {
    const res = await request(app).get('/api/jobs/missing')
    expect(res.status).toBe(404)
  })
})
```

- [ ] **Step 4: Run test to verify it fails**

```bash
cd backend && npx vitest run tests/modules/template-jobs.test.ts
```

Expected: FAIL — `routes.ts` not found.

- [ ] **Step 5: Write routes**

`backend/src/modules/template-jobs/routes.ts`:

```ts
import { Router } from 'express'
import { jobsService } from './service.js'

const router = Router()

router.get('/', async (_req, res, next) => {
  try {
    res.json(await jobsService.list())
  } catch (err) {
    next(err)
  }
})

router.get('/:id', async (req, res, next) => {
  try {
    const job = await jobsService.get(req.params.id)
    if (!job) return res.status(404).json({ error: 'not_found' })
    res.json(job)
  } catch (err) {
    next(err)
  }
})

export default router
```

- [ ] **Step 6: Run test to verify it passes**

```bash
cd backend && npx vitest run tests/modules/template-jobs.test.ts
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add backend/src/modules/template-jobs backend/tests/modules/template-jobs.test.ts
git commit -m "feat(backend): template-jobs module"
```

---

### Task 17: template-dashboard backend module

**Files:**
- Create: `backend/src/modules/template-dashboard/module.config.ts`
- Create: `backend/src/modules/template-dashboard/types.ts`
- Create: `backend/src/modules/template-dashboard/service.ts`
- Create: `backend/src/modules/template-dashboard/routes.ts`
- Create: `backend/tests/modules/template-dashboard.test.ts`

- [ ] **Step 1: Write types and config**

`backend/src/modules/template-dashboard/types.ts`:

```ts
export interface ChartSeries {
  label: string
  data: number[]
}

export interface ChartData {
  labels: string[]
  datasets: ChartSeries[]
}

export interface ProductionSnapshot {
  id: string
  kpis: { label: string; value: string | number; delta: string }[]
  throughput: ChartData
  byResourceGroup: ChartData
  recentEvents: { ts: string; level: 'info' | 'warn' | 'error'; message: string }[]
}
```

`backend/src/modules/template-dashboard/module.config.ts`:

```ts
import type { BackendModuleConfig } from '../../core/module-loader.js'
export const config: BackendModuleConfig = {
  name: 'template-dashboard',
  basePath: '/api/production-status'
}
```

- [ ] **Step 2: Write service**

`backend/src/modules/template-dashboard/service.ts`:

```ts
import { JsonFileDataSource } from '../../core/data/JsonFileDataSource.js'
import type { ProductionSnapshot } from './types.js'

const source = new JsonFileDataSource<ProductionSnapshot>('production-status.json')

export const productionStatusService = {
  current: async () => {
    const all = await source.list()
    return all[0] ?? null
  }
}
```

- [ ] **Step 3: Write the failing test**

`backend/tests/modules/template-dashboard.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import request from 'supertest'
import express from 'express'
import dashboardRouter from '../../src/modules/template-dashboard/routes.js'

describe('template-dashboard routes', () => {
  const app = express()
  app.use('/api/production-status', dashboardRouter)

  it('GET /api/production-status returns the current snapshot', async () => {
    const res = await request(app).get('/api/production-status')
    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('kpis')
    expect(res.body).toHaveProperty('throughput')
    expect(res.body).toHaveProperty('byResourceGroup')
  })
})
```

- [ ] **Step 4: Run test to verify it fails**

```bash
cd backend && npx vitest run tests/modules/template-dashboard.test.ts
```

Expected: FAIL.

- [ ] **Step 5: Write routes**

`backend/src/modules/template-dashboard/routes.ts`:

```ts
import { Router } from 'express'
import { productionStatusService } from './service.js'

const router = Router()

router.get('/', async (_req, res, next) => {
  try {
    const snapshot = await productionStatusService.current()
    if (!snapshot) return res.status(404).json({ error: 'no_snapshot' })
    res.json(snapshot)
  } catch (err) {
    next(err)
  }
})

export default router
```

- [ ] **Step 6: Run test to verify it passes**

```bash
cd backend && npx vitest run tests/modules/template-dashboard.test.ts
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add backend/src/modules/template-dashboard backend/tests/modules/template-dashboard.test.ts
git commit -m "feat(backend): template-dashboard module"
```

---

### Task 18: template-3d backend module

**Files:**
- Create: `backend/src/modules/template-3d/module.config.ts`
- Create: `backend/src/modules/template-3d/types.ts`
- Create: `backend/src/modules/template-3d/service.ts`
- Create: `backend/src/modules/template-3d/routes.ts`
- Create: `backend/tests/modules/template-3d.test.ts`

- [ ] **Step 1: Write types and config**

`backend/src/modules/template-3d/types.ts`:

```ts
export interface SceneObject {
  id: string
  label: string
  type: 'machine' | 'buffer' | 'output'
  position: [number, number, number]
  color: string
}
```

`backend/src/modules/template-3d/module.config.ts`:

```ts
import type { BackendModuleConfig } from '../../core/module-loader.js'
export const config: BackendModuleConfig = {
  name: 'template-3d',
  basePath: '/api/scene'
}
```

- [ ] **Step 2: Write service**

`backend/src/modules/template-3d/service.ts`:

```ts
import { JsonFileDataSource } from '../../core/data/JsonFileDataSource.js'
import type { SceneObject } from './types.js'

const source = new JsonFileDataSource<SceneObject>('scene.json')

export const sceneService = {
  list: () => source.list(),
  get: (id: string) => source.get(id)
}
```

- [ ] **Step 3: Write the failing test**

`backend/tests/modules/template-3d.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import request from 'supertest'
import express from 'express'
import sceneRouter from '../../src/modules/template-3d/routes.js'

describe('template-3d routes', () => {
  const app = express()
  app.use('/api/scene', sceneRouter)

  it('GET /api/scene returns the object list', async () => {
    const res = await request(app).get('/api/scene')
    expect(res.status).toBe(200)
    expect(Array.isArray(res.body)).toBe(true)
    expect(res.body.length).toBeGreaterThan(0)
    expect(res.body[0]).toHaveProperty('position')
  })

  it('GET /api/scene/:id returns one object', async () => {
    const res = await request(app).get('/api/scene/s-1')
    expect(res.status).toBe(200)
    expect(res.body.id).toBe('s-1')
  })
})
```

- [ ] **Step 4: Run test to verify it fails**

```bash
cd backend && npx vitest run tests/modules/template-3d.test.ts
```

Expected: FAIL.

- [ ] **Step 5: Write routes**

`backend/src/modules/template-3d/routes.ts`:

```ts
import { Router } from 'express'
import { sceneService } from './service.js'

const router = Router()

router.get('/', async (_req, res, next) => {
  try {
    res.json(await sceneService.list())
  } catch (err) {
    next(err)
  }
})

router.get('/:id', async (req, res, next) => {
  try {
    const obj = await sceneService.get(req.params.id)
    if (!obj) return res.status(404).json({ error: 'not_found' })
    res.json(obj)
  } catch (err) {
    next(err)
  }
})

export default router
```

- [ ] **Step 6: Run test to verify it passes**

```bash
cd backend && npx vitest run tests/modules/template-3d.test.ts
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add backend/src/modules/template-3d backend/tests/modules/template-3d.test.ts
git commit -m "feat(backend): template-3d module"
```

---

### Task 19: Run all backend tests + smoke-start the server

**Files:** none

- [ ] **Step 1: Run full backend test suite**

```bash
cd backend && npx vitest run
```

Expected: ALL PASS (health, JsonFileDataSource, module-loader, app integration, three module tests).

- [ ] **Step 2: Smoke test server**

```bash
cd backend && npx tsx src/index.ts &
sleep 2
curl -s http://localhost:3000/api/_modules | head
curl -s http://localhost:3000/api/jobs | head
kill %1
```

Expected: `/api/_modules` lists three modules; `/api/jobs` returns the array.

- [ ] **Step 3: Commit (no changes; just confirm phase complete)**

If anything was tweaked during smoke test, commit; otherwise skip.

---

## Phase 6 — Frontend Bootstrap

### Task 20: Frontend package.json

**Files:**
- Create: `frontend/package.json`

- [ ] **Step 1: Write `frontend/package.json`**

```json
{
  "name": "bridge-template-frontend",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vue-tsc --noEmit && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest",
    "typecheck": "vue-tsc --noEmit"
  },
  "dependencies": {
    "vue": "^3.5.13",
    "vue-router": "^4.6.4",
    "pinia": "^3.0.2",
    "chart.js": "^4.4.6",
    "vue-chartjs": "^5.3.2",
    "three": "^0.175.0"
  },
  "devDependencies": {
    "@types/three": "^0.173.0",
    "@vitejs/plugin-vue": "^5.2.1",
    "@vue/test-utils": "^2.4.6",
    "@vue/tsconfig": "^0.7.0",
    "jsdom": "^25.0.0",
    "sass-embedded": "^1.86.3",
    "typescript": "~5.7.2",
    "vite": "^6.1.1",
    "vitest": "^2.1.0",
    "vue-tsc": "^2.2.0"
  }
}
```

- [ ] **Step 2: Install**

```bash
cd frontend && npm install
```

Expected: dependencies install cleanly.

- [ ] **Step 3: Commit**

```bash
git add frontend/package.json frontend/package-lock.json
git commit -m "feat(frontend): bootstrap package.json"
```

---

### Task 21: Frontend tsconfig + vite config + index.html

**Files:**
- Create: `frontend/tsconfig.json`
- Create: `frontend/vite.config.ts`
- Create: `frontend/index.html`

- [ ] **Step 1: Write tsconfig**

`frontend/tsconfig.json`:

```json
{
  "extends": "@vue/tsconfig/tsconfig.dom.json",
  "include": ["src/**/*", "src/**/*.vue", "tests/**/*"],
  "compilerOptions": {
    "baseUrl": ".",
    "paths": { "@/*": ["src/*"] },
    "types": ["vite/client"]
  }
}
```

- [ ] **Step 2: Write vite config**

`frontend/vite.config.ts`:

```ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'node:path'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: { '@': path.resolve(__dirname, 'src') }
  },
  server: {
    port: 5173,
    proxy: {
      '/api': { target: process.env.VITE_API_URL ?? 'http://localhost:3000', changeOrigin: true }
    }
  },
  test: {
    environment: 'jsdom',
    globals: true
  }
})
```

- [ ] **Step 3: Write index.html**

`frontend/index.html`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Bridge Template</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

- [ ] **Step 4: Commit**

```bash
git add frontend/tsconfig.json frontend/vite.config.ts frontend/index.html
git commit -m "feat(frontend): tsconfig, vite config, index.html"
```

---

### Task 22: Minimal main.ts and App.vue

**Files:**
- Create: `frontend/src/main.ts`
- Create: `frontend/src/App.vue`
- Create: `frontend/tests/App.test.ts`

- [ ] **Step 1: Write App.vue stub**

`frontend/src/App.vue`:

```vue
<script setup lang="ts">
</script>

<template>
  <div class="app">
    <h1>Bridge Template</h1>
  </div>
</template>

<style lang="scss">
.app { font-family: system-ui, sans-serif; padding: 1rem; }
</style>
```

- [ ] **Step 2: Write main.ts**

`frontend/src/main.ts`:

```ts
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'

const app = createApp(App)
app.use(createPinia())
app.mount('#app')
```

- [ ] **Step 3: Write basic mount test**

`frontend/tests/App.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import App from '../src/App.vue'

describe('App', () => {
  it('renders the title', () => {
    const wrapper = mount(App)
    expect(wrapper.text()).toContain('Bridge Template')
  })
})
```

- [ ] **Step 4: Run test**

```bash
cd frontend && npx vitest run
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/main.ts frontend/src/App.vue frontend/tests/App.test.ts
git commit -m "feat(frontend): minimal App.vue and main.ts"
```

---

## Phase 7 — Frontend Module System

### Task 23: Module config types

**Files:**
- Create: `frontend/src/core/types.ts`

- [ ] **Step 1: Write types**

`frontend/src/core/types.ts`:

```ts
import type { Component } from 'vue'

export interface MenuEntry {
  group: string
  label: string
  icon?: string
}

export interface FrontendModuleConfig {
  name: string
  route: string
  view: Component
  menu: MenuEntry
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/core/types.ts
git commit -m "feat(frontend): module config types"
```

---

### Task 24: Module loader (vite glob)

**Files:**
- Create: `frontend/src/core/module-loader.ts`
- Create: `frontend/tests/module-loader.test.ts`

- [ ] **Step 1: Write the failing test**

`frontend/tests/module-loader.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { collectModules } from '../src/core/module-loader.js'
import type { FrontendModuleConfig } from '../src/core/types.js'

const fakeConfigA: FrontendModuleConfig = {
  name: 'a',
  route: '/a',
  view: { template: '<div>A</div>' },
  menu: { group: 'Group1', label: 'A' }
}
const fakeConfigB: FrontendModuleConfig = {
  name: 'b',
  route: '/b',
  view: { template: '<div>B</div>' },
  menu: { group: 'Group1', label: 'B' }
}
const fakeConfigC: FrontendModuleConfig = {
  name: 'c',
  route: '/c',
  view: { template: '<div>C</div>' },
  menu: { group: 'Group2', label: 'C' }
}

describe('collectModules', () => {
  it('returns the configs sorted by name', () => {
    const modules = collectModules({
      './modules/b/module.config.ts': { config: fakeConfigB },
      './modules/a/module.config.ts': { config: fakeConfigA },
      './modules/c/module.config.ts': { config: fakeConfigC }
    })
    expect(modules.map((m) => m.name)).toEqual(['a', 'b', 'c'])
  })

  it('throws when a config is missing required fields', () => {
    expect(() =>
      collectModules({ './modules/x/module.config.ts': { config: { name: 'x' } as any } })
    ).toThrow(/missing/)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd frontend && npx vitest run tests/module-loader.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Write loader**

`frontend/src/core/module-loader.ts`:

```ts
import type { FrontendModuleConfig } from './types.js'

export function collectModules(
  modules: Record<string, { config?: FrontendModuleConfig }>
): FrontendModuleConfig[] {
  const out: FrontendModuleConfig[] = []
  for (const [filePath, mod] of Object.entries(modules)) {
    const config = mod.config
    if (!config) {
      throw new Error(`Module at ${filePath} did not export 'config'`)
    }
    if (!config.name || !config.route || !config.view || !config.menu) {
      throw new Error(`Module at ${filePath} is missing required fields (name/route/view/menu)`)
    }
    out.push(config)
  }
  return out.sort((a, b) => a.name.localeCompare(b.name))
}

export function loadModulesFromGlob(): FrontendModuleConfig[] {
  const modules = import.meta.glob('../modules/*/module.config.ts', { eager: true }) as Record<
    string,
    { config?: FrontendModuleConfig }
  >
  return collectModules(modules)
}

export function groupMenu(modules: FrontendModuleConfig[]): Record<string, FrontendModuleConfig[]> {
  const groups: Record<string, FrontendModuleConfig[]> = {}
  for (const m of modules) {
    if (!groups[m.menu.group]) groups[m.menu.group] = []
    groups[m.menu.group].push(m)
  }
  return groups
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
cd frontend && npx vitest run tests/module-loader.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/core/module-loader.ts frontend/tests/module-loader.test.ts
git commit -m "feat(frontend): module loader and menu grouping"
```

---

### Task 25: Router setup with auto-registration

**Files:**
- Create: `frontend/src/core/router.ts`

- [ ] **Step 1: Write router**

`frontend/src/core/router.ts`:

```ts
import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import type { FrontendModuleConfig } from './types.js'

export function buildRouter(modules: FrontendModuleConfig[]) {
  const moduleRoutes: RouteRecordRaw[] = modules.map((m) => ({
    path: m.route,
    name: m.name,
    component: m.view
  }))

  return createRouter({
    history: createWebHistory(),
    routes: [
      { path: '/', redirect: modules[0]?.route ?? '/templates/jobs' },
      ...moduleRoutes
    ]
  })
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/core/router.ts
git commit -m "feat(frontend): router with module auto-registration"
```

---

### Task 26: App shell components

**Files:**
- Create: `frontend/src/core/shell/Layout.vue`
- Create: `frontend/src/core/shell/Header.vue`
- Create: `frontend/src/core/shell/Sidebar.vue`

- [ ] **Step 1: Write Header.vue**

`frontend/src/core/shell/Header.vue`:

```vue
<script setup lang="ts">
</script>

<template>
  <header class="app-header">
    <div class="brand">
      <img src="/branding/logo.svg" alt="Bridge2AI" class="logo" />
      <span class="title">Bridge Template</span>
    </div>
  </header>
</template>

<style lang="scss" scoped>
.app-header {
  display: flex; align-items: center;
  height: 56px; padding: 0 1rem;
  background: #0f172a; color: #f8fafc;
  border-bottom: 1px solid #1e293b;
}
.brand { display: flex; align-items: center; gap: .75rem; }
.logo { height: 28px; }
.title { font-weight: 600; letter-spacing: .02em; }
</style>
```

- [ ] **Step 2: Write Sidebar.vue**

`frontend/src/core/shell/Sidebar.vue`:

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { groupMenu } from '../module-loader.js'
import type { FrontendModuleConfig } from '../types.js'

const props = defineProps<{ modules: FrontendModuleConfig[] }>()
const groups = computed(() => groupMenu(props.modules))
</script>

<template>
  <aside class="app-sidebar">
    <nav>
      <div v-for="(items, group) in groups" :key="group" class="group">
        <div class="group-label">{{ group }}</div>
        <RouterLink v-for="item in items" :key="item.name" :to="item.route" class="entry">
          {{ item.menu.label }}
        </RouterLink>
      </div>
    </nav>
  </aside>
</template>

<style lang="scss" scoped>
.app-sidebar {
  width: 240px; padding: 1rem 0;
  background: #1e293b; color: #cbd5e1;
  border-right: 1px solid #0f172a;
  overflow-y: auto;
}
.group { margin-bottom: 1.25rem; }
.group-label {
  text-transform: uppercase; font-size: 11px; letter-spacing: .08em;
  color: #64748b; padding: 0 1rem; margin-bottom: .5rem;
}
.entry {
  display: block; padding: .5rem 1rem; color: #cbd5e1; text-decoration: none;
  &:hover { background: #334155; color: #f8fafc; }
  &.router-link-active { background: #4f46e5; color: #fff; }
}
</style>
```

- [ ] **Step 3: Write Layout.vue**

`frontend/src/core/shell/Layout.vue`:

```vue
<script setup lang="ts">
import { RouterView } from 'vue-router'
import Header from './Header.vue'
import Sidebar from './Sidebar.vue'
import type { FrontendModuleConfig } from '../types.js'

defineProps<{ modules: FrontendModuleConfig[] }>()
</script>

<template>
  <div class="layout">
    <Header />
    <div class="body">
      <Sidebar :modules="modules" />
      <main class="content"><RouterView /></main>
    </div>
    <footer class="app-footer">Powered by Bridge2AI</footer>
  </div>
</template>

<style lang="scss" scoped>
.layout { display: flex; flex-direction: column; height: 100vh; }
.body { display: flex; flex: 1; min-height: 0; }
.content { flex: 1; overflow: auto; padding: 1.5rem; background: #f8fafc; }
.app-footer {
  height: 32px; line-height: 32px; padding: 0 1rem;
  background: #0f172a; color: #94a3b8; font-size: 12px; text-align: right;
}
</style>
```

- [ ] **Step 4: Commit**

```bash
git add frontend/src/core/shell
git commit -m "feat(frontend): app shell (Header, Sidebar, Layout)"
```

---

### Task 27: Wire shell into App.vue

**Files:**
- Modify: `frontend/src/App.vue`
- Modify: `frontend/src/main.ts`
- Modify: `frontend/tests/App.test.ts`

- [ ] **Step 1: Update App.vue**

Replace `frontend/src/App.vue`:

```vue
<script setup lang="ts">
import Layout from './core/shell/Layout.vue'
import type { FrontendModuleConfig } from './core/types.js'

defineProps<{ modules: FrontendModuleConfig[] }>()
</script>

<template>
  <Layout :modules="modules" />
</template>
```

- [ ] **Step 2: Update main.ts**

Replace `frontend/src/main.ts`:

```ts
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { loadModulesFromGlob } from './core/module-loader.js'
import { buildRouter } from './core/router.js'

const modules = loadModulesFromGlob()
const router = buildRouter(modules)

const app = createApp(App, { modules })
app.use(createPinia())
app.use(router)
app.mount('#app')
```

- [ ] **Step 3: Update App.test.ts to pass props**

Replace `frontend/tests/App.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import App from '../src/App.vue'

describe('App', () => {
  it('renders Bridge Template title', () => {
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { template: '<div>home</div>' } }] })
    const wrapper = mount(App, {
      props: { modules: [] },
      global: { plugins: [router] }
    })
    expect(wrapper.text()).toContain('Bridge Template')
  })
})
```

- [ ] **Step 4: Run test**

```bash
cd frontend && npx vitest run
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/App.vue frontend/src/main.ts frontend/tests/App.test.ts
git commit -m "feat(frontend): wire shell + router into App"
```

---

## Phase 8 — Frontend Modules

### Task 28: template-jobs frontend module

**Files:**
- Create: `frontend/src/modules/template-jobs/module.config.ts`
- Create: `frontend/src/modules/template-jobs/views/JobsView.vue`
- Create: `frontend/src/modules/template-jobs/store.ts`

- [ ] **Step 1: Write store**

`frontend/src/modules/template-jobs/store.ts`:

```ts
import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface Job {
  id: string
  title: string
  status: string
  tab: 'Overview' | 'Schedule' | 'Resources'
  assignee: string
  dueDate: string
  resourceGroup: string
  priority: number
}

export const useJobsStore = defineStore('jobs', () => {
  const jobs = ref<Job[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function fetchJobs() {
    loading.value = true
    error.value = null
    try {
      const res = await fetch('/api/jobs')
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      jobs.value = await res.json()
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e)
    } finally {
      loading.value = false
    }
  }

  return { jobs, loading, error, fetchJobs }
})
```

- [ ] **Step 2: Write JobsView.vue**

`frontend/src/modules/template-jobs/views/JobsView.vue`:

```vue
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useJobsStore } from '../store.js'

const store = useJobsStore()
const tabs = ['Overview', 'Schedule', 'Resources'] as const
type Tab = typeof tabs[number]
const activeTab = ref<Tab>('Overview')

const filtered = computed(() => store.jobs.filter((j) => j.tab === activeTab.value))

function exportCsv() {
  const rows = [['id', 'title', 'status', 'assignee', 'dueDate'], ...filtered.value.map((j) => [j.id, j.title, j.status, j.assignee, j.dueDate])]
  const csv = rows.map((r) => r.join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `jobs-${activeTab.value}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

onMounted(() => store.fetchJobs())
</script>

<template>
  <div class="jobs">
    <div class="topbar">
      <h2>Jobs</h2>
      <div class="actions">
        <button @click="store.fetchJobs">Refresh</button>
        <button @click="exportCsv">Export CSV</button>
      </div>
    </div>
    <div class="tabs">
      <button v-for="t in tabs" :key="t" :class="{ active: activeTab === t }" @click="activeTab = t">{{ t }}</button>
    </div>
    <div v-if="store.loading">Loading…</div>
    <div v-else-if="store.error" class="error">Error: {{ store.error }}</div>
    <table v-else class="job-table">
      <thead>
        <tr><th>ID</th><th>Title</th><th>Status</th><th>Assignee</th><th>Due</th><th>Resource Group</th></tr>
      </thead>
      <tbody>
        <tr v-for="j in filtered" :key="j.id">
          <td>{{ j.id }}</td>
          <td>{{ j.title }}</td>
          <td>{{ j.status }}</td>
          <td>{{ j.assignee }}</td>
          <td>{{ j.dueDate }}</td>
          <td>{{ j.resourceGroup }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style lang="scss" scoped>
.topbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
.actions button { margin-left: .5rem; padding: .4rem .8rem; }
.tabs { display: flex; gap: .25rem; margin-bottom: 1rem; }
.tabs button { padding: .4rem 1rem; border: 1px solid #cbd5e1; background: #fff; cursor: pointer; }
.tabs button.active { background: #4f46e5; color: #fff; border-color: #4f46e5; }
.job-table { width: 100%; border-collapse: collapse; }
.job-table th, .job-table td { padding: .5rem; border-bottom: 1px solid #e2e8f0; text-align: left; }
.error { color: #dc2626; }
</style>
```

- [ ] **Step 3: Write module config**

`frontend/src/modules/template-jobs/module.config.ts`:

```ts
import type { FrontendModuleConfig } from '../../core/types.js'
import JobsView from './views/JobsView.vue'

export const config: FrontendModuleConfig = {
  name: 'template-jobs',
  route: '/templates/jobs',
  view: JobsView,
  menu: { group: 'Templates', label: 'Jobs (multi-tab report)' }
}
```

- [ ] **Step 4: Run frontend tests + typecheck**

```bash
cd frontend && npx vitest run && npx vue-tsc --noEmit
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/modules/template-jobs
git commit -m "feat(frontend): template-jobs module"
```

---

### Task 29: template-dashboard frontend module

**Files:**
- Create: `frontend/src/modules/template-dashboard/module.config.ts`
- Create: `frontend/src/modules/template-dashboard/views/DashboardView.vue`
- Create: `frontend/src/modules/template-dashboard/store.ts`

- [ ] **Step 1: Write store**

`frontend/src/modules/template-dashboard/store.ts`:

```ts
import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface ProductionSnapshot {
  id: string
  kpis: { label: string; value: string | number; delta: string }[]
  throughput: { labels: string[]; datasets: { label: string; data: number[] }[] }
  byResourceGroup: { labels: string[]; datasets: { label: string; data: number[] }[] }
  recentEvents: { ts: string; level: string; message: string }[]
}

export const useDashboardStore = defineStore('dashboard', () => {
  const snapshot = ref<ProductionSnapshot | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function fetchSnapshot() {
    loading.value = true
    error.value = null
    try {
      const res = await fetch('/api/production-status')
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      snapshot.value = await res.json()
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e)
    } finally {
      loading.value = false
    }
  }

  return { snapshot, loading, error, fetchSnapshot }
})
```

- [ ] **Step 2: Write DashboardView.vue**

`frontend/src/modules/template-dashboard/views/DashboardView.vue`:

```vue
<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { Line, Bar } from 'vue-chartjs'
import {
  Chart as ChartJS, Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale, LineElement, PointElement
} from 'chart.js'
import { useDashboardStore } from '../store.js'

ChartJS.register(Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale, LineElement, PointElement)

const store = useDashboardStore()

const throughputData = computed(() => store.snapshot ? {
  labels: store.snapshot.throughput.labels,
  datasets: store.snapshot.throughput.datasets.map((d) => ({ ...d, borderColor: '#4f46e5', backgroundColor: 'rgba(79,70,229,.2)' }))
} : { labels: [], datasets: [] })

const byGroupData = computed(() => store.snapshot ? {
  labels: store.snapshot.byResourceGroup.labels,
  datasets: store.snapshot.byResourceGroup.datasets.map((d) => ({ ...d, backgroundColor: '#10b981' }))
} : { labels: [], datasets: [] })

onMounted(() => store.fetchSnapshot())
</script>

<template>
  <div class="dashboard">
    <div class="topbar">
      <h2>Production Status</h2>
      <button @click="store.fetchSnapshot">Refresh</button>
    </div>
    <div v-if="store.loading">Loading…</div>
    <div v-else-if="store.error" class="error">Error: {{ store.error }}</div>
    <template v-else-if="store.snapshot">
      <div class="kpis">
        <div v-for="k in store.snapshot.kpis" :key="k.label" class="kpi">
          <div class="kpi-label">{{ k.label }}</div>
          <div class="kpi-value">{{ k.value }}</div>
          <div class="kpi-delta">{{ k.delta }}</div>
        </div>
      </div>
      <div class="charts">
        <div class="chart"><h3>Throughput (week)</h3><Line :data="throughputData" /></div>
        <div class="chart"><h3>Queue by Resource Group</h3><Bar :data="byGroupData" /></div>
      </div>
      <div class="events">
        <h3>Recent Events</h3>
        <ul>
          <li v-for="(e, i) in store.snapshot.recentEvents" :key="i" :class="`level-${e.level}`">
            <span class="ts">{{ e.ts }}</span> — {{ e.message }}
          </li>
        </ul>
      </div>
    </template>
  </div>
</template>

<style lang="scss" scoped>
.topbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
.kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1rem; margin-bottom: 1.5rem; }
.kpi { background: #fff; padding: 1rem; border-radius: 6px; border: 1px solid #e2e8f0; }
.kpi-label { font-size: 12px; text-transform: uppercase; color: #64748b; }
.kpi-value { font-size: 28px; font-weight: 600; margin: .25rem 0; }
.kpi-delta { font-size: 13px; color: #10b981; }
.charts { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1.5rem; }
.chart { background: #fff; padding: 1rem; border-radius: 6px; border: 1px solid #e2e8f0; }
.events { background: #fff; padding: 1rem; border-radius: 6px; border: 1px solid #e2e8f0; }
.events ul { list-style: none; padding: 0; margin: 0; }
.events li { padding: .25rem 0; border-bottom: 1px solid #f1f5f9; font-size: 14px; }
.level-warn { color: #b45309; }
.level-error { color: #dc2626; }
.ts { color: #64748b; font-size: 12px; }
.error { color: #dc2626; }
</style>
```

- [ ] **Step 3: Write module config**

`frontend/src/modules/template-dashboard/module.config.ts`:

```ts
import type { FrontendModuleConfig } from '../../core/types.js'
import DashboardView from './views/DashboardView.vue'

export const config: FrontendModuleConfig = {
  name: 'template-dashboard',
  route: '/templates/dashboard',
  view: DashboardView,
  menu: { group: 'Templates', label: 'Dashboard (production status)' }
}
```

- [ ] **Step 4: Run frontend tests + typecheck**

```bash
cd frontend && npx vitest run && npx vue-tsc --noEmit
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/modules/template-dashboard
git commit -m "feat(frontend): template-dashboard module"
```

---

### Task 30: template-3d frontend module

**Files:**
- Create: `frontend/src/modules/template-3d/module.config.ts`
- Create: `frontend/src/modules/template-3d/views/SceneView.vue`
- Create: `frontend/src/modules/template-3d/components/DetailPanel.vue`
- Create: `frontend/src/modules/template-3d/store.ts`

- [ ] **Step 1: Write store**

`frontend/src/modules/template-3d/store.ts`:

```ts
import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface SceneObject {
  id: string
  label: string
  type: string
  position: [number, number, number]
  color: string
}

export const useSceneStore = defineStore('scene', () => {
  const objects = ref<SceneObject[]>([])
  const selected = ref<SceneObject | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function fetchScene() {
    loading.value = true
    error.value = null
    try {
      const res = await fetch('/api/scene')
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      objects.value = await res.json()
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e)
    } finally {
      loading.value = false
    }
  }

  function select(obj: SceneObject | null) { selected.value = obj }

  return { objects, selected, loading, error, fetchScene, select }
})
```

- [ ] **Step 2: Write DetailPanel.vue**

`frontend/src/modules/template-3d/components/DetailPanel.vue`:

```vue
<script setup lang="ts">
import { ref } from 'vue'
import type { SceneObject } from '../store.js'

defineProps<{ object: SceneObject }>()
const emit = defineEmits<{ close: [] }>()

const tabs = ['Details', 'History', 'Actions'] as const
type Tab = typeof tabs[number]
const activeTab = ref<Tab>('Details')
</script>

<template>
  <div class="panel">
    <div class="panel-header">
      <strong>{{ object.label }}</strong>
      <button class="close" @click="emit('close')">×</button>
    </div>
    <div class="tabs">
      <button v-for="t in tabs" :key="t" :class="{ active: activeTab === t }" @click="activeTab = t">{{ t }}</button>
    </div>
    <div class="tab-content">
      <div v-if="activeTab === 'Details'">
        <p><strong>ID:</strong> {{ object.id }}</p>
        <p><strong>Type:</strong> {{ object.type }}</p>
        <p><strong>Position:</strong> {{ object.position.join(', ') }}</p>
      </div>
      <div v-else-if="activeTab === 'History'">
        <p>(Example) No history recorded for this object.</p>
      </div>
      <div v-else-if="activeTab === 'Actions'">
        <button>Inspect</button>
        <button>Pause</button>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.panel {
  position: absolute; left: 0; right: 0; bottom: 0;
  background: #fff; border-top: 1px solid #cbd5e1;
  max-height: 40%; overflow: auto;
  box-shadow: 0 -4px 12px rgba(0,0,0,.08);
}
.panel-header { display: flex; justify-content: space-between; padding: .75rem 1rem; border-bottom: 1px solid #e2e8f0; }
.close { background: transparent; border: 0; font-size: 1.25rem; cursor: pointer; }
.tabs { display: flex; gap: .25rem; padding: .5rem 1rem 0; border-bottom: 1px solid #e2e8f0; }
.tabs button { padding: .4rem 1rem; border: 1px solid transparent; background: transparent; cursor: pointer; }
.tabs button.active { border-color: #cbd5e1; border-bottom-color: #fff; }
.tab-content { padding: 1rem; }
.tab-content button { margin-right: .5rem; padding: .4rem .8rem; }
</style>
```

- [ ] **Step 3: Write SceneView.vue**

`frontend/src/modules/template-3d/views/SceneView.vue`:

```vue
<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch } from 'vue'
import * as THREE from 'three'
import { useSceneStore } from '../store.js'
import DetailPanel from '../components/DetailPanel.vue'

const store = useSceneStore()
const canvasContainer = ref<HTMLDivElement>()
let renderer: THREE.WebGLRenderer | undefined
let scene: THREE.Scene | undefined
let camera: THREE.PerspectiveCamera | undefined
let raf = 0
const meshById = new Map<string, THREE.Mesh>()

function initThree() {
  const container = canvasContainer.value
  if (!container) return
  const width = container.clientWidth
  const height = container.clientHeight

  scene = new THREE.Scene()
  scene.background = new THREE.Color('#e2e8f0')

  camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100)
  camera.position.set(0, 5, 8)
  camera.lookAt(0, 0, 0)

  renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setSize(width, height)
  container.appendChild(renderer.domElement)

  scene.add(new THREE.AmbientLight(0xffffff, 0.6))
  const dir = new THREE.DirectionalLight(0xffffff, 0.8)
  dir.position.set(5, 10, 7)
  scene.add(dir)

  const grid = new THREE.GridHelper(20, 20, 0x94a3b8, 0xcbd5e1)
  scene.add(grid)

  renderer.domElement.addEventListener('click', onClick)

  animate()
}

function animate() {
  raf = requestAnimationFrame(animate)
  if (renderer && scene && camera) renderer.render(scene, camera)
}

function syncObjects() {
  if (!scene) return
  meshById.forEach((m) => scene!.remove(m))
  meshById.clear()
  for (const obj of store.objects) {
    const geo = new THREE.BoxGeometry(1, 1, 1)
    const mat = new THREE.MeshStandardMaterial({ color: obj.color })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.set(obj.position[0], obj.position[1] + 0.5, obj.position[2])
    mesh.userData.id = obj.id
    scene.add(mesh)
    meshById.set(obj.id, mesh)
  }
}

function onClick(ev: MouseEvent) {
  if (!renderer || !camera || !scene) return
  const rect = renderer.domElement.getBoundingClientRect()
  const ndc = new THREE.Vector2(
    ((ev.clientX - rect.left) / rect.width) * 2 - 1,
    -((ev.clientY - rect.top) / rect.height) * 2 + 1
  )
  const ray = new THREE.Raycaster()
  ray.setFromCamera(ndc, camera)
  const hits = ray.intersectObjects([...meshById.values()])
  if (hits.length > 0) {
    const id = hits[0].object.userData.id
    const found = store.objects.find((o) => o.id === id) ?? null
    store.select(found)
  } else {
    store.select(null)
  }
}

onMounted(async () => {
  await store.fetchScene()
  initThree()
  syncObjects()
})

watch(() => store.objects, syncObjects)

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  if (renderer) {
    renderer.domElement.removeEventListener('click', onClick)
    renderer.dispose()
    renderer.domElement.remove()
  }
  meshById.clear()
})
</script>

<template>
  <div class="scene-wrap">
    <div ref="canvasContainer" class="canvas"></div>
    <DetailPanel v-if="store.selected" :object="store.selected" @close="store.select(null)" />
  </div>
</template>

<style lang="scss" scoped>
.scene-wrap { position: relative; width: 100%; height: calc(100vh - 56px - 32px - 3rem); }
.canvas { width: 100%; height: 100%; }
</style>
```

- [ ] **Step 4: Write module config**

`frontend/src/modules/template-3d/module.config.ts`:

```ts
import type { FrontendModuleConfig } from '../../core/types.js'
import SceneView from './views/SceneView.vue'

export const config: FrontendModuleConfig = {
  name: 'template-3d',
  route: '/templates/3d',
  view: SceneView,
  menu: { group: 'Templates', label: '3D View (with detail panel)' }
}
```

- [ ] **Step 5: Run frontend typecheck + tests**

```bash
cd frontend && npx vitest run && npx vue-tsc --noEmit
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/modules/template-3d
git commit -m "feat(frontend): template-3d module"
```

---

## Phase 9 — Branding

### Task 31: Branding assets

**Files:**
- Create: `frontend/public/branding/logo.svg`
- Create: `frontend/public/favicon.svg`

- [ ] **Step 1: Write logo.svg**

`frontend/public/branding/logo.svg`:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 32" fill="none">
  <rect x="2" y="6" width="20" height="20" rx="4" fill="#4f46e5"/>
  <rect x="14" y="6" width="20" height="20" rx="4" fill="#10b981" fill-opacity="0.85"/>
  <text x="44" y="22" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="#f8fafc">Bridge2AI</text>
</svg>
```

- [ ] **Step 2: Write favicon.svg**

`frontend/public/favicon.svg`:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect x="2" y="6" width="20" height="20" rx="4" fill="#4f46e5"/>
  <rect x="10" y="6" width="20" height="20" rx="4" fill="#10b981" fill-opacity="0.85"/>
</svg>
```

- [ ] **Step 3: Commit**

```bash
git add frontend/public/branding/logo.svg frontend/public/favicon.svg
git commit -m "feat(frontend): Bridge2AI branding assets"
```

---

## Phase 10 — Tooling & Polish

### Task 32: Final Makefile

**Files:**
- Modify: `Makefile`

- [ ] **Step 1: Write final Makefile**

```makefile
.PHONY: install start build test typecheck clean

install:
	cd backend && npm install
	cd frontend && npm install

start:
	@trap 'kill 0' INT TERM EXIT; \
	(cd backend && npm run dev) & \
	(cd frontend && npm run dev) & \
	wait

build:
	cd backend && npm run typecheck
	cd frontend && npm run build

test:
	cd backend && npm test
	cd frontend && npm test

typecheck:
	cd backend && npm run typecheck
	cd frontend && npm run typecheck

clean:
	rm -rf backend/node_modules frontend/node_modules backend/dist frontend/dist
```

- [ ] **Step 2: Smoke test**

```bash
make typecheck
make test
```

Expected: PASS on both ends.

- [ ] **Step 3: Commit**

```bash
git add Makefile
git commit -m "chore: finalize Makefile (install, start, build, test, typecheck, clean)"
```

---

### Task 33: ESLint + Prettier configs

**Files:**
- Create: `.editorconfig`
- Create: `.prettierrc.json`
- Create: `.prettierignore`

Keep linting minimal — Prettier only, no ESLint to start (can add later).

- [ ] **Step 1: Write .editorconfig**

```
root = true

[*]
charset = utf-8
end_of_line = lf
indent_style = space
indent_size = 2
insert_final_newline = true
trim_trailing_whitespace = true
```

- [ ] **Step 2: Write .prettierrc.json**

```json
{
  "semi": false,
  "singleQuote": true,
  "trailingComma": "none",
  "printWidth": 100,
  "vueIndentScriptAndStyle": false
}
```

- [ ] **Step 3: Write .prettierignore**

```
node_modules
dist
*.svg
data
```

- [ ] **Step 4: Commit**

```bash
git add .editorconfig .prettierrc.json .prettierignore
git commit -m "chore: editorconfig + prettier"
```

---

### Task 34: Final README (under 120 words)

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Write final README**

```markdown
# Bridge Template

A public Vue 3 + Express skeleton from Bridge2AI for building micro-tools (reports, dashboards, 3D views) without inheriting auth, DBs, or admin code. MIT-licensed — fork it.

## Run it

```bash
make install
make start
```

Backend: `:3000` · Frontend: `:5173` (proxies `/api` → backend).

## Add a module

Drop a folder under `backend/src/modules/<name>/` and `frontend/src/modules/<name>/`. Both ends auto-discover them. The "Templates" menu shows three working examples — copy the closest one.

## Data lives in `data/` as JSON

Swap to a real DB by implementing `DataSource<T>`.

## Ask Claude

Open this repo in Claude Code. It has rich `CLAUDE.md` + skills. Try: *"How do I add a report?"*
```

- [ ] **Step 2: Verify word count is under 120**

```bash
wc -w README.md
```

Expected: under 120 (excluding code blocks).

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "docs: final README"
```

---

## Phase 11 — Agent Guidance

### Task 35: CLAUDE.md

**Files:**
- Create: `CLAUDE.md`

- [ ] **Step 1: Write CLAUDE.md**

`CLAUDE.md`:

```markdown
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
- Sample data is small (10–50 records) and lives in `/data/<topic>.json`.
- No shared types package — each end declares its own. Add a `shared/` folder if you find yourself duplicating heavily.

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
```

- [ ] **Step 2: Commit**

```bash
git add CLAUDE.md
git commit -m "docs: rich CLAUDE.md agent guide"
```

---

### Task 36: Skill — adding-a-module

**Files:**
- Create: `.claude/skills/adding-a-module/SKILL.md`

- [ ] **Step 1: Write SKILL.md**

`.claude/skills/adding-a-module/SKILL.md`:

```markdown
---
name: adding-a-module
description: Use when the user asks to add a new module, page, or feature slice to Bridge-Template. Scaffolds matched backend + frontend folders following the auto-discovery convention.
---

# Adding a Module

A module is a self-registering folder with a backend slice and a frontend slice. Both ends auto-discover them at startup/build.

## Ask the user

1. **Module name** (kebab-case, e.g., `inventory`, `quality-report`).
2. **Closest existing template** — `template-jobs`, `template-dashboard`, or `template-3d`?
3. **Data source** — JSON file in `/data` (default), or a custom `DataSource<T>` implementation?
4. **Menu group** — defaults to "Modules" (or "Reports" if it's a report).

## Generate

### Backend — `backend/src/modules/<name>/`

Files to create:

- `module.config.ts`:
  ```ts
  import type { BackendModuleConfig } from '../../core/module-loader.js'
  export const config: BackendModuleConfig = {
    name: '<name>',
    basePath: '/api/<name>'
  }
  ```
- `types.ts` — define the record interface (must include `id: string`).
- `service.ts`:
  ```ts
  import { JsonFileDataSource } from '../../core/data/JsonFileDataSource.js'
  import type { Record } from './types.js'
  const source = new JsonFileDataSource<Record>('<name>.json')
  export const <name>Service = { list: () => source.list(), get: (id: string) => source.get(id) }
  ```
- `routes.ts` — Express Router with `GET /` and `GET /:id` (copy from `template-jobs`).

### Sample data — `data/<name>.json`

A small JSON array (5–10 records) so the module works on first run. Each record needs an `id`.

### Frontend — `frontend/src/modules/<name>/`

Files to create:

- `module.config.ts`:
  ```ts
  import type { FrontendModuleConfig } from '../../core/types.js'
  import View from './views/View.vue'
  export const config: FrontendModuleConfig = {
    name: '<name>',
    route: '/<name>',
    view: View,
    menu: { group: 'Modules', label: '<Name>' }
  }
  ```
- `store.ts` — Pinia store calling `/api/<name>` (copy from chosen template's store).
- `views/View.vue` — page (copy structure from chosen template's view).

## Verify

1. `make start`
2. `curl http://localhost:3000/api/_modules` — new module shows up
3. `curl http://localhost:3000/api/<name>` — sample data returns
4. Browser sidebar shows the new menu entry under the chosen group

## Done. Tell the user

Where the new files are, what URL the module is at, and remind them to restart the backend if they add more modules.
```

- [ ] **Step 2: Commit**

```bash
git add .claude/skills/adding-a-module
git commit -m "feat(skills): adding-a-module"
```

---

### Task 37: Skill — wiring-a-data-source

**Files:**
- Create: `.claude/skills/wiring-a-data-source/SKILL.md`

- [ ] **Step 1: Write SKILL.md**

`.claude/skills/wiring-a-data-source/SKILL.md`:

```markdown
---
name: wiring-a-data-source
description: Use when the user wants to read data from somewhere other than the default JSON files — CSV, REST API, database, etc. Implements the DataSource<T> interface.
---

# Wiring a Data Source

Bridge-Template's data layer is interface-driven. Modules call a `DataSource<T>`, which by default is a `JsonFileDataSource<T>` reading from `/data/<file>.json`. To swap, implement the interface and change one line in the module's `service.ts`.

## The interface

```ts
// backend/src/core/data/DataSource.ts
export interface DataSource<T> {
  list(): Promise<T[]>
  get(id: string): Promise<T | null>
}

export interface Identifiable { id: string }
```

## Ask the user

1. **What kind of source?** CSV file, REST API, Postgres, MongoDB, custom?
2. **For modules using JSON today** — replace globally, or just for one module?
3. **Connection details** — file path, URL, connection string (read from env, never hardcoded).

## Patterns

### CSV file

Create `backend/src/core/data/CsvFileDataSource.ts`:

```ts
import fs from 'node:fs/promises'
import path from 'node:path'
import { DataSource, Identifiable } from './DataSource.js'

const DEFAULT_DATA_DIR = path.resolve(process.cwd(), '..', 'data')

export class CsvFileDataSource<T extends Identifiable> implements DataSource<T> {
  constructor(private filename: string, private dataDir = DEFAULT_DATA_DIR) {}
  async list(): Promise<T[]> {
    const raw = await fs.readFile(path.join(this.dataDir, this.filename), 'utf8')
    const lines = raw.trim().split(/\r?\n/)
    const [header, ...rows] = lines
    const cols = header.split(',')
    return rows.map((row) => {
      const values = row.split(',')
      return Object.fromEntries(cols.map((c, i) => [c, values[i]])) as T
    })
  }
  async get(id: string): Promise<T | null> {
    return (await this.list()).find((r) => (r as Identifiable).id === id) ?? null
  }
}
```

### REST API

```ts
export class RestDataSource<T extends Identifiable> implements DataSource<T> {
  constructor(private baseUrl: string) {}
  async list(): Promise<T[]> {
    const res = await fetch(this.baseUrl)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return res.json()
  }
  async get(id: string): Promise<T | null> {
    const res = await fetch(`${this.baseUrl}/${encodeURIComponent(id)}`)
    if (res.status === 404) return null
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return res.json()
  }
}
```

### Postgres (sketch)

```ts
import { Pool } from 'pg'
export class PgJobsDataSource implements DataSource<Job> {
  constructor(private pool: Pool, private table: string) {}
  async list() {
    const r = await this.pool.query(`SELECT * FROM ${this.table}`)
    return r.rows
  }
  async get(id: string) {
    const r = await this.pool.query(`SELECT * FROM ${this.table} WHERE id = $1`, [id])
    return r.rows[0] ?? null
  }
}
```

## Wire it into the module

Open `backend/src/modules/<name>/service.ts` and replace the data source instantiation. Everything else (routes, types, frontend) stays unchanged — that's the point.

## Test

Add a unit test under `backend/tests/` that mocks the underlying source (file, fetch, pg client) and verifies `list()` and `get()` return what the module expects.

## Reminder

- Never commit credentials. Read connection info from `process.env` and document the variable in `.env.example`.
- The interface is intentionally tiny. If a module needs more (filtering, pagination), extend `DataSource<T>` thoughtfully — don't add database-specific methods to the interface.
```

- [ ] **Step 2: Commit**

```bash
git add .claude/skills/wiring-a-data-source
git commit -m "feat(skills): wiring-a-data-source"
```

---

### Task 38: Skill — creating-a-report

**Files:**
- Create: `.claude/skills/creating-a-report/SKILL.md`

- [ ] **Step 1: Write SKILL.md**

`.claude/skills/creating-a-report/SKILL.md`:

```markdown
---
name: creating-a-report
description: Use when the user asks to create a report — a tabular view of data with filters and an export action. Specialization of adding-a-module that follows the template-jobs pattern.
---

# Creating a Report

A report in Bridge-Template is just a module — there's no separate "reports" subsystem. The reference implementation is `template-jobs`: a multi-tab table with filter/refresh/export actions.

## Ask the user

1. **Report name** (kebab-case, e.g., `monthly-throughput`, `defect-summary`).
2. **What does it show?** Describe the data (records and columns).
3. **Tabs?** If yes, by what dimension (status, category, region)? If no, single table is fine.
4. **Filters?** Date range, status, free-text search?
5. **Export format?** CSV (easiest), Excel, PDF.
6. **Data source** — JSON file (default) or custom `DataSource<T>`? (See the `wiring-a-data-source` skill if not JSON.)

## Generate

Follow the `adding-a-module` skill, but with these specializations:

- **Backend** — same shape as any module. The service exposes `list()` and `get()`.
- **Frontend menu** — set `menu.group: 'Reports'` instead of `'Modules'`.
- **Frontend view** — copy `frontend/src/modules/template-jobs/views/JobsView.vue` and adapt:
  - Replace columns to match the report's data
  - Change tab labels to match the chosen dimension (or remove tabs for a single table)
  - Add filter inputs above the table; bind to a computed filter
  - Keep the Export button — adapt the `exportCsv` function to the new columns

## Verify

1. `make start`
2. Sidebar shows the report under "Reports"
3. Tabs / filters work
4. Export downloads a CSV with the correct rows

## Done. Remind the user

- The data file under `/data/<report>.json` ships with sample records — replace these with real data when ready.
- For real data, swap the data source via the `wiring-a-data-source` skill.
```

- [ ] **Step 2: Commit**

```bash
git add .claude/skills/creating-a-report
git commit -m "feat(skills): creating-a-report"
```

---

## Phase 12 — Final Verification

### Task 39: Full smoke test

**Files:** none (verification only)

- [ ] **Step 1: Clean install**

```bash
make clean
make install
```

Expected: clean dependency install on both ends.

- [ ] **Step 2: Run all tests**

```bash
make test
```

Expected: PASS on backend (health, JsonFileDataSource, module-loader, app integration, three module tests) and frontend (App, module-loader).

- [ ] **Step 3: Build**

```bash
make build
```

Expected: PASS — backend type-checks, frontend builds to `frontend/dist/`.

- [ ] **Step 4: Run end-to-end**

```bash
make start &
sleep 5
curl -s http://localhost:3000/api/_modules
curl -s http://localhost:3000/api/jobs | head -c 200
curl -s http://localhost:3000/api/production-status | head -c 200
curl -s http://localhost:3000/api/scene | head -c 200
```

Expected: `_modules` lists three template-*; each endpoint returns data.

- [ ] **Step 5: Manual UI check**

Open `http://localhost:5173` in a browser:
- Sidebar shows three "Templates" entries
- Jobs tab shows table with rows and three tabs
- Dashboard shows KPI cards and two charts
- 3D View shows scene; clicking an object opens the bottom panel

Kill the running processes when done.

- [ ] **Step 6: Commit any final tweaks**

If any fixes were needed during smoke test, commit them. Otherwise no-op.

```bash
git status
```

---

### Task 40: Push to GitHub

**Files:** none

- [ ] **Step 1: Push**

```bash
git push origin main
```

Expected: pushes cleanly to `https://github.com/niels-bridge2ai/Bridge-Template`.

---

## Notes for the executor

- **Always use `make start`** during development — never `npm run dev` directly. Documented in CLAUDE.md and README so this matches what users will do.
- **Run tests after each task.** TDD discipline: red → green → commit.
- **Don't add features not in the spec.** No auth, no DB, no admin, no CI workflows.
- **Each commit should leave the repo in a working state** (tests pass, type-check passes for code that exists).
- **If a step fails**, debug from the test output before moving on. Don't skip steps.

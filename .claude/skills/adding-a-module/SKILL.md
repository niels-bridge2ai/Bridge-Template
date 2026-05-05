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

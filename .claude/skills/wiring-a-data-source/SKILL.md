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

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

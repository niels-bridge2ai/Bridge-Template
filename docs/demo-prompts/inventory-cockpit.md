# Demo: Inventory Cockpit

Paste the two paragraphs below verbatim into a fresh Claude Code session against this repo. They are the live-demo prompt for building three modules — `/inventory/3d`, `/inventory/dashboard`, `/inventory/part` — on top of `data/demo/`.

The wording is deliberately specific about styling and panel patterns because earlier runs reinvented both. Keep it tight.

---

## The prompt

I want to build an inventory cockpit demo on top of this Bridge-Template, grouped under a new `Inventory` sidebar entry with three routes: `/inventory/3d`, `/inventory/dashboard`, and `/inventory/part`. The dataset is in `data/demo/` — see `data/demo/README.md` for the schema; note that `UnitPrice` is in **CAD** (label every dollar value as CAD, never USD), and that `TargetMin`/`TargetMax` are policy stock bounds already calibrated to bracket each part's 60-day projected balance so you don't need to recompute them. The headline view is a 3D scene that should look exactly like `frontend/src/modules/template-3d/views/SceneView.vue` does today: white background, ACES filmic tone mapping, soft-shadow ground, subtle 25%-opacity grid, ambient + directional + fill lights, OrbitControls, and bars colored with the same viridis gradient (`#440154` → `#fde725`) that `template-3d` uses for utilization. Map each bar's color from `runningBalance / targetMax` clamped to `[0, 1]` so a stockout reads as deep purple and a healthy bar reads as yellow — do not invent discrete red/green/amber zones. Parts go on the X axis and dates on the Z axis (the bottom-front edge), bar height is the running balance over the next sixty days starting `2026-05-08`. Clicking a bar opens a bottom panel patterned after `frontend/src/modules/template-3d/components/DetailPanel.vue` — same tab style, same close button, same max-height ratio, same scoped CSS variables — extended with three tabs: a Contributors tab listing the JBs/POs/SOs hitting that (part, date) cell with `firm`/`released` pills, a Trend tab with a Chart.js sparkline (not a hand-rolled SVG) of that part's 60-day balance, and a Policy tab showing the four target/expected numbers.

Layered into the same 3D view I want two pairs of horizontal slices per part: a red pair at `TargetMin` and `TargetMax`, and a blue pair at the projected `expectedMin` and `expectedMax`, each slice spanning only that part's column over the full date range, toggleable from a small control near the slice toggles. Alongside it, build `/inventory/dashboard` with the seven KPIs that fall out of this dataset (Days of Supply, Inventory Turnover, Avg Days to Sell, Stock-Outs, Service Level, Average Inventory CAD, Holding Cost CAD using a 25%/yr carry rate prorated over the horizon) plus a stockout-timeline bar chart and an inventory-value-over-time line chart, all using the deep-indigo `--bridge-primary` palette and the dashboard styling already in `frontend/src/modules/template-dashboard/views/DashboardView.vue`. Finally, build `/inventory/part` as a single-page Chart.js drill-down: a part picker that reuses the existing select-input styling, four tiny stat cards, and one large line chart with the running balance as a solid deep-indigo line, dashed red lines for `TargetMin`/`TargetMax`, dashed blue lines for `expectedMin`/`expectedMax`, and a translucent target band between the red lines. Backend goes in `backend/src/modules/inventory/` with endpoints `/api/inventory/parts`, `/projection?days=60`, `/contributors?part=&date=`, `/kpis?days=60`. Templates stay untouched as scaffolding examples. Verify with `make typecheck` and `make build` and commit when both are clean.

---

## What to keep in mind while building

These are the things earlier runs got wrong. Reading the existing files in `frontend/src/modules/template-3d/` should answer most styling questions before you write a line of new code.

- **3D bar colors:** viridis gradient (purple → blue → teal → green → yellow), driven by `runningBalance / targetMax` ∈ [0, 1]. The viridis stops are already in `SceneView.vue`. Do not switch to red/green/amber zones — that's what got rejected.
- **Bottom panel:** copy `template-3d/components/DetailPanel.vue` structure, then extend its tab list. Don't write a new panel skeleton.
- **Currency:** CAD throughout. Format with `Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' })` or write `$X CAD`.
- **Targets:** use the columns in `Current_Inventory.csv` as-is. Do not recompute or override.
- **Sidebar group:** `Inventory` (singular). Module names: `inventory-3d`, `inventory-dashboard`, `inventory-part`.
- **Anchor date:** `2026-05-08`. Horizon: 60 days. These are also defaults in the backend service constants — keep them aligned.

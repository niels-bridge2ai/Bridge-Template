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

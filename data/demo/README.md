# Demo dataset

Anonymized inventory + time-phase data used to drive the Inventory Cockpit demo (3D view, KPI dashboard, part timeline). All identifiers have been scrambled (`PART-NNNNN`, `JOB-NNNNNN`); quantities, dates, and source types are real.

> **Currency: CAD.** All `UnitPrice` values are Canadian dollars. UI labels should read "CAD" (or `C$`), not "USD".

## Files

### `Current_Inventory.csv` — part master

| Column | Meaning |
|---|---|
| `PartWhse_PartNum` | Anonymized part number (`PART-NNNNN`). |
| `Calculated_Qty` | Opening on-hand quantity, in `Part_IUM`. |
| `Part_IUM` | Inventory unit of measure (always `EA` in this demo). |
| `UnitPrice` | Per-unit cost in **CAD**. |
| `TargetMin` | Policy floor for on-hand stock. Calibrated so the projected balance crosses both bounds during the 60-day horizon (see `recalibrate_targets.py`). |
| `TargetMax` | Policy cap. Same calibration. |

25 rows, one per part.

### `Job_Consumption.csv` — time-phased movements

| Column | Meaning |
|---|---|
| `PartDtl_PartNum` | Part number (matches `Current_Inventory.csv`). |
| `Part_TypeCode` | Epicor part type (`P` = purchased, `M` = manufactured). |
| `Calculated_Source` | Movement type: `JB` (job), `PO` (purchase order), `SO` (sales order). |
| `Calculated_SourceFile` | Anonymized source ID (`JOB-NNNNNN` for `JB`, real PO/SO numbers preserved). |
| `Calculated_Firm` | `true` if the source has been firmed up. |
| `Calculated_Released` | `true` if the source has been released to the floor / supplier. |
| `PartDtl_DueDate` | Planned date the movement hits inventory. |
| `Calculated_Qty` | **Signed** quantity. Positive = supply (PO inbound, JB produces). Negative = demand (JB consumes, SO ships). |
| `PartDtl_IUM` | UOM. |

~2,150 rows for the 25 parts.

## Prep pipeline

These ran once to produce the files above. They're kept for reproducibility — re-runnable on a fresh Epicor BAQ dump.

1. `anonymize.py` — input `AC_QOH.csv` + `AC_QOTimePhase.csv`, scrambles part and JB job numbers (deterministic SHA-256 mapping).
2. `filter_top_parts.py` — keeps the 25 parts with the most rows in `Job_Consumption.csv` that also appear in `Current_Inventory.csv`.
3. `add_prices.py` — adds `UnitPrice` column. Three-tier log-uniform distribution (small / mid / major).
4. `add_targets.py` — first cut at `TargetMin` / `TargetMax` from average daily demand. Superseded by step 5.
5. `recalibrate_targets.py` — final calibration: targets bracket the p25–p75 of each part's projected 60-day balance so the demo shows in-band / over-cap / below-floor variety.

The demo anchor date is `2026-05-08`. The horizon is 60 days. Both are configurable in the backend service.

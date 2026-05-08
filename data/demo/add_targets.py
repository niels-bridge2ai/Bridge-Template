#!/usr/bin/env python3
"""Add TargetMin and TargetMax columns to Current_Inventory.csv.

TargetMin = ceil(avg daily demand * 7)   (one-week safety floor)
TargetMax = ceil(avg daily demand * 30)  (one-month cap)

avg daily demand is derived from Job_Consumption.csv: sum of |negative qty|
divided by the date span of demand rows. Falls back to current QOH-based
heuristics for parts with no demand in the consumption file.
"""
import csv
import math
from datetime import datetime
from pathlib import Path

DATA = Path(__file__).parent
INV = DATA / "Current_Inventory.csv"
JC = DATA / "Job_Consumption.csv"


def main():
    # Aggregate demand per part
    demand_units = {}
    demand_dates = {}
    for r in csv.DictReader(open(JC)):
        qty = float(r["Calculated_Qty"])
        if qty >= 0:
            continue
        part = r["PartDtl_PartNum"]
        demand_units[part] = demand_units.get(part, 0) + abs(qty)
        d = datetime.fromisoformat(r["PartDtl_DueDate"].replace("Z", "")).date()
        if part not in demand_dates:
            demand_dates[part] = [d, d]
        else:
            demand_dates[part][0] = min(demand_dates[part][0], d)
            demand_dates[part][1] = max(demand_dates[part][1], d)

    rate = {}
    for part, units in demand_units.items():
        lo, hi = demand_dates[part]
        days = max(1, (hi - lo).days)
        rate[part] = units / days

    # Read inventory, compute targets, write back
    with INV.open(newline="") as fin:
        reader = csv.DictReader(fin)
        fields = list(reader.fieldnames) + ["TargetMin", "TargetMax"]
        rows = list(reader)

    for row in rows:
        part = row["PartWhse_PartNum"]
        qoh = int(float(row["Calculated_Qty"]))
        r = rate.get(part)
        if r and r > 0:
            tmin = max(1, math.ceil(r * 7))
            tmax = max(tmin * 3, math.ceil(r * 30))
        else:
            # No demand found — fall back to QOH-relative defaults
            tmin = max(1, qoh // 4)
            tmax = max(tmin * 3, qoh)
        row["TargetMin"] = str(tmin)
        row["TargetMax"] = str(tmax)

    with INV.open("w", newline="") as fout:
        writer = csv.DictWriter(fout, fieldnames=fields)
        writer.writeheader()
        writer.writerows(rows)

    print(f"updated {len(rows)} rows")
    print(f"sample: {rows[0]}")


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Recalibrate TargetMin / TargetMax so the demo shows visible variety.

The earlier formula (7-day floor / 30-day cap from average demand) produced
targets far below the actual projected balances for most parts, making the
"in band / over cap / below floor" zones invisible in the 3D view. This
script walks the same 60-day projection the backend does, takes p25 and p75
of each part's running balance, and sets:

    TargetMin = round(p25 * 0.9)   # dipping below this signals "approaching low"
    TargetMax = round(p75 * 1.1)   # rising above this signals "over cap"

Result: each part's projected balance crosses both bounds during the horizon
in plausible places, and the 3D view's colour zones are populated.
"""
import csv
from datetime import date, timedelta
from pathlib import Path

DATA = Path(__file__).parent
INV = DATA / "Current_Inventory.csv"
JC = DATA / "Job_Consumption.csv"

ASOF = date(2026, 5, 8)
HORIZON = 60
DAYS = [ASOF + timedelta(days=i) for i in range(HORIZON)]


def round_friendly(n: float) -> int:
    n = max(1, int(round(n)))
    if n >= 100_000: step = 1_000
    elif n >= 10_000: step = 500
    elif n >= 1_000: step = 50
    elif n >= 100: step = 10
    else: step = 1
    return max(1, (n // step) * step)


def main():
    moves = list(csv.DictReader(open(JC)))
    by_part_day: dict[str, dict[date, float]] = {}
    for m in moves:
        try:
            d = date.fromisoformat(m["PartDtl_DueDate"][:10])
        except Exception:
            continue
        part = m["PartDtl_PartNum"]
        by_part_day.setdefault(part, {}).setdefault(d, 0.0)
        by_part_day[part][d] = by_part_day[part].get(d, 0.0) + float(m["Calculated_Qty"])

    with INV.open(newline="") as fin:
        reader = csv.DictReader(fin)
        fields = reader.fieldnames
        rows = list(reader)

    for row in rows:
        part = row["PartWhse_PartNum"]
        bal = float(row["Calculated_Qty"])
        series = []
        for d in DAYS:
            net = by_part_day.get(part, {}).get(d, 0.0)
            bal += net
            series.append(bal)
        series.sort()
        n = len(series)
        p25 = series[n // 4]
        p75 = series[(3 * n) // 4]
        row["TargetMin"] = str(round_friendly(p25 * 0.90))
        row["TargetMax"] = str(round_friendly(p75 * 1.10))

    with INV.open("w", newline="") as fout:
        writer = csv.DictWriter(fout, fieldnames=fields)
        writer.writeheader()
        writer.writerows(rows)

    print(f"recalibrated {len(rows)} parts")
    print(f"sample: {rows[0]}")


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Filter Current_Inventory.csv and Job_Consumption.csv down to the top-N parts
that (a) appear in both files and (b) have the most rows in Job_Consumption.

In place — overwrites both files.
"""
import csv
from collections import Counter
from pathlib import Path

DATA = Path(__file__).parent
INV = DATA / "Current_Inventory.csv"
JC = DATA / "Job_Consumption.csv"
TOP_N = 25


def main():
    inv_parts = {r["PartWhse_PartNum"] for r in csv.DictReader(open(INV))}
    counts = Counter(r["PartDtl_PartNum"] for r in csv.DictReader(open(JC)))
    shared = [(p, c) for p, c in counts.items() if p in inv_parts]
    shared.sort(key=lambda x: (-x[1], x[0]))
    keep = {p for p, _ in shared[:TOP_N]}

    # Inventory
    with INV.open(newline="") as fin:
        reader = csv.DictReader(fin)
        fields = reader.fieldnames
        rows = [r for r in reader if r["PartWhse_PartNum"] in keep]
    with INV.open("w", newline="") as fout:
        writer = csv.DictWriter(fout, fieldnames=fields)
        writer.writeheader()
        writer.writerows(rows)
    inv_kept = len(rows)

    # Consumption
    with JC.open(newline="") as fin:
        reader = csv.DictReader(fin)
        fields = reader.fieldnames
        rows = [r for r in reader if r["PartDtl_PartNum"] in keep]
    with JC.open("w", newline="") as fout:
        writer = csv.DictWriter(fout, fieldnames=fields)
        writer.writeheader()
        writer.writerows(rows)
    jc_kept = len(rows)

    print(f"kept {len(keep)} parts")
    print(f"  Current_Inventory.csv:  {inv_kept} rows")
    print(f"  Job_Consumption.csv:    {jc_kept} rows")


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Add a deterministic UnitPrice column to Current_Inventory.csv.

Price per part is derived from a hash of the part number, so re-running
on the same data is stable and parts keep the same price.
"""
import csv
import hashlib
import math
from pathlib import Path

DATA = Path(__file__).parent
INV = DATA / "Current_Inventory.csv"
OUT = DATA / "Current_Inventory.csv.new"


def price_for(part_num: str) -> float:
    h = int(hashlib.sha256(part_num.encode()).hexdigest(), 16)
    # Three tiers: small / medium / major. Bucketed by hash mod 100.
    bucket = h % 100
    # Use other bytes of the hash as the within-tier random.
    r = ((h >> 8) % 10_000) / 10_000.0  # uniform [0,1)
    if bucket < 70:
        # Small components: log-uniform $0.50 - $50
        lo, hi = math.log(0.50), math.log(50)
        price = math.exp(lo + (hi - lo) * r)
    elif bucket < 95:
        # Mid assemblies: log-uniform $50 - $500
        lo, hi = math.log(50), math.log(500)
        price = math.exp(lo + (hi - lo) * r)
    else:
        # Major assemblies: log-uniform $500 - $5000
        lo, hi = math.log(500), math.log(5000)
        price = math.exp(lo + (hi - lo) * r)
    return round(price, 2)


def main():
    with INV.open(newline="") as fin, OUT.open("w", newline="") as fout:
        reader = csv.DictReader(fin)
        fields = list(reader.fieldnames) + ["UnitPrice"]
        writer = csv.DictWriter(fout, fieldnames=fields)
        writer.writeheader()
        n, total = 0, 0.0
        for row in reader:
            row["UnitPrice"] = f"{price_for(row['PartWhse_PartNum']):.2f}"
            writer.writerow(row)
            n += 1
            total += float(row["UnitPrice"])
    OUT.replace(INV)
    print(f"wrote {n} rows; mean unit price ${total / n:.2f}")


if __name__ == "__main__":
    main()

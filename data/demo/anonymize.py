#!/usr/bin/env python3
"""Anonymize part and job numbers across AC_QOH.csv and AC_QOTimePhase.csv.

Same input value -> same output value across both files (correlated).
Deterministic via fixed seed so re-runs produce identical mappings.
"""
import csv
import random
from pathlib import Path

DATA = Path(__file__).parent
QOH_IN = DATA / "AC_QOH.csv"
TP_IN = DATA / "AC_QOTimePhase.csv"
QOH_OUT = DATA / "AC_QOH_anon.csv"
TP_OUT = DATA / "AC_QOTimePhase_anon.csv"

SEED = 1337


def collect():
    parts, jobs = set(), set()
    with QOH_IN.open(newline="") as f:
        for row in csv.DictReader(f):
            parts.add(row["PartWhse_PartNum"])
    with TP_IN.open(newline="") as f:
        for row in csv.DictReader(f):
            parts.add(row["PartDtl_PartNum"])
            if row["Calculated_Source"] == "JB":
                jobs.add(row["Calculated_SourceFile"])
    return parts, jobs


def make_map(values, prefix, width):
    rng = random.Random(SEED + hash(prefix))
    shuffled = sorted(values)
    rng.shuffle(shuffled)
    return {v: f"{prefix}-{str(i + 1).zfill(width)}" for i, v in enumerate(shuffled)}


def main():
    parts, jobs = collect()
    part_map = make_map(parts, "PART", 5)
    job_map = make_map(jobs, "JOB", 6)

    with QOH_IN.open(newline="") as fin, QOH_OUT.open("w", newline="") as fout:
        reader = csv.DictReader(fin)
        writer = csv.DictWriter(fout, fieldnames=reader.fieldnames)
        writer.writeheader()
        for row in reader:
            row["PartWhse_PartNum"] = part_map[row["PartWhse_PartNum"]]
            writer.writerow(row)

    with TP_IN.open(newline="") as fin, TP_OUT.open("w", newline="") as fout:
        reader = csv.DictReader(fin)
        writer = csv.DictWriter(fout, fieldnames=reader.fieldnames)
        writer.writeheader()
        for row in reader:
            row["PartDtl_PartNum"] = part_map[row["PartDtl_PartNum"]]
            if row["Calculated_Source"] == "JB":
                row["Calculated_SourceFile"] = job_map[row["Calculated_SourceFile"]]
            writer.writerow(row)

    print(f"parts: {len(part_map)} unique")
    print(f"jobs:  {len(job_map)} unique (Calculated_Source == JB)")
    print(f"wrote: {QOH_OUT.name}, {TP_OUT.name}")


if __name__ == "__main__":
    main()

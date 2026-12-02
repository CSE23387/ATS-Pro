"""Runs the scoring engine on every sample and compares it with the human labels.
Reports Pearson r, Spearman rho, MAE and band agreement. Calls the code directly (no server, no rate limit)."""
import csv
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))  # so "app" can be imported

from app.parser import parse_pdf
from app.scoring import band, run_analysis

HERE = Path(__file__).parent


def pearson(a, b):
    n = len(a)
    ma, mb = sum(a) / n, sum(b) / n
    cov = sum((x - ma) * (y - mb) for x, y in zip(a, b))
    va, vb = sum((x - ma) ** 2 for x in a), sum((y - mb) ** 2 for y in b)
    return cov / (va * vb) ** 0.5 if va and vb else 0.0


def ranks(v):
    order = sorted(range(len(v)), key=lambda i: v[i])
    r = [0.0] * len(v)
    i = 0
    while i < len(v):  # average rank for ties
        j = i
        while j + 1 < len(v) and v[order[j + 1]] == v[order[i]]:
            j += 1
        for k in range(i, j + 1):
            r[order[k]] = (i + j) / 2 + 1
        i = j + 1
    return r


human, system, names = [], [], []
with open(HERE / "labels.csv") as f:
    for row in csv.DictReader(f):
        data = (HERE / "samples" / row["file"]).read_bytes()
        res = run_analysis(parse_pdf(data), "", "software")
        names.append(row["file"])
        human.append(float(row["human_score"]))
        system.append(res["overall"])

mae = sum(abs(h - s) for h, s in zip(human, system)) / len(human)
agree = sum(band(round(h)) == band(s) for h, s in zip(human, system)) / len(human)

print(f"{'file':20} {'human':>6} {'system':>7}")
for n, h, s in zip(names, human, system):
    print(f"{n:20} {h:6.0f} {s:7d}")
print("-" * 36)
print(f"Samples          : {len(human)}")
print(f"Pearson r        : {pearson(human, system):.3f}")
print(f"Spearman rho     : {pearson(ranks(human), ranks(system)):.3f}")
print(f"Mean abs. error  : {mae:.1f} points")
print(f"Band agreement   : {agree * 100:.0f}%")

with open(HERE / "results.csv", "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["file", "human", "system"])
    w.writerows(zip(names, human, system))
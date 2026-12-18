"""Build the static snapshot from a sibling Ensemble-Clustering-Review checkout."""
import csv
import json
import math
from pathlib import Path
from statistics import mean, median
import sys

ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent / "Ensemble-Clustering-Review" / "data"
METRICS = "NMI ARI F1 Purity ACC Kappa Precision Recall Avg6".split()
IDS = [f"M{i}" for i in range(1, 77)]
DS = [f"D{i}" for i in range(1, 87)]


def read(name):
    with (SOURCE / f"{name}.csv").open(encoding="utf-8-sig", newline="") as stream:
        return list(csv.DictReader(stream))


def index(name, *keys):
    records = read(name)
    lookup = {tuple(row[k] for k in keys) if len(keys) > 1 else row[keys[0]]: row for row in records}
    assert len(lookup) == len(records), name
    return lookup


def profile(row):
    return {k: float(row[k]) for k in METRICS}


def check(a, b):
    if not math.isclose(float(a), float(b), abs_tol=1e-9, rel_tol=1e-10):
        raise ValueError(f"{a} != {b}")


def matrix(rows):
    result = {}
    for metric in METRICS:
        def value(i, j):
            cell = rows.get((i, j), {}).get(metric)
            return float(cell) if cell else None
        result[metric] = [[value(i, j) for j in DS] for i in IDS]
    return result


common = index("methods40", "ID")
available = index("methods86", "ID")
metadata = index("variants", "ID")
dimensions = index("dimensions", "ID")
calibration = index("calibration", "ID")
papers = index("papers", "paper_id")
inventory = index("datasets", "ID")
scores = index("scores", "ID", "DatasetID")
times = index("runtime", "ID", "DatasetID")
sd = index("std", "ID", "DatasetID")
variation = index("variant_sd", "ID")
assert len(papers) == 583 and len(set(x["PaperID"] for x in metadata.values())) == 61
assert set(DS) == inventory.keys() and inventory["D28"]["Name"] == "Glass"
assert set(IDS) == common.keys() == metadata.keys() == available.keys()
assert len(calibration) == 28 and len(variation) == 44
assert len(scores) == 6536 and len(times) == 3040 and len(sd) == 1760
assert sum(int(row["Count"]) for row in available.values()) == 6256
assert sum(row["Count"] == "86" for row in available.values()) == 54

datasets = [dict(name=j, label=f'{j} · {x["Name"]}', instances=int(x["Samples"]),
                 features=int(x["Features"]), classes=int(x["Classes"]))
            for j in DS for x in [inventory[j]]]
methods = []
for n, i in enumerate(IDS):
    x, y, meta = common[i], available[i], metadata[i]
    p = papers[meta["PaperID"]]
    assert i in p["variants"].split() and meta["Year"] == p["year"]
    assert x["Name"] == y["Name"]
    observed = []
    for j in DS:
        row = scores[i, j]
        if not row["NMI"]:
            assert j not in DS[:40] and all(not row[k] for k in METRICS)
            continue
        check(row["Avg6"], mean(float(row[k]) for k in METRICS[:6]))
        observed.append(row)
    assert len(observed) == int(y["Count"])
    for k in METRICS:
        check(x[k], mean(float(row[k]) for row in observed[:40]))
        check(y[k], mean(float(row[k]) for row in observed))
        if i in variation:
            check(variation[i][k], mean(float(sd[i, j][k]) for j in DS[:40]))
    seconds = [float(times[i, j]["Seconds"]) for j in DS[:40]]
    assert all(times[i, j]["Device"] == x["Device"] for j in DS[:40])
    check(x["MeanSec"], mean(seconds))
    check(x["MedSec"], median(seconds))
    fixed = calibration.get(i)
    if fixed:
        check(fixed["PerDataset"], x["Avg6"])
        check(fixed["GlobalFixed"], mean(float(fixed[k]) for k in METRICS[:6]))
    methods.append(dict(
        index=n, id=i, method=x["Name"], paperTitle=p["title"], citationKey=p["bibkey"],
        paperId=p["paper_id"], link=p["link"], category=p["subcategory"], bigCategory=p["major_category"],
        venue=meta["Venue"], year=int(meta["Year"]), parameterSetup=meta["Setup"],
        hyperparameter=dict(count=int(dimensions[i]["Dimensions"]), grid=int(fixed["Grid"]) if fixed else 0),
        metrics=profile(x), available=profile(y), completed=len(observed), rank=int(x["Rank40"]),
        runtime=dict(average=mean(seconds), median=median(seconds), device=x["Device"], seconds=seconds),
        sd=profile(variation[i]) if i in variation else None,
        fixed=float(fixed["GlobalFixed"]) if fixed else float(x["Avg6"]),
        config=fixed["Param"] if fixed else None,
    ))

for rank, row in enumerate(sorted(methods, key=lambda x: -x["metrics"]["Avg6"]), 1):
    assert row["rank"] == rank
for rank, row in enumerate(sorted(methods, key=lambda x: -x["fixed"]), 1):
    row["fixedRank"] = rank

analyses = {name: read(name) for name in (
    "averages", "category_metrics", "target_k", "input_comparison", "scalability", "friedman", "wilcoxon"
)}
assert len(analyses["wilcoxon"]) == 21 * 9
assert len(analyses["friedman"]) == 9
assert len(analyses["scalability"]) == 5
result = dict(metrics=["Avg6", *METRICS[:-1]], methods=methods, datasets=datasets,
              matrix=dict(mean=matrix(scores), std=matrix(sd)), analyses=analyses)
target = ROOT / "data" / "review-data.json"
target.write_text(json.dumps(result, ensure_ascii=False, allow_nan=False, separators=(",", ":")) + "\n",
                  encoding="utf-8", newline="\n")
print(f"Verified {len(scores)} pairs, {len(times)} timings and {len(sd)} standard deviations. Wrote {target}.")

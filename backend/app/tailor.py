"""Tailoring plan: turns the analysis into a ranked to-do list, each edit with its estimated overall-score gain.
Gains use the same formulas as the scoring engine, so they are explainable (estimates, not promises)."""
import re
from typing import Dict, List

W = {"keywords": 0.30, "impact": 0.25, "formatting": 0.20, "completeness": 0.15, "readability": 0.10}
PEN = {"high": 15, "medium": 8, "low": 4}                      # formatting / completeness penalty per issue
IMPACT_PEN = {"imp_weak": 5, "imp_firstperson": 2, "imp_passive": 2, "imp_repeat": 2}
EFFORT = {"keywords": "Low", "impact": "Medium", "formatting": "Medium", "completeness": "Low", "readability": "Medium"}


def _kw_items(terms: List[Dict]) -> List[Dict]:
    total = sum(2.0 if t["tier"] == "must" else 1.0 for t in terms) or 1.0
    items = []
    for t in terms:
        if t["matched"]:
            continue
        w = 2.0 if t["tier"] == "must" else 1.0
        items.append({
            "id": "kw_" + t["term"], "cat": "keywords", "effort": "Low",
            "title": f"Add \"{t['term']}\" ({'must-have' if t['tier'] == 'must' else 'nice-to-have'})",
            "detail": "Add it to Skills and to one project or experience bullet, only if you truly have this skill.",
            "gain": round(W["keywords"] * 100 * w / total, 1),
        })
    return items


def _issue_gain(i: Dict) -> float:
    cat, sev, iid = i["cat"], i["sev"], i["id"]
    if cat in ("formatting", "completeness"):
        return W[cat] * PEN[sev]
    if cat == "readability":
        return W[cat] * PEN[sev] / 2                           # readability subtracts half the penalty
    if cat == "impact":
        m = re.search(r"(\d+) of (\d+) bullets", i["msg"])
        if iid in ("imp_verbs", "imp_metrics") and m:
            return W["impact"] * 50 * int(m.group(1)) / max(1, int(m.group(2)))   # each is half of the impact score
        for k, v in IMPACT_PEN.items():
            if iid.startswith(k):
                return W["impact"] * v
    return 0.0


def build(result: Dict) -> Dict:
    items = _kw_items(result["keywords"]["terms"])
    for i in result["issues"]:
        if i["id"] == "kw_missing":                           # replaced by one item per missing keyword
            continue
        g = _issue_gain(i)
        if g > 0:
            items.append({"id": i["id"], "cat": i["cat"], "effort": EFFORT[i["cat"]], "title": i["msg"],
                          "detail": i["fix"], "gain": round(g, 1)})
    items = [x for x in items if x["gain"] >= 0.3]
    items.sort(key=lambda x: (-x["gain"], x["effort"] != "Low"))
    items = items[:10]
    for n, x in enumerate(items, 1):
        x["rank"] = n
    top5 = sum(x["gain"] for x in items[:5])
    return {"items": items, "current": result["overall"],
            "potential_top5": min(100, round(result["overall"] + top5))}
"""What-If sandbox: score ONE bullet instantly with the same rules as impact/readability."""
import re
from typing import Dict

from .rules.impact import STRONG, WEAK, FIRST, METRIC_RE, PASSIVE_RE, clean


def score_bullet(text: str) -> Dict:
    """Return a 0-100 score plus a pass/fail checklist with tips."""
    t = clean(text)
    words = re.findall(r"[a-zA-Z']+", t.lower())
    n = len(t.split())
    low = t.lower()

    checks = [
        {"label": "Starts with a strong action verb", "pts": 30,
         "ok": bool(words) and words[0] in STRONG,
         "tip": "Begin with a verb like Built, Led, Optimized, Reduced."},
        {"label": "Contains a number or metric", "pts": 30,
         "ok": bool(METRIC_RE.search(t)),
         "tip": "Add a measurable result: %, time saved, users, team size."},
        {"label": "Length is 12-25 words", "pts": 25,
         "ok": 12 <= n <= 25,
         "tip": f"Now {n} words. Aim for action + task + result in 12-25 words."},
        {"label": "No weak phrase, first-person or passive voice", "pts": 15,
         "ok": not (any(w in low for w in WEAK) or (FIRST & set(words)) or PASSIVE_RE.search(t)),
         "tip": "Remove 'Responsible for', 'I/my', and 'was developed' style wording."},
    ]
    score = sum(c["pts"] for c in checks if c["ok"]) if words else 0
    return {"score": score, "words": n, "checks": checks}
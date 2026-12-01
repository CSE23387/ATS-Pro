"""Impact checks: bullet detection, action verbs, metrics, weak phrases, first-person, repeated verbs."""
import json
import re
from collections import Counter
from pathlib import Path
from typing import Dict, List, Tuple

from ..parser import Parsed, Line
from ..sections import detect_sections

V = json.loads((Path(__file__).parent.parent / "data" / "action_verbs.json").read_text(encoding="utf-8"))
STRONG = set(V["strong"])
WEAK = V["weak_phrases"]
FIRST = set(V["first_person"])

BULLET_RE = re.compile(r"^\s*[•●▪◦\-–*·]\s*")
METRIC_RE = re.compile(r"\d+\s?%|\$\s?\d|₹\s?\d|\d+\s?[xX]\b|\b\d{2,}\b|\b\d+\+|\b\d+[kKmM]\b")
PASSIVE_RE = re.compile(r"\b(was|were|been|being)\s+\w+ed\b", re.I)


def _issue(id: str, sev: str, msg: str, fix: str, box=None) -> Dict:
    return {"id": id, "sev": sev, "cat": "impact", "msg": msg, "fix": fix, "box": box}


def _box(l: Line) -> Dict:
    return {"page": l.page, "x0": l.x0, "y0": l.y0, "x1": l.x1, "y1": l.y1}


def get_bullets(p: Parsed) -> List[Line]:
    """Bullet lines from Experience/Projects sections (fallback: any bulleted line)."""
    _, body = detect_sections(p)
    pool = body["experience"] + body["projects"]
    if not pool:
        pool = p.lines
    bullets = [l for l in pool if BULLET_RE.match(l.text)]
    # Fallback: long lines in those sections count as bullets
    if not bullets:
        bullets = [l for l in pool if len(l.text.split()) >= 6]
    return bullets


def clean(text: str) -> str:
    return BULLET_RE.sub("", text).strip()


def check(p: Parsed) -> Tuple[int, List[Dict]]:
    issues: List[Dict] = []
    bullets = get_bullets(p)
    if not bullets:
        issues.append(_issue("imp_nobullets", "high", "No bullet points found in Experience/Projects.",
                             "Describe each role or project with 3-5 achievement bullets."))
        return 40, issues

    first_words: List[str] = []
    no_verb, no_metric, weak, fp, passive = [], [], [], [], []

    for b in bullets:
        t = clean(b.text)
        low = t.lower()
        words = re.findall(r"[a-zA-Z']+", low)
        if not words:
            continue
        first_words.append(words[0])
        if words[0] not in STRONG:
            no_verb.append(b)
        if not METRIC_RE.search(t):
            no_metric.append(b)
        if any(w in low for w in WEAK):
            weak.append(b)
        if FIRST & set(words):
            fp.append(b)
        if PASSIVE_RE.search(t):
            passive.append(b)

    n = len(bullets)

    # Action verb start
    if len(no_verb) / n > 0.3:
        issues.append(_issue("imp_verbs", "high" if len(no_verb) / n > 0.6 else "medium",
                             f"{len(no_verb)} of {n} bullets do not start with a strong action verb.",
                             "Start each bullet with verbs like Built, Led, Optimized, Reduced.", _box(no_verb[0])))

    # Quantified results
    if len(no_metric) / n > 0.5:
        issues.append(_issue("imp_metrics", "high" if len(no_metric) / n > 0.75 else "medium",
                             f"{len(no_metric)} of {n} bullets have no numbers or metrics.",
                             "Add measurable results: %, time saved, users, revenue, team size.", _box(no_metric[0])))

    # Weak phrases (one issue per phrase line, max 3 to avoid flooding)
    for i, b in enumerate(weak[:3]):
        issues.append(_issue(f"imp_weak_{i}", "medium", "Weak phrase found (e.g., 'Responsible for', 'Worked on').",
                             "Replace with an achievement: 'Built X that improved Y by Z%'.", _box(b)))

    # First person
    if fp:
        issues.append(_issue("imp_firstperson", "low", f"{len(fp)} bullet(s) use first-person words (I, my, we).",
                             "Drop pronouns; start directly with the action verb.", _box(fp[0])))

    # Passive voice
    if passive:
        issues.append(_issue("imp_passive", "low", f"{len(passive)} bullet(s) use passive voice.",
                             "Rewrite actively: 'Developed the API' not 'API was developed'.", _box(passive[0])))

    # Repeated verbs
    rep = [w for w, c in Counter(first_words).items() if c >= 3 and w in STRONG]
    if rep:
        issues.append(_issue("imp_repeat", "low", f"Verb(s) repeated 3+ times: {', '.join(rep[:3])}.",
                             "Vary your verbs (Built, Engineered, Developed, Launched)."))

    # Score: blend of verb %, metric % then minus issue penalties
    verb_pct = 100 * (n - len(no_verb)) / n
    metric_pct = 100 * (n - len(no_metric)) / n
    pen = {"high": 8, "medium": 5, "low": 2}
    score = round(0.5 * verb_pct + 0.5 * metric_pct) - sum(pen[i["sev"]] for i in issues if i["id"].startswith(("imp_weak", "imp_first", "imp_pass", "imp_repeat")))
    return max(0, min(100, score)), issues
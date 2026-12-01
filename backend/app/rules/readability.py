"""Readability checks: bullet length (12-25 words), dense paragraphs, summary length, overall brevity."""
import re
from typing import Dict, List, Tuple

from ..parser import Parsed, Line
from ..sections import detect_sections
from .impact import get_bullets, clean

PENALTY = {"high": 15, "medium": 8, "low": 4}


def _issue(id: str, sev: str, msg: str, fix: str, box=None) -> Dict:
    return {"id": id, "sev": sev, "cat": "readability", "msg": msg, "fix": fix, "box": box}


def _box(l: Line) -> Dict:
    return {"page": l.page, "x0": l.x0, "y0": l.y0, "x1": l.x1, "y1": l.y1}


def check(p: Parsed) -> Tuple[int, List[Dict]]:
    issues: List[Dict] = []
    bullets = get_bullets(p)

    # 1. Bullet length: ideal 12-25 words
    long_b = [b for b in bullets if len(clean(b.text).split()) > 25]
    short_b = [b for b in bullets if 0 < len(clean(b.text).split()) < 8]
    if long_b:
        issues.append(_issue("rd_long", "medium" if len(long_b) > 2 else "low",
                             f"{len(long_b)} bullet(s) are longer than 25 words.",
                             "Split or trim to 12-25 words: action + task + result.", _box(long_b[0])))
    if short_b:
        issues.append(_issue("rd_short", "low", f"{len(short_b)} bullet(s) are very short (under 8 words).",
                             "Add context and a result to make the bullet meaningful.", _box(short_b[0])))

    # 2. Summary length (ideal 30-70 words)
    _, body = detect_sections(p)
    summary = " ".join(l.text for l in body["summary"])
    n = len(summary.split())
    if n > 90:
        issues.append(_issue("rd_summary", "low", f"Summary is {n} words long.",
                             "Keep the summary to 2-3 lines (about 30-70 words)."))

    # 3. Total word count (ideal 300-700 for 1 page)
    full = " ".join(pg["text"] for pg in p.pages)
    words = len(re.findall(r"\w+", full))
    if words > 900:
        issues.append(_issue("rd_wordy", "medium", f"Resume has about {words} words.",
                             "Cut older or irrelevant details; aim for 400-700 words."))
    elif words < 150:
        issues.append(_issue("rd_thin", "medium", f"Resume has only about {words} words.",
                             "Add more detail on projects, skills and achievements."))

    # 4. Dense lines (very long unbroken lines, not bullets)
    dense = [l for l in p.lines if len(l.text.split()) > 40]
    if dense:
        issues.append(_issue("rd_dense", "low", "Dense paragraph-style text found.",
                             "Break paragraphs into short bullet points.", _box(dense[0])))

    # Score: 100 minus penalties, plus bullet length-quality blend
    ok = [b for b in bullets if 12 <= len(clean(b.text).split()) <= 25]
    length_pct = 100 * len(ok) / len(bullets) if bullets else 60
    pen = sum(PENALTY[i["sev"]] for i in issues)
    score = round(0.6 * length_pct + 0.4 * 100) - pen // 2
    return max(0, min(100, score)), issues
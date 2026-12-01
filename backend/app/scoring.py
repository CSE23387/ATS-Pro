"""Combine the 5 sub-scores into the overall ATS score (0-100) and a colour band."""
from typing import Dict, List, Tuple

from . import keywords as kw
from .parser import Parsed
from .sections import detect_contact, detect_sections
from .rules import completeness, formatting, impact, readability

# Fixed weights (must add up to 1.0)
WEIGHTS = {
    "keywords": 0.30,
    "impact": 0.25,
    "formatting": 0.20,
    "completeness": 0.15,
    "readability": 0.10,
}


def band(score: int) -> str:
    """Map overall score to its band name."""
    if score >= 90:
        return "ATS-Ready"
    if score >= 75:
        return "Strong"
    if score >= 50:
        return "Fair"
    return "Needs Work"


def overall(scores: Dict[str, int]) -> int:
    """Weighted sum of the 5 sub-scores, rounded."""
    return round(sum(scores[k] * w for k, w in WEIGHTS.items()))


def run_analysis(p: Parsed, jd: str = "", job_title: str = "") -> Dict:
    """Run every module and build the dict that matches AnalyzeResponse."""
    sections, _ = detect_sections(p)
    contact = detect_contact(p)
    full_text = "\n".join(pg["text"] for pg in p.pages)

    kw_block, kw_score = kw.match_keywords(full_text, jd, job_title)
    fmt_score, fmt_issues = formatting.check(p, contact)
    imp_score, imp_issues = impact.check(p)
    cmp_score, cmp_issues = completeness.check(p, sections, contact)
    rd_score, rd_issues = readability.check(p)

    scores = {
        "keywords": kw_score,
        "impact": imp_score,
        "formatting": fmt_score,
        "completeness": cmp_score,
        "readability": rd_score,
    }

    # Missing "must" keywords become one issue (so the issue panel covers keywords too)
    issues: List[Dict] = []
    missing = [t["term"] for t in kw_block["terms"] if t["tier"] == "must" and not t["matched"]]
    if missing:
        issues.append({
            "id": "kw_missing", "sev": "high" if len(missing) > 5 else "medium", "cat": "keywords",
            "msg": f"{len(missing)} important keyword(s) missing: {', '.join(missing[:8])}.",
            "fix": "Add these naturally in Skills, Projects or Experience, only if you truly have them.",
            "box": None,
        })
    issues += fmt_issues + imp_issues + cmp_issues + rd_issues
    order = {"high": 0, "medium": 1, "low": 2}
    issues.sort(key=lambda i: order[i["sev"]])

    total_words = sum(len(l.text.split()) for l in p.lines)
    ov = overall(scores)
    return {
        "overall": ov,
        "band": band(ov),
        "scores": scores,
        "issues": issues,
        "keywords": kw_block,
        "sections": sections,
        "contact": contact,
        "stats": {
            "pages": p.page_count,
            "words": total_words,
            "fonts": len({f.split("-")[0] for f in p.fonts}),
            "links": len(p.links),
        },
        "pages": p.pages,
        "tier": "free",
    }
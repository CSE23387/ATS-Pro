"""ATS simulator: rebuilds the structured profile a typical ATS parser would store from this resume.
Reuses the same extraction as Recruiter mode, so what you see is what the ranking engine sees."""
import re
from typing import Dict, List

from .candidate import DEGREES, RANGE_RE, extract
from .parser import Parsed
from .rules.impact import BULLET_RE
from .sections import detect_sections


def _skills(lines) -> List[str]:
    """Split the Skills section into individual items ('Languages: Python, Java' -> Python, Java)."""
    out: List[str] = []
    for l in lines:
        t = BULLET_RE.sub("", l.text)
        t = re.sub(r"^[A-Za-z &/]{2,25}:\s*", "", t)
        for x in re.split(r"[,|;\u2022\u00b7]| {2,}", t):
            x = x.strip(" .-")
            if 1 < len(x) <= 30 and x not in out:
                out.append(x)
    return out[:30]


def build(p: Parsed) -> Dict:
    c = extract(p)
    _, body = detect_sections(p)

    # Experience entries = lines that carry a date range; following bullet-like lines belong to them
    exp: List[Dict] = []
    for l in body["experience"]:
        m = RANGE_RE.search(l.text)
        if m:
            title = RANGE_RE.sub("", l.text).strip(" -|,\u2022\u00b7")
            exp.append({"title": title or "(title not found)", "dates": m.group(0), "bullets": 0})
        elif exp and (BULLET_RE.match(l.text) or len(l.text.split()) >= 5):
            exp[-1]["bullets"] += 1
    exp = exp[:8]

    edu = [l.text[:90] for l in body["education"]
           if RANGE_RE.search(l.text) or any(re.search(rx, l.text.lower()) for _, _, rx in DEGREES)][:4]
    projects = [l.text[:70] for l in body["projects"]
                if not BULLET_RE.match(l.text) and 1 <= len(l.text.split()) <= 10][:5]
    listed = _skills(body["skills"])
    summary = " ".join(l.text for l in body["summary"])[:240]

    dates_found = bool(RANGE_RE.search("\n".join(pg["text"] for pg in p.pages)))
    checks = [("Name", c["name"], bool(c["name"])), ("Email", c["email"], bool(c["email"])),
              ("Phone", c["phone"], bool(c["phone"])),
              ("Education", c["degree"], bool(edu) or c["degree_level"] > 0),
              ("Skills", f"{len(listed)} listed" if listed else "", bool(listed)),
              ("Work / projects", f"{len(exp)} role(s), {len(projects)} project(s)", bool(exp or projects)),
              ("Dates", "range(s) parsed" if dates_found else "", dates_found)]
    fields = [{"label": a, "value": b, "ok": ok} for a, b, ok in checks]

    warnings: List[str] = []
    if not c["name"]:
        warnings.append("Name not detected: put your full name alone on the first line.")
    if body["experience"] and not exp:
        warnings.append("Experience has no readable date ranges, so the ATS cannot build a job timeline. "
                        "Write dates as 'Jan 2024 - Jun 2024'.")
    if exp and any(e["bullets"] == 0 for e in exp):
        warnings.append("A role has no bullet points under it, so no achievements were captured for it.")
    if not listed:
        warnings.append("No readable Skills section: skills may be ignored. Add a 'Skills' heading with comma-separated items.")
    if not edu and c["degree_level"] == 0:
        warnings.append("Education could not be recognized: use a standard line such as 'B.Tech Computer Science 2021 - 2025'.")

    return {
        "fields": fields,
        "experience": exp,
        "education": edu,
        "projects": projects,
        "skills": {"listed": listed, "recognized": c["skills"][:30]},
        "summary": summary,
        "years": c["experience_years"],
        "links": {"linkedin": c["linkedin"], "github": c["github"]},
        "quality": round(100 * sum(1 for f in fields if f["ok"]) / len(fields)),
        "warnings": warnings,
    }
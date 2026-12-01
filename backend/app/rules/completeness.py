"""Completeness checks: required sections, contact fields, summary length, date format, employment gaps."""
import re
from typing import Dict, List, Tuple

from ..parser import Parsed

PENALTY = {"high": 15, "medium": 8, "low": 4}

MONTHS = "jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec"
# Matches ranges like "Jan 2022 - Mar 2023", "01/2022 - Present", "2020 - 2022"
RANGE_RE = re.compile(
    rf"((?:{MONTHS})[a-z]*\.?\s+\d{{4}}|\d{{1,2}}/\d{{4}}|\d{{4}})\s*(?:-|–|—|to)\s*"
    rf"((?:{MONTHS})[a-z]*\.?\s+\d{{4}}|\d{{1,2}}/\d{{4}}|\d{{4}}|present|current|ongoing)",
    re.I,
)


def _issue(id: str, sev: str, msg: str, fix: str) -> Dict:
    return {"id": id, "sev": sev, "cat": "completeness", "msg": msg, "fix": fix, "box": None}


def _year(s: str) -> int:
    m = re.search(r"\d{4}", s)
    return int(m.group()) if m else 0


def _style(s: str) -> str:
    """Classify a date string so we can detect mixed formats."""
    if re.match(r"\d{1,2}/\d{4}", s):
        return "mm/yyyy"
    if re.match(r"\d{4}$", s.strip()):
        return "yyyy"
    return "month yyyy"


def check(p: Parsed, sections: Dict[str, bool], contact: Dict) -> Tuple[int, List[Dict]]:
    issues: List[Dict] = []
    full = "\n".join(pg["text"] for pg in p.pages)

    # 1. Required sections (contact counts as present if email/phone found)
    required = {"experience": "high", "education": "high", "skills": "high",
                "summary": "low", "projects": "medium", "certifications": "low"}
    for sec, sev in required.items():
        if not sections.get(sec):
            # Fresher without Experience is fine if Projects exists
            if sec == "experience" and sections.get("projects"):
                sev = "low"
            issues.append(_issue(f"cmp_{sec}", sev, f"'{sec.title()}' section not found.",
                                 f"Add a clearly labelled '{sec.title()}' heading (standard names work best)."))

    # 2. Contact fields
    if not contact.get("email"):
        issues.append(_issue("cmp_email", "high", "No email address found.", "Add a professional email at the top."))
    if not contact.get("phone"):
        issues.append(_issue("cmp_phone", "high", "No phone number found.", "Add a phone number at the top."))
    if not contact.get("linkedin"):
        issues.append(_issue("cmp_linkedin", "low", "No LinkedIn profile found.", "Add your LinkedIn URL."))

    # 3. Date format consistency + employment gaps
    ranges = RANGE_RE.findall(full)
    if ranges:
        styles = {_style(a) for a, _ in ranges} | {_style(b) for _, b in ranges if not re.match(r"present|current|ongoing", b, re.I)}
        if len(styles) > 1:
            issues.append(_issue("cmp_dates", "low", "Mixed date formats (e.g., 'Jan 2022' and '01/2022').",
                                 "Pick one format, such as 'Jan 2022', and use it everywhere."))

        # Gap check: sort ranges by start year, flag gaps of 1+ year between roles
        spans = sorted((_year(a), 2026 if re.match(r"present|current|ongoing", b, re.I) else _year(b)) for a, b in ranges)
        for (s1, e1), (s2, e2) in zip(spans, spans[1:]):
            if s2 - e1 > 1 and e1 and s2:
                issues.append(_issue("cmp_gap", "medium", f"Possible gap of {s2 - e1} years between {e1} and {s2}.",
                                     "Explain gaps briefly (study, freelance, upskilling) or fill with projects."))
                break
    elif sections.get("experience"):
        issues.append(_issue("cmp_nodates", "medium", "No date ranges found in Experience.",
                             "Add start and end dates for every role."))

    score = max(0, 100 - sum(PENALTY[i["sev"]] for i in issues))
    return score, issues
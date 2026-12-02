"""Extract candidate details (name, contacts, education, skills, years of experience) from a parsed resume.
Heuristics only: the name guess can be wrong, so the UI lets the recruiter correct it."""
import json
import re
from datetime import datetime
from pathlib import Path
from typing import Dict, List, Tuple

from .keywords import DATA, SYN, _present
from .parser import Parsed
from .sections import ALIASES, EMAIL, detect_sections

PHONE_RE = re.compile(r"(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3,5}\)?[\s-]?)?\d{3,5}[\s-]?\d{4,5}")
URL_RE = re.compile(r"(?:https?://)?(?:www\.)?(?:linkedin\.com/in/|github\.com/)[\w-]+/?", re.I)
LINKEDIN_RE = re.compile(r"(?:https?://)?(?:www\.)?linkedin\.com/in/[\w-]+", re.I)
GITHUB_RE = re.compile(r"(?:https?://)?(?:www\.)?github\.com/[\w-]+", re.I)
HEADINGS = {a for v in ALIASES.values() for a in v}

# Degree patterns, highest level first: (label, level, regex)
DEGREES = [
    ("PhD", 5, r"\bph\.?\s?d\b|\bdoctorate\b"),
    ("Master's", 4, r"\bm\.?\s?tech\b|\bm\.?\s?e\b\.?|\bmba\b|\bmca\b|\bm\.?\s?sc\b|\bmaster"),
    ("Bachelor's", 3, r"\bb\.?\s?tech\b|\bb\.?\s?e\b\.?|\bbca\b|\bb\.?\s?sc\b|\bb\.?\s?com\b|\bbba\b|\bbachelor"),
    ("Diploma", 2, r"\bdiploma\b|\bpolytechnic\b"),
    ("School", 1, r"\b12th\b|\b10th\b|\bssc\b|\bhsc\b|\bintermediate\b"),
]

MONTHS = {m: i + 1 for i, m in enumerate("jan feb mar apr may jun jul aug sep oct nov dec".split())}
M = "jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec"
DATE = rf"(?:(?:{M})[a-z]*\.?\s+\d{{4}}|\d{{1,2}}/\d{{4}}|\d{{4}})"
RANGE_RE = re.compile(rf"({DATE})\s*(?:-|\u2013|\u2014|to)\s*({DATE}|present|current|ongoing|till date)", re.I)
YEARS_RE = re.compile(r"(\d{1,2})\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:professional\s+)?experience", re.I)


def _load_known() -> List[str]:
    """All skill terms we know (packs + synonym keys), canonical form."""
    terms = set(SYN)
    for f in (DATA / "packs").glob("*.json"):
        d = json.loads(f.read_text(encoding="utf-8"))
        terms |= set(d["must"]) | set(d["nice"])
    return sorted(terms)


KNOWN = _load_known()


def full_text(p: Parsed) -> str:
    return "\n".join(pg["text"] for pg in p.pages)


def _name(p: Parsed) -> str:
    """First top-of-page-1 line that looks like a person's name after stripping contact tokens."""
    top = [l for l in p.lines if l.page == 0][:8]
    for l in top:
        t = EMAIL.sub(" ", l.text)
        t = URL_RE.sub(" ", t)
        t = PHONE_RE.sub(" ", t)
        t = re.sub(r"[|,\u2022\u00b7]+", " ", t).strip()
        words = t.split()
        # take leading alphabetic words (name usually comes first on the line)
        lead = []
        for w in words:
            if re.fullmatch(r"[A-Za-z][A-Za-z.'-]*", w):
                lead.append(w)
            else:
                break
        if 2 <= len(lead) <= 4 and " ".join(lead).lower() not in HEADINGS:
            return " ".join(w.capitalize() if w.isupper() else w for w in lead)
        if len(lead) == 1 and len(words) == 1 and len(lead[0]) > 2 and lead[0].lower() not in HEADINGS:
            return lead[0].capitalize()
    return ""


def _education(p: Parsed) -> Tuple[List[str], int, str]:
    """Return (education lines, highest level, highest degree label)."""
    _, body = detect_sections(p)
    pool = body["education"] or p.lines
    lines, best, label = [], 0, "Not found"
    for l in pool:
        low = l.text.lower()
        for name, lvl, rx in DEGREES:
            if re.search(rx, low):
                if len(lines) < 3:
                    lines.append(l.text[:100])
                if lvl > best:
                    best, label = lvl, name
                break
    return lines, best, label


def _to_month(s: str, end: bool, now: datetime) -> int:
    s = s.strip().lower()
    if s in ("present", "current", "ongoing", "till date"):
        return now.year * 12 + now.month
    m = re.match(rf"({M})[a-z]*\.?\s+(\d{{4}})", s)
    if m:
        return int(m.group(2)) * 12 + MONTHS[m.group(1)[:3]]
    m = re.match(r"(\d{1,2})/(\d{4})", s)
    if m:
        return int(m.group(2)) * 12 + int(m.group(1))
    y = int(re.search(r"\d{4}", s).group())
    return y * 12 + (12 if end else 1)  # bare year: start=Jan, end=Dec


def _experience_years(p: Parsed) -> float:
    """Union of date ranges inside the Experience section (overlaps are not double counted)."""
    now = datetime.now()
    _, body = detect_sections(p)
    text = "\n".join(l.text for l in body["experience"])
    spans = []
    for a, b in RANGE_RE.findall(text):
        s, e = _to_month(a, False, now), _to_month(b, True, now)
        if 0 < e - s < 12 * 40:
            spans.append((s, e))
    spans.sort()
    total, cur_s, cur_e = 0, None, None
    for s, e in spans:
        if cur_e is None or s > cur_e:
            if cur_e is not None:
                total += cur_e - cur_s
            cur_s, cur_e = s, e
        else:
            cur_e = max(cur_e, e)
    if cur_e is not None:
        total += cur_e - cur_s
    years = round(total / 12, 1)
    if years == 0:  # fallback: "3 years of experience" claimed in the text
        m = YEARS_RE.search(full_text(p))
        if m:
            years = float(m.group(1))
    return years


def extract(p: Parsed) -> Dict:
    """Return the candidate card used by the ranking table."""
    text = full_text(p)
    low = text.lower()
    edu_lines, level, degree = _education(p)
    email = EMAIL.search(text)
    phone = next((m.group().strip() for m in PHONE_RE.finditer(text) if len(re.sub(r"\D", "", m.group())) >= 10), "")
    li, gh = LINKEDIN_RE.search(text), GITHUB_RE.search(text)
    skills = [t for t in KNOWN if _present(t, low, [])]
    return {
        "name": _name(p),
        "email": email.group() if email else "",
        "phone": phone,
        "linkedin": li.group() if li else "",
        "github": gh.group() if gh else "",
        "degree": degree,
        "degree_level": level,
        "education": edu_lines,
        "experience_years": _experience_years(p),
        "skills": skills,
        "pages": p.page_count,
        "words": len(re.findall(r"\w+", text)),
    }
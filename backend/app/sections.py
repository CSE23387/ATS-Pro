"""Section + contact detection from parsed lines."""
import re
from typing import Dict, List, Tuple

from .parser import Parsed, Line

# Heading aliases -> canonical section name
ALIASES = {
    "contact": ["contact", "contact info", "personal details"],
    "summary": ["summary", "professional summary", "objective", "career objective", "profile", "about me"],
    "experience": ["experience", "work experience", "professional experience", "employment history",
                   "internships", "internship", "work history"],
    "education": ["education", "academic background", "academics", "qualifications", "academic qualifications"],
    "skills": ["skills", "technical skills", "key skills", "core competencies", "skills & tools", "tools"],
    "projects": ["projects", "academic projects", "personal projects", "key projects"],
    "certifications": ["certifications", "certificates", "licenses", "courses", "achievements & certifications"],
}
LOOKUP = {a: k for k, v in ALIASES.items() for a in v}

EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")
PHONE = re.compile(r"(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3,5}\)?[\s-]?)?\d{3,5}[\s-]?\d{4,5}")
LINKEDIN = re.compile(r"linkedin\.com/in/[\w-]+", re.I)
GITHUB = re.compile(r"github\.com/[\w-]+", re.I)


def _heading_key(text: str) -> str:
    """Return canonical section if the line looks like a heading, else ''."""
    t = re.sub(r"[^a-zA-Z&\s]", "", text).strip().lower()
    if len(t.split()) > 4:
        return ""
    return LOOKUP.get(t, "")


def detect_sections(p: Parsed) -> Tuple[Dict[str, bool], Dict[str, List[Line]]]:
    """Walk lines; a heading starts a new section and collects lines beneath it."""
    found = {k: False for k in ALIASES}
    body: Dict[str, List[Line]] = {k: [] for k in ALIASES}
    current = ""
    for ln in p.lines:
        key = _heading_key(ln.text)
        if key:
            found[key] = True
            current = key
            continue
        if current:
            body[current].append(ln)
    return found, body


def detect_contact(p: Parsed) -> Dict[str, object]:
    """Look for email/phone/LinkedIn/GitHub in the text and check they are clickable."""
    full = "\n".join(pg["text"] for pg in p.pages)
    links = [u.lower() for u in p.links]
    email = EMAIL.search(full)
    phone = PHONE.search(full)
    has_li = bool(LINKEDIN.search(full)) or any("linkedin.com" in u for u in links)
    has_gh = bool(GITHUB.search(full)) or any("github.com" in u for u in links)
    return {
        "email": bool(email),
        "phone": bool(phone),
        "linkedin": has_li,
        "github": has_gh,
        "email_clickable": any(u.startswith("mailto:") for u in links),
        "linkedin_clickable": any("linkedin.com" in u for u in links),
        "github_clickable": any("github.com" in u for u in links),
        # Contact info inside the top 8% of page 1 is usually a header (some ATS skip headers)
        "in_header": bool(p.lines and p.pages and EMAIL.search(
            " ".join(l.text for l in p.lines if l.page == 0 and l.y0 < 0.08 * p.pages[0]["h"]))),
    }
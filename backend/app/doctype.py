"""Resume gate: decides whether an uploaded file looks like a resume BEFORE any scoring.
Score 0-100 from explainable signals (contact, sections, dates, bullets, length, name), minus penalties
for assignment/report or letter wording."""
import re
from typing import Dict, List

from .candidate import RANGE_RE, _name, full_text
from .parser import Parsed
from .rules.impact import BULLET_RE, STRONG
from .sections import detect_contact, detect_sections

# Words typical of other document types (each distinct hit costs 8 points, max 30)
ACADEMIC = ["abstract", "introduction", "conclusion", "bibliography", "assignment", "submitted to", "submitted by",
            "question", "answer", "chapter", "table of contents", "lab report", "experiment",
            "in this report", "this assignment", "this paper"]
LETTER = ["dear sir", "dear madam", "dear hiring", "to whom it may concern", "sincerely", "yours faithfully",
          "yours sincerely"]

# Weight of each section for the "sections" signal (total 30)
SEC_PTS = {"experience": 8, "education": 8, "skills": 8, "projects": 3, "summary": 2, "certifications": 1}

RESUME_AT = 40      # at or above: treated as a resume
UNSURE_AT = 25      # between: ask the user to confirm


def _hits(text: str, words: List[str]) -> List[str]:
    return [w for w in words if re.search(rf"(?<![a-z]){re.escape(w)}(?![a-z])", text)]


def classify(p: Parsed) -> Dict:
    text = full_text(p)
    low = text.lower()
    contact = detect_contact(p)
    sections, _ = detect_sections(p)
    found: List[str] = []
    missing: List[str] = []

    # 1. Contact block (25)
    c = (12 if contact["email"] else 0) + (8 if contact["phone"] else 0) + (5 if contact["linkedin"] or contact["github"] else 0)
    (found if c >= 12 else missing).append("contact details (email / phone)")

    # 2. Resume section headings (30)
    s = sum(pts for k, pts in SEC_PTS.items() if sections.get(k))
    present = [k.title() for k in SEC_PTS if sections.get(k)]
    if present:
        found.append("sections: " + ", ".join(present))
    if not any(sections.get(k) for k in ("experience", "education", "skills")):
        missing.append("Experience / Education / Skills sections")

    # 3. Date ranges like "Jan 2022 - Mar 2023" (15)
    n_ranges = len(RANGE_RE.findall(text))
    d = 15 if n_ranges >= 2 else 8 if n_ranges == 1 else 0
    (found if d else missing).append("date ranges for roles or studies")

    # 4. Bullet-style achievement lines (10)
    n_bul = sum(1 for l in p.lines if BULLET_RE.match(l.text) or
                (len(l.text.split()) >= 5 and re.match(r"[A-Za-z]+", l.text) and l.text.split()[0].lower() in STRONG))
    b = 10 if n_bul >= 3 else 5 if n_bul >= 1 else 0
    (found if b else missing).append("bullet points")

    # 5. Length typical of a resume (10)
    words = len(re.findall(r"\w+", text))
    ln = 10 if p.page_count <= 2 and 60 <= words <= 1100 else 5 if p.page_count <= 3 and 40 <= words <= 1500 else 0
    if not ln:
        missing.append(f"resume-like length ({p.page_count} page(s), {words} words)")

    # 6. A person's name at the top (10)
    nm = 10 if _name(p) else 0
    if nm:
        found.append("a name at the top")

    score = c + s + d + b + ln + nm

    # Penalties
    ac, lt = _hits(low, ACADEMIC), _hits(low, LETTER)
    score -= min(30, 8 * len(ac)) + min(16, 8 * len(lt))
    dense = sum(1 for l in p.lines if len(l.text.split()) > 30)
    if p.lines and dense / len(p.lines) > 0.25:
        score -= 10
        missing.append("short, scannable lines (text is in long paragraphs)")
    score = max(0, min(100, score))

    if score >= RESUME_AT:
        level, label = "resume", "Resume"
    else:
        level = "uncertain" if score >= UNSURE_AT else "not_resume"
        label = ("Academic document (assignment / report)" if len(ac) >= 2 else
                 "Letter (e.g. cover letter)" if len(lt) >= 1 else "Other document")

    if level == "resume":
        msg = "This looks like a resume."
    else:
        why = "; ".join(missing[:3]) or "few resume features"
        extra = f" Wording typical of a {label.lower()} was found." if (ac or lt) else ""
        msg = (f"This does not look like a resume (confidence {score}%). Missing: {why}.{extra}" if level == "not_resume"
               else f"This might not be a resume (confidence {score}%). Missing: {why}.")

    return {"is_resume": level == "resume", "level": level, "confidence": score, "type": label,
            "found": found, "missing": missing, "markers": (ac + lt)[:6], "message": msg}
"""ATS formatting checks: columns, tables, images, fonts, page count, header contact, links.
Each rule returns Issue dicts; the score starts at 100 and loses points per issue."""
from collections import Counter
from typing import Dict, List, Tuple

from ..parser import Parsed

PENALTY = {"high": 15, "medium": 8, "low": 4}


def _issue(id: str, sev: str, msg: str, fix: str, box=None) -> Dict:
    return {"id": id, "sev": sev, "cat": "formatting", "msg": msg, "fix": fix, "box": box}


def _box(l) -> Dict:
    return {"page": l.page, "x0": l.x0, "y0": l.y0, "x1": l.x1, "y1": l.y1}


def _multi_column(p: Parsed) -> bool:
    """Heuristic: on a page, many lines start in the left half AND many in the right half,
    with a clear empty gutter in the middle."""
    for i, pg in enumerate(p.pages):
        mid, w = pg["w"] / 2, pg["w"]
        ls = [l for l in p.lines if l.page == i and len(l.text) > 3]
        if len(ls) < 10:
            continue
        left = [l for l in ls if l.x1 < mid + 0.05 * w]
        right = [l for l in ls if l.x0 > mid - 0.05 * w]
        crossing = [l for l in ls if l.x0 < mid - 0.05 * w and l.x1 > mid + 0.05 * w]
        if len(left) >= 6 and len(right) >= 6 and len(crossing) <= 0.2 * len(ls):
            return True
    return False


def check(p: Parsed, contact: Dict) -> Tuple[int, List[Dict]]:
    issues: List[Dict] = []

    # 1. Page count
    if p.page_count > 2:
        issues.append(_issue("fmt_pages", "medium", f"Resume is {p.page_count} pages long.",
                             "Trim to 1 page (fresher) or 2 pages (experienced)."))

    # 2. Multi-column layout
    if _multi_column(p):
        issues.append(_issue("fmt_columns", "high", "Multi-column layout detected; ATS may read lines in the wrong order.",
                             "Use a single-column layout with standard section headings."))

    # 3. Tables
    if p.table_count:
        issues.append(_issue("fmt_tables", "high", f"{p.table_count} table(s) detected; many ATS parsers scramble table text.",
                             "Replace tables with simple bullet lists or plain lines."))

    # 4. Images / graphics
    if p.image_count:
        issues.append(_issue("fmt_images", "medium", f"{p.image_count} image(s)/graphic(s) found; ATS cannot read them.",
                             "Remove photos, logos, skill bars and icons."))

    # 5. Font count
    families = {f.split("-")[0].replace(",", "") for f in p.fonts}
    if len(families) > 3:
        issues.append(_issue("fmt_fonts", "low", f"{len(families)} different font families used.",
                             "Stick to 1 or 2 fonts (e.g., Calibri, Arial)."))

    # 6. Font size (body text should be 10-12 pt)
    if p.sizes:
        body = Counter(p.sizes).most_common(1)[0][0]
        if body < 10 or body > 12:
            issues.append(_issue("fmt_size", "medium", f"Body font size is about {body} pt.",
                                 "Use 10-12 pt for body text and up to 16 pt for headings."))

    # 7. Contact info only in header area
    if contact.get("in_header"):
        issues.append(_issue("fmt_header", "medium", "Contact details sit in the page header zone; some ATS skip headers/footers.",
                             "Place email and phone in the main body at the top."))

    # 8. Clickable links
    for key, label in (("email", "Email"), ("linkedin", "LinkedIn"), ("github", "GitHub")):
        if contact.get(key) and not contact.get(f"{key}_clickable"):
            issues.append(_issue(f"fmt_link_{key}", "low", f"{label} is present but not a clickable link.",
                                 f"Hyperlink your {label} (mailto: / full URL)."))

    # 9. Unusual bullet symbols (non-standard glyphs break parsing)
    odd = [l for l in p.lines if l.text[:1] in "❖➢➤✔✓★☛►◆■□"]
    if odd:
        issues.append(_issue("fmt_bullets", "low", "Decorative bullet symbols found.",
                             "Use standard round bullets (•) or hyphens.", _box(odd[0])))

    score = max(0, 100 - sum(PENALTY[i["sev"]] for i in issues))
    return score, issues
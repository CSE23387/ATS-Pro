"""Transparent candidate ranking. Uses only job-related signals (never name, age, gender or college).
Score = weighted blend of keyword fit, experience fit, impact and resume quality."""
from dataclasses import dataclass, field
from typing import Dict, List

from . import keywords as kw
from .candidate import extract, full_text
from .parser import Parsed
from .rules import completeness, formatting, impact, readability
from .sections import detect_contact, detect_sections

# Base weights (experience weight is dropped and the rest renormalized when no minimum is set)
WEIGHTS = {"keywords": 0.50, "experience": 0.20, "impact": 0.15, "quality": 0.15}
DEGREE_LEVEL = {"any": 0, "school": 1, "diploma": 2, "bachelor": 3, "master": 4, "phd": 5}
DEGREE_NAME = {v: k.title() for k, v in DEGREE_LEVEL.items()}


@dataclass
class Rules:
    """The company's job rules."""
    jd: str = ""
    job_title: str = ""
    must_skills: List[str] = field(default_factory=list)  # hard requirements
    min_years: float = 0.0
    min_degree: str = "any"                               # any|diploma|bachelor|master|phd
    strict: bool = True                                   # True: ineligible candidates cannot be selected


def prepare(rules: Rules) -> Dict:
    """Build the keyword lists ONCE per batch (JD parsing is the slow part)."""
    jd_used = bool(rules.jd and rules.jd.strip())
    must, nice = kw.jd_terms(rules.jd) if jd_used else kw.load_pack(rules.job_title)
    if jd_used and not must and not nice:
        jd_used = False
        must, nice = kw.load_pack(rules.job_title)
    required = [kw.canonical(s) for s in rules.must_skills if s.strip()]
    must = list(dict.fromkeys([kw.canonical(t) for t in must] + required))  # required skills also count as must
    nice = [kw.canonical(t) for t in nice if kw.canonical(t) not in must]
    return {"must": must, "nice": nice, "required": required, "jd_used": jd_used}


def _keyword_part(text: str, prep: Dict) -> Dict:
    low = kw._norm(text)
    words = list(set(low.split()))
    got = total = 0.0
    matched, missing = [], []
    for lst, w in ((prep["must"], 2.0), (prep["nice"], 1.0)):
        for t in lst:
            ok = kw._present(t, low, words)
            total += w
            if ok:
                got += w
                matched.append(t)
            elif w == 2.0:
                missing.append(t)
    return {"score": round(100 * got / total) if total else 0, "matched": matched, "missing": missing,
            "present": lambda t: kw._present(kw.canonical(t), low, words)}


def evaluate(p: Parsed, prep: Dict, rules: Rules) -> Dict:
    """Score ONE parsed resume against the job rules. Returns a result dict for the ranking table."""
    text = full_text(p)
    cand = extract(p)
    sections, _ = detect_sections(p)
    contact = detect_contact(p)

    k = _keyword_part(text, prep)
    imp, _ = impact.check(p)
    fmt, _ = formatting.check(p, contact)
    cmp_, _ = completeness.check(p, sections, contact)
    rd, _ = readability.check(p)
    quality = round((fmt + cmp_ + rd) / 3)

    # Experience fit: years / required years (capped at 100). No minimum -> not scored.
    use_exp = rules.min_years > 0
    exp = min(100, round(100 * cand["experience_years"] / rules.min_years)) if use_exp else 0

    w = dict(WEIGHTS)
    if not use_exp:
        w.pop("experience")
    norm = sum(w.values())
    parts = {"keywords": k["score"], "experience": exp, "impact": imp, "quality": quality}
    score = round(sum(parts[n] * wt for n, wt in w.items()) / norm)

    # Hard rules -> eligibility with plain-language reasons
    reasons: List[str] = []
    lacking = [s for s in prep["required"] if not k["present"](s)]
    if lacking:
        reasons.append("Missing required skill(s): " + ", ".join(lacking))
    if use_exp and cand["experience_years"] < rules.min_years:
        reasons.append(f"Experience {cand['experience_years']} yrs is below {rules.min_years:g} yrs required")
    need = DEGREE_LEVEL.get(rules.min_degree, 0)
    if need and cand["degree_level"] < need:
        reasons.append(f"Degree ({cand['degree']}) is below {DEGREE_NAME[need]} required")

    return {
        "candidate": cand,
        "score": score,
        "breakdown": {n: {"score": parts[n], "weight": round(100 * wt / norm)} for n, wt in w.items()},
        "eligible": not reasons,
        "reasons": reasons,
        "matched": k["matched"][:10],
        "missing": k["missing"][:10],
    }


def rank(results: List[Dict], top_n: int, strict: bool = True) -> List[Dict]:
    """Sort best first, number the rows and mark the Top-N as selected."""
    if strict:
        ordered = sorted(results, key=lambda r: (not r["eligible"], -r["score"], -r["breakdown"]["keywords"]["score"]))
    else:
        ordered = sorted(results, key=lambda r: (-r["score"], -r["breakdown"]["keywords"]["score"]))
    for i, r in enumerate(ordered, 1):
        r["rank"] = i
        r["selected"] = i <= top_n and (r["eligible"] or not strict)
    return ordered
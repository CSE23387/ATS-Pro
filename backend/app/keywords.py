"""Keyword matching: JD terms or role pack, synonyms, fuzzy match (RapidFuzz), spaCy noun phrases."""
import json
import re
from collections import Counter
from pathlib import Path
from typing import Dict, List, Tuple

from rapidfuzz import fuzz

DATA = Path(__file__).parent / "data"
SYN: Dict[str, List[str]] = json.loads((DATA / "synonyms.json").read_text(encoding="utf-8"))

# Reverse map: alias -> canonical term
ALIAS = {a: k for k, v in SYN.items() for a in v}

# Job title keywords -> pack file name
TITLE_MAP = {
    "software": "software", "developer": "software", "web": "software", "full stack": "software",
    "data": "data_ai", "machine learning": "data_ai", "ai": "data_ai", "analyst": "data_ai",
    "mechanical": "mechanical", "cad": "mechanical",
    "civil": "civil", "structural": "civil",
    "electrical": "electrical", "electronics": "electrical", "embedded": "electrical",
    "hr": "hr", "human resources": "hr", "recruiter": "hr",
    "marketing": "marketing", "seo": "marketing", "digital": "marketing",
}

_nlp = None


def _get_nlp():
    """Load spaCy once (lazy). Returns None if the model is missing."""
    global _nlp
    if _nlp is None:
        try:
            import spacy
            _nlp = spacy.load("en_core_web_sm", disable=["ner"])
        except Exception:
            _nlp = False
    return _nlp or None


def _norm(text: str) -> str:
    return re.sub(r"[^a-z0-9+#./& -]", " ", text.lower())


def canonical(term: str) -> str:
    t = term.lower().strip()
    return ALIAS.get(t, t)


def load_pack(job_title: str) -> Tuple[List[str], List[str]]:
    """Pick a role pack from the job title (default: software)."""
    title = (job_title or "").lower()
    name = "software"
    for key, pack in TITLE_MAP.items():
        if key in title:
            name = pack
            break
    data = json.loads((DATA / "packs" / f"{name}.json").read_text(encoding="utf-8"))
    return data["must"], data["nice"]


def jd_terms(jd: str) -> Tuple[List[str], List[str]]:
    """Extract JD terms: known skills (synonyms/packs) + frequent noun phrases.
    Terms repeated 2+ times in the JD are 'must', the rest 'nice'."""
    text = _norm(jd)
    known = set(SYN) | set(ALIAS)
    for f in (DATA / "packs").glob("*.json"):
        d = json.loads(f.read_text(encoding="utf-8"))
        known |= set(d["must"]) | set(d["nice"])

    counts: Counter = Counter()
    for k in known:
        n = len(re.findall(rf"(?<![a-z0-9]){re.escape(k)}(?![a-z0-9])", text))
        if n:
            counts[canonical(k)] += n

    nlp = _get_nlp()
    if nlp:
        for chunk in nlp(jd[:6000]).noun_chunks:
            c = " ".join(t.lemma_.lower() for t in chunk if not t.is_stop and t.is_alpha)
            if 3 <= len(c) <= 30:
                counts[canonical(c)] += 1

    ranked = [t for t, _ in counts.most_common(25)]
    must = [t for t in ranked if counts[t] >= 2][:12]
    nice = [t for t in ranked if t not in must][:10]
    return must, nice


def _present(term: str, text: str, words: List[str]) -> bool:
    """True if term (or any alias) appears exactly, or fuzzily for single words."""
    forms = [term] + SYN.get(term, [])
    for f in forms:
        if re.search(rf"(?<![a-z0-9]){re.escape(f)}(?![a-z0-9])", text):
            return True
    if " " not in term and len(term) > 4:  # fuzzy only for single, longer words (typos)
        return any(fuzz.ratio(term, w) >= 90 for w in words)
    return False


def match_keywords(resume_text: str, jd: str = "", job_title: str = "") -> Tuple[Dict, int]:
    """Return (keywords block for API, score 0-100). Must terms weigh 2x nice."""
    jd_used = bool(jd and jd.strip())
    must, nice = jd_terms(jd) if jd_used else load_pack(job_title)
    if jd_used and not must and not nice:  # JD had nothing usable -> fall back to pack
        jd_used = False
        must, nice = load_pack(job_title)

    text = _norm(resume_text)
    words = list(set(text.split()))
    terms, got, total = [], 0.0, 0.0
    for tier, lst, w in (("must", must, 2.0), ("nice", nice, 1.0)):
        for t in lst:
            ok = _present(canonical(t), text, words)
            terms.append({"term": t, "tier": tier, "matched": ok})
            total += w
            got += w if ok else 0
    score = round(100 * got / total) if total else 0
    return {"jd_used": jd_used, "terms": terms}, score
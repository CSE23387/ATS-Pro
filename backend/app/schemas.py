"""Pydantic models = the fixed API contract for POST /api/analyze."""
from typing import Dict, List, Optional
from pydantic import BaseModel


class Box(BaseModel):
    """Highlight rectangle on a page (PDF points; origin top-left)."""
    page: int
    x0: float
    y0: float
    x1: float
    y1: float


class Issue(BaseModel):
    id: str
    sev: str            # "high" | "medium" | "low"
    cat: str            # keywords | impact | formatting | completeness | readability
    msg: str            # what is wrong
    fix: str            # how to fix it
    box: Optional[Box] = None


class KeywordTerm(BaseModel):
    term: str
    tier: str           # "must" | "nice"
    matched: bool


class Keywords(BaseModel):
    jd_used: bool
    terms: List[KeywordTerm]


class Scores(BaseModel):
    keywords: int
    impact: int
    formatting: int
    completeness: int
    readability: int


class PageInfo(BaseModel):
    w: float
    h: float
    img: str            # base64 PNG data URL (page preview)
    text: str           # plain text of the page (ATS view)


class AnalyzeResponse(BaseModel):
    overall: int
    band: str
    scores: Scores
    issues: List[Issue]
    keywords: Keywords
    sections: Dict[str, bool]
    contact: Dict[str, object]
    stats: Dict[str, object]
    pages: List[PageInfo]
    tier: str = "free"
    doc: Optional[Dict[str, object]] = None        # resume-gate result (confidence, type, reasons)
    ats_view: Optional[Dict[str, object]] = None   # what an ATS parser extracted (simulator)
    tailor: Optional[Dict[str, object]] = None     # ranked edits with estimated gain
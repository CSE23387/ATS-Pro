"""FastAPI entry point: analysis, resume gate, ATS simulator, tailoring plan, auth, tiers,
rate limiting, optional local rewrite and Talent Screening (bulk ranking). Nothing is stored."""
from typing import List, Optional

from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address
from sqlalchemy.orm import Session

from . import ats_view, ranking, tailor
from . import rewrite as rw
from .auth import current_user_optional
from .auth import router as auth_router
from .db import Scan, User, get_db, init_db
from .doctype import classify
from .docx_parser import is_docx, parse_docx
from .parser import MAX_BYTES, PDFError, parse_pdf
from .routes_extra import router as extra_router
from .schemas import AnalyzeResponse
from .scoring import run_analysis
from .tiers import consume, usage
from .whatif import score_bullet

app = FastAPI(title="ATS Pro", version="2.0.0")

# Rate limit by client IP (in-memory counters, nothing stored)
limiter = Limiter(key_func=get_remote_address)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Allow the Vite dev server (React) to call this API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

init_db()  # creates ats.db tables on first run
app.include_router(auth_router)
app.include_router(extra_router)


@app.get("/api/health")
def health() -> dict:
    """Simple check that the server is alive."""
    return {"status": "ok", "version": app.version}


@app.post("/api/analyze", response_model=AnalyzeResponse)
@limiter.limit("10/minute")
async def analyze(
    request: Request,
    file: UploadFile = File(...),
    jd: Optional[str] = Form(""),
    job_title: Optional[str] = Form(""),
    force: bool = Form(False),  # "Analyze anyway" for files that do not look like resumes
    user: Optional[User] = Depends(current_user_optional),
    db: Session = Depends(get_db),
) -> dict:
    """Parse and score in memory. Logged-in users are metered and get a history row (scores only)."""
    data = await file.read(MAX_BYTES + 1)
    try:
        parsed = parse_docx(data) if is_docx(data) else parse_pdf(data)
    except PDFError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception:
        raise HTTPException(status_code=500, detail="Unexpected error while reading the file.")

    # Resume gate: checked BEFORE metering, so a rejected file does not use up a free scan
    doc = classify(parsed)
    if not doc["is_resume"] and not force:
        raise HTTPException(status_code=422, detail={"code": "not_resume", **doc})

    if user:
        consume(user, db)  # raises 402 when the quota is used up

    result = run_analysis(parsed, jd or "", job_title or "")
    result["doc"] = doc
    result["ats_view"] = ats_view.build(parsed)
    result["tailor"] = tailor.build(result)

    if user:
        s = result["scores"]
        db.add(
            Scan(
                user_id=user.id,
                filename=(file.filename or "")[:80],
                job_title=(job_title or "")[:60],
                overall=result["overall"],
                band=result["band"],
                issue_count=len(result["issues"]),
                **s,
            )
        )
        db.commit()
        result["tier"] = user.tier
    return result


@app.get("/api/usage")
def get_usage(user: Optional[User] = Depends(current_user_optional)) -> dict:
    """Scan meter for the header badge (guests: unlimited demo mode)."""
    return usage(user) if user else {"tier": "guest", "used": 0, "limit": 0, "remaining": -1}


class WhatIfIn(BaseModel):
    text: str


@app.post("/api/whatif")
@limiter.limit("60/minute")
def whatif(request: Request, body: WhatIfIn) -> dict:
    """Live-score a single edited bullet (text only, nothing stored)."""
    return score_bullet(body.text[:600])


@app.get("/api/rewrite/status")
def rewrite_status() -> dict:
    return {"enabled": rw.ENABLED}


@app.post("/api/rewrite")
@limiter.limit("10/minute")
def rewrite_bullet(request: Request, body: WhatIfIn) -> dict:
    """Local-model rewrite of one bullet (text only, nothing stored)."""
    return {"text": rw.rewrite(body.text[:600])}


# ------------------------------------------------------------------ Talent Screening (bulk ranking)
@app.post("/api/rank/score")
@limiter.limit("120/minute")
def rank_score(
    request: Request,
    files: List[UploadFile] = File(...),
    jd: str = Form(""),
    job_title: str = Form(""),
    must_skills: str = Form(""),  # comma separated, for example "python, sql"
    min_years: float = Form(0),
    min_degree: str = Form("any"),  # any | diploma | bachelor | master | phd
) -> dict:
    """Score one batch (max 15 files) against the job rules. Fast mode: no page images. Nothing stored."""
    if len(files) > 15:
        raise HTTPException(status_code=400, detail="Send at most 15 files per batch.")

    rules = ranking.Rules(
        jd=jd[:20000],
        job_title=job_title[:80],
        min_years=max(0.0, min(min_years, 40.0)),
        must_skills=[s.strip() for s in must_skills.split(",") if s.strip()][:15],
        min_degree=min_degree,
    )
    prep = ranking.prepare(rules)  # job keywords are built once per batch

    out = []
    for f in files:
        name = (f.filename or "file")[:200]
        try:
            data = f.file.read(MAX_BYTES + 1)
            parsed = parse_docx(data, False) if is_docx(data) else parse_pdf(data, False)
            dt = classify(parsed)
            if dt["level"] == "not_resume":  # skip assignments, letters, notes
                out.append({"file": name, "error": f"Skipped: looks like {dt['type']} (confidence {dt['confidence']}%)"})
                continue
            r = ranking.evaluate(parsed, prep, rules)
            r["doc"] = {"level": dt["level"], "confidence": dt["confidence"], "type": dt["type"]}
            r["file"] = name
            out.append(r)
        except PDFError as e:
            out.append({"file": name, "error": str(e)})
        except Exception:
            out.append({"file": name, "error": "Could not process this file."})
    return {"results": out, "jd_used": prep["jd_used"]}


class FinalizeIn(BaseModel):
    results: List[dict]
    top_n: int = 10
    strict: bool = True


@app.post("/api/rank/finalize")
@limiter.limit("60/minute")
def rank_finalize(request: Request, body: FinalizeIn) -> dict:
    """Sort all scored candidates and mark the Top-N. Receives scores only (no resumes)."""
    if len(body.results) > 1000:
        raise HTTPException(status_code=400, detail="At most 1000 resumes can be ranked at once.")
    good = [r for r in body.results if "error" not in r]
    bad = [r for r in body.results if "error" in r]
    ranked = ranking.rank(good, max(1, min(body.top_n, 1000)), body.strict)
    return {
        "ranked": ranked,
        "failed": bad,
        "summary": {
            "total": len(body.results),
            "ranked": len(ranked),
            "failed": len(bad),
            "eligible": sum(r["eligible"] for r in ranked),
            "selected": sum(r["selected"] for r in ranked),
        },
    }
"""FastAPI entry point. v1: /api/health and /api/analyze (in-memory, nothing stored)."""
from typing import Optional

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from .auth import router as auth_router
from .db import init_db
from .docx_parser import is_docx, parse_docx
from .parser import MAX_BYTES, PDFError, parse_pdf
from .schemas import AnalyzeResponse
from .scoring import run_analysis
from .whatif import score_bullet

app = FastAPI(title="Resume ATS Checker", version="1.0.0")

# Allow the Vite dev server (React) to call this API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

init_db()  # creates ats.db tables on first run
app.include_router(auth_router)


@app.get("/api/health")
def health() -> dict:
    """Simple check that the server is alive."""
    return {"status": "ok", "version": app.version}


@app.post("/api/analyze", response_model=AnalyzeResponse)
async def analyze(
    file: UploadFile = File(...),
    jd: Optional[str] = Form(""),
    job_title: Optional[str] = Form(""),
) -> dict:
    """Read the upload into memory, parse, score, return JSON. No disk writes."""
    data = await file.read(MAX_BYTES + 1)  # read at most 5 MB + 1 byte
    try:
        parsed = parse_docx(data) if is_docx(data) else parse_pdf(data)
    except PDFError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception:
        raise HTTPException(status_code=500, detail="Unexpected error while reading the PDF.")
    return run_analysis(parsed, jd or "", job_title or "")


class WhatIfIn(BaseModel):
    text: str


@app.post("/api/whatif")
def whatif(body: WhatIfIn) -> dict:
    """Live-score a single edited bullet (text only, nothing stored)."""
    return score_bullet(body.text[:600])
"""Core tests: validation, keywords, What-If, scoring bands, and the API using PDFs built in memory."""
import io

import pytest
from fastapi.testclient import TestClient
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

from app.keywords import match_keywords
from app.main import app
from app.parser import PDFError, validate
from app.scoring import band, overall
from app.whatif import score_bullet

client = TestClient(app)


def make_pdf(lines) -> bytes:
    """Build a simple text PDF in memory from a list of lines."""
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    y = 800
    for ln in lines:
        c.setFont("Helvetica", 11)
        c.drawString(50, y, ln)
        y -= 18
    c.save()
    return buf.getvalue()


GOOD = [
    "Jane Doe  jane@example.com  +91 98765 43210  linkedin.com/in/janedoe",
    "Summary", "Software engineer who builds reliable web services and data pipelines.",
    "Experience", "Software Intern  Jan 2024 - Jun 2024",
    "\u2022 Built a REST API in Python serving 10k users, cutting latency by 40% across services",
    "\u2022 Optimized SQL queries and reduced report time by 60% for the analytics team in two weeks",
    "\u2022 Deployed React dashboards with Git workflows and unit testing, improving release speed by 30%",
    "Education", "B.Tech Computer Science  2021 - 2025",
    "Skills", "Python, Java, JavaScript, SQL, Git, React, Node.js, Linux, HTML, CSS",
    "Projects", "\u2022 Developed a resume checker using FastAPI and React with 95% test coverage on rules",
]
WEAK = [
    "John Smith",
    "Experience", "\u2022 Responsible for managing the database",
    "\u2022 Worked on various tasks and helped with things in the team",
    "Education", "B.Tech  2021 - 2025",
] + ["Hard working team player who is a quick learner and good with people."] * 3


# ---------- validation ----------
def test_validate_rejects_non_pdf():
    with pytest.raises(PDFError):
        validate(b"hello, I am not a pdf")


def test_validate_rejects_empty_and_huge():
    with pytest.raises(PDFError):
        validate(b"")
    with pytest.raises(PDFError):
        validate(b"%PDF-" + b"0" * (5 * 1024 * 1024 + 1))


# ---------- keywords ----------
def test_keywords_alias_match():
    block, score = match_keywords("I know JS, Python, SQL and git", "", "software")
    js = next(t for t in block["terms"] if t["term"] == "javascript")
    assert js["matched"] and score > 0


def test_keywords_jd_mode():
    block, _ = match_keywords("Python and Docker", "We need Python, Docker, Python and Docker experience.", "")
    assert block["jd_used"] is True


# ---------- what-if ----------
def test_whatif_strong_and_weak():
    strong = score_bullet("Built a REST API serving 10k users, cutting latency by 40% across three services for the platform team")
    weak = score_bullet("Responsible for managing the database")
    assert strong["score"] == 100
    assert weak["score"] < 40


# ---------- scoring ----------
def test_bands():
    assert [band(s) for s in (10, 50, 75, 90)] == ["Needs Work", "Fair", "Strong", "ATS-Ready"]


def test_overall_weights():
    assert overall({"keywords": 100, "impact": 100, "formatting": 100, "completeness": 100, "readability": 100}) == 100


# ---------- API ----------
def test_health():
    assert client.get("/api/health").json()["status"] == "ok"


def test_analyze_rejects_fake_pdf():
    r = client.post("/api/analyze", files={"file": ("x.pdf", b"not a pdf", "application/pdf")})
    assert r.status_code == 400


def test_good_resume_beats_weak_resume():
    def run(lines):
        r = client.post("/api/analyze", files={"file": ("r.pdf", make_pdf(lines), "application/pdf")},
                        data={"job_title": "software"})
        assert r.status_code == 200, r.text
        return r.json()

    good, weak = run(GOOD), run(WEAK)
    assert good["overall"] > weak["overall"]
    assert set(good["scores"]) == {"keywords", "impact", "formatting", "completeness", "readability"}
    assert good["sections"]["experience"] and good["contact"]["email"]
    assert len(weak["issues"]) > len(good["issues"])
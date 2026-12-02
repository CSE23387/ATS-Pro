"""Tests for recruiter mode: candidate extraction, eligibility rules, ranking order and the batch API."""
import io

from fastapi.testclient import TestClient

from app import ranking
from app.candidate import extract
from app.main import app
from app.parser import parse_pdf
from test_core import GOOD, WEAK, make_pdf  # reuse the in-memory PDF builder and sample resumes

client = TestClient(app)


def parsed(lines):
    return parse_pdf(make_pdf(lines), render=False)


def evaluate(lines, **rule_args):
    rules = ranking.Rules(job_title="software", **rule_args)
    return ranking.evaluate(parsed(lines), ranking.prepare(rules), rules)


# ---------- candidate extraction ----------
def test_extract_details():
    c = extract(parsed(GOOD))
    assert c["name"] == "Jane Doe"
    assert c["email"] == "jane@example.com"
    assert c["phone"] != ""
    assert c["degree"] == "Bachelor's"
    assert "python" in c["skills"] and "sql" in c["skills"]


def test_experience_years_from_date_range():
    c = extract(parsed(GOOD))          # Jan 2024 - Jun 2024 = 5 months
    assert 0.3 <= c["experience_years"] <= 0.5


def test_fast_mode_has_no_page_image():
    assert parsed(GOOD).pages[0]["img"] == ""


# ---------- eligibility rules ----------
def test_required_skills_decide_eligibility():
    good = evaluate(GOOD, must_skills=["python", "sql"])
    weak = evaluate(WEAK, must_skills=["python", "sql"])
    assert good["eligible"] is True
    assert weak["eligible"] is False
    assert any("Missing required skill" in r for r in weak["reasons"])


def test_min_years_and_degree_rules():
    r = evaluate(GOOD, min_years=2, min_degree="master")
    assert r["eligible"] is False
    assert any("Experience" in x for x in r["reasons"])
    assert any("Degree" in x for x in r["reasons"])


def test_no_minimum_years_drops_experience_weight():
    r = evaluate(GOOD)
    assert "experience" not in r["breakdown"]
    assert 98 <= sum(v["weight"] for v in r["breakdown"].values()) <= 102


# ---------- ranking ----------
def test_ranking_order_and_top_n():
    rules = ranking.Rules(job_title="software", must_skills=["python", "sql"])
    prep = ranking.prepare(rules)
    rows = []
    for name, lines in (("weak.pdf", WEAK), ("good.pdf", GOOD)):
        r = ranking.evaluate(parsed(lines), prep, rules)
        r["file"] = name
        rows.append(r)
    out = ranking.rank(rows, 1, strict=True)
    assert out[0]["file"] == "good.pdf" and out[0]["rank"] == 1
    assert out[0]["selected"] is True and out[1]["selected"] is False


def test_strict_off_allows_ineligible_selection():
    rules = ranking.Rules(job_title="software", must_skills=["python", "sql"])
    prep = ranking.prepare(rules)
    rows = [dict(ranking.evaluate(parsed(L), prep, rules), file=n) for n, L in (("a", GOOD), ("b", WEAK))]
    assert sum(r["selected"] for r in ranking.rank(rows, 2, strict=False)) == 2
    assert sum(r["selected"] for r in ranking.rank(rows, 2, strict=True)) == 1


# ---------- API ----------
def pdf_part(name, lines):
    return ("files", (name, make_pdf(lines), "application/pdf"))


def test_batch_score_and_finalize_api():
    files = [pdf_part("good.pdf", GOOD), pdf_part("weak.pdf", WEAK),
             ("files", ("fake.pdf", io.BytesIO(b"not a pdf"), "application/pdf"))]
    r = client.post("/api/rank/score", files=files,
                    data={"job_title": "software", "must_skills": "python, sql", "min_years": "0", "min_degree": "any"})
    assert r.status_code == 200, r.text
    results = r.json()["results"]
    assert len(results) == 3
    assert any(x.get("error") for x in results)          # the fake file fails alone, batch continues

    f = client.post("/api/rank/finalize", json={"results": results, "top_n": 1, "strict": True})
    assert f.status_code == 200, f.text
    body = f.json()
    assert body["summary"]["total"] == 3 and body["summary"]["failed"] == 1
    assert body["summary"]["selected"] == 1
    assert body["ranked"][0]["candidate"]["email"] == "jane@example.com"


def test_batch_limit_is_15_files():
    files = [pdf_part(f"r{i}.pdf", GOOD) for i in range(16)]
    r = client.post("/api/rank/score", files=files, data={"job_title": "software"})
    assert r.status_code == 400
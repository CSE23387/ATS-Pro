"""Tailoring plan tests: items exist, are sorted by gain, and the projection never exceeds 100."""
from fastapi.testclient import TestClient

from app.main import app
from test_core import WEAK, make_pdf

client = TestClient(app)


def test_plan_is_ranked_and_bounded():
    r = client.post("/api/analyze", files={"file": ("w.pdf", make_pdf(WEAK), "application/pdf")},
                    data={"job_title": "software"})
    assert r.status_code == 200, r.text
    plan = r.json()["tailor"]
    gains = [x["gain"] for x in plan["items"]]
    assert plan["items"] and gains == sorted(gains, reverse=True)
    assert plan["items"][0]["rank"] == 1
    assert plan["current"] <= plan["potential_top5"] <= 100
    assert any(x["cat"] == "keywords" for x in plan["items"])      # missing skills become edits
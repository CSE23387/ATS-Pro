"""ATS simulator tests: a good resume is parsed richly, a weak one shows gaps and warnings."""
from app import ats_view
from app.parser import parse_pdf
from test_core import GOOD, WEAK, make_pdf


def view(lines):
    return ats_view.build(parse_pdf(make_pdf(lines), render=False))


def test_good_resume_is_parsed_fully():
    v = view(GOOD)
    assert v["experience"] and v["experience"][0]["title"] == "Software Intern"
    assert "2024" in v["experience"][0]["dates"] and v["experience"][0]["bullets"] >= 3
    assert "Python" in v["skills"]["listed"]
    assert v["quality"] >= 85 and not v["warnings"]


def test_weak_resume_shows_gaps():
    v, g = view(WEAK), view(GOOD)
    assert v["quality"] < g["quality"]
    assert v["warnings"]
    assert any(not f["ok"] for f in v["fields"] if f["label"] == "Email")
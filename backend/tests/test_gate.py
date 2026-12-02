
"""Resume gate tests: a resume passes, an assignment is rejected unless the user forces it."""
from fastapi.testclient import TestClient

from app.main import app
from test_core import GOOD, WEAK, make_pdf

client = TestClient(app)

ASSIGNMENT = [
    "Assignment 2: Data Structures",
    "Submitted by Rahul Sharma",
    "Abstract",
    "This assignment explains how stacks and queues work and compares their time complexity in detail for the course.",
    "Introduction",
    "A stack follows last in first out order while a queue follows first in first out order in most implementations.",
    "Conclusion",
    "In this report we showed that both structures are simple and useful for many programs written in practice.",
]


def post(lines, **data):
    return client.post("/api/analyze", files={"file": ("f.pdf", make_pdf(lines), "application/pdf")}, data=data)


def test_assignment_is_rejected_with_reasons():
    r = post(ASSIGNMENT, job_title="software")
    assert r.status_code == 422
    d = r.json()["detail"]
    assert d["code"] == "not_resume" and d["confidence"] < 40 and d["missing"]


def test_force_analyzes_anyway():
    r = post(ASSIGNMENT, job_title="software", force="true")
    assert r.status_code == 200 and r.json()["doc"]["is_resume"] is False


def test_real_and_weak_resumes_pass_the_gate():
    for lines in (GOOD, WEAK):
        r = post(lines, job_title="software")
        assert r.status_code == 200, r.text
        assert r.json()["doc"]["is_resume"] is True
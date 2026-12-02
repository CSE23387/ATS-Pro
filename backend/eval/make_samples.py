"""Builds 30 sample resumes (6 quality levels x 5 variants) as PDFs plus labels.csv.
The human_score column is a DRAFT. Replace it with real scores from you or friends (see note)."""
import csv
import io
import random
from pathlib import Path

from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import simpleSplit
from reportlab.pdfgen import canvas

OUT = Path(__file__).parent / "samples"
OUT.mkdir(exist_ok=True)
random.seed(42)

SKILLS = ["Python", "Java", "JavaScript", "SQL", "Git", "React", "Node.js", "Linux", "HTML", "CSS",
          "REST API", "Docker", "Testing", "Debugging", "MongoDB", "AWS"]
STRONG = [
    "Built a REST API in Python serving {n}k users and cutting latency by {p}% across core services",
    "Optimized SQL queries and reduced report generation time by {p}% for the analytics team in {n} weeks",
    "Deployed React dashboards with Git workflows, improving release speed by {p}% for a team of {n}",
    "Developed an automated testing pipeline that caught {n}0+ bugs before release and saved {p}% effort",
    "Designed a Node.js microservice handling {n}k daily requests with {p}% higher uptime for clients",
]
NO_METRIC = [
    "Built a web application using Python and React for the department students and staff",
    "Developed database queries and reports for the analytics team using SQL and Git",
    "Designed backend services and tested features before every release of the project",
]
WEAK = [
    "Responsible for managing the database and various tasks",
    "Worked on website and helped with things in the team",
    "I was involved in making the project and my work was checked",
]
BASE_SCORE = [15, 30, 45, 62, 80, 92]  # draft human score per level


def bullets(level: int):
    if level <= 1:
        return random.sample(WEAK, 3)
    if level == 2:
        return random.sample(NO_METRIC, 3)
    if level == 3:
        return [random.choice(STRONG).format(n=random.randint(2, 9), p=random.randint(15, 70)),
                random.choice(NO_METRIC), random.choice(STRONG).format(n=random.randint(2, 9), p=random.randint(15, 70))]
    return [s.format(n=random.randint(2, 9), p=random.randint(15, 70)) for s in random.sample(STRONG, 4)]


def build(level: int, i: int) -> list:
    L = ["Alex Kumar"]
    if level >= 1:
        L[0] += "  alex%d@example.com" % i
    if level >= 2:
        L[0] += "  +91 98765 4%04d" % random.randint(0, 9999)
    if level >= 5:
        L[0] += "  linkedin.com/in/alexk%d" % i
    if level >= 4:
        L += ["Summary", "Software engineer who builds reliable web services and data tools with clean code."]
    L += ["Experience", "Software Intern  Jan 2024 - Jun 2024"]
    L += ["\u2022 " + b for b in bullets(level)]
    if level >= 1:
        L += ["Education", "B.Tech Computer Science  2021 - 2025"]
    if level >= 2:
        n = {2: 4, 3: 8, 4: 12, 5: 14}[level]
        L += ["Skills", ", ".join(random.sample(SKILLS, n))]
    if level >= 4:
        L += ["Projects", "\u2022 " + random.choice(STRONG).format(n=5, p=35)]
    if level >= 5:
        L += ["Certifications", "AWS Cloud Practitioner  2024"]
    return L


def to_pdf(lines) -> bytes:
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    y = 800
    for ln in lines:
        for k, part in enumerate(simpleSplit(ln, "Helvetica", 10, 495)):
            if y < 50:
                c.showPage()
                y = 800
            c.setFont("Helvetica", 10)
            c.drawString(50 if k == 0 else 62, y, part)
            y -= 14
    c.save()
    return buf.getvalue()


rows = []
for level in range(6):
    for v in range(5):
        name = f"resume_L{level}_{v + 1}.pdf"
        (OUT / name).write_bytes(to_pdf(build(level, v)))
        rows.append([name, max(0, min(100, BASE_SCORE[level] + random.randint(-4, 4)))])

with open(Path(__file__).parent / "labels.csv", "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["file", "human_score"])
    w.writerows(rows)
print(f"Created {len(rows)} resumes in eval/samples and eval/labels.csv")
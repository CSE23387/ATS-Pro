# Dynamic Resume Checker & ATS Optimization Platform

A stateless web app that scores a resume (PDF or DOCX) for ATS compatibility using a **deterministic, explainable, rule-based engine**. 100% free: no paid APIs, no API keys.

## Features
- Overall 0-100 ATS gauge plus 5 sub-score gauges (Keywords 30%, Impact 25%, Formatting 20%, Completeness 15%, Readability 10%)
- Resume preview with highlighted problem lines, ATS plain-text view, "Mark resolved"
- Keyword gap matrix (job description or role keyword pack, synonym and fuzzy matching)
- What-If bullet sandbox, before/after comparison, JSON/PDF export
- Accounts (JWT), scan history, Free/Pro tiers with mock payment, admin analytics, rate limiting
- Optional local AI rewrite via Ollama (off by default)

## Privacy
Resume files are processed in memory only and never written to disk. The database stores only accounts and score summaries.

## Requirements
Windows, Python 3.10+, Node 18+, VS Code.

## Run (two terminals)

**Terminal 1: backend**
```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python -m spacy download en_core_web_sm
uvicorn app.main:app --reload
```
API docs: http://127.0.0.1:8000/docs

**Terminal 2: frontend**
```powershell
cd frontend
npm install
npm run dev
```
App: http://localhost:5173

## Optional: local AI rewrite
```powershell
ollama pull llama3.2:3b
$env:ENABLE_OLLAMA="1"; uvicorn app.main:app --reload
```

## Tests and evaluation
```powershell
cd backend
python -m pytest tests -v
python eval/make_samples.py
python eval/compare.py
```

## API
| Method | Route | Purpose |
|---|---|---|
| GET | /api/health | Health check |
| POST | /api/analyze | Upload file (+ `jd`, `job_title`) and get the analysis |
| POST | /api/whatif | Score one bullet |
| POST | /api/auth/register, /login; GET /me | Accounts |
| GET | /api/usage, /api/history | Meter and history |
| POST | /api/billing/upgrade, /downgrade | Mock tiers |
| GET | /api/admin/stats | Admin analytics |
| POST | /api/rewrite | Optional local AI rewrite |

## Project structure
```
backend/app   main, parser, docx_parser, sections, keywords, scoring, whatif,
              auth, db, tiers, routes_extra, rewrite, rules/, data/
backend/tests pytest suite
backend/eval  sample resumes, labels, compare script
frontend/src  App.jsx, components/, lib/
```

## Troubleshooting
- Red "Backend: offline" or "Cannot reach the server": start uvicorn first.
- "scanned PDF" error: export a text-based PDF from Word or Google Docs.
- 429 error: rate limit (10 analyses/minute per IP); wait a minute.
- Set `SECRET_KEY` as an environment variable for any real deployment.

## Limitations
Layout checks are heuristics. DOCX is rebuilt into a plain PDF for analysis. Scores are guidance, not a guarantee of any real ATS's behavior.
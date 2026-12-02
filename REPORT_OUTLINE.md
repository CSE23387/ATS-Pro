# Project Report Outline

**Title:** Dynamic Resume Checker & ATS Optimization Platform

## Front matter
Title page · Certificate · Declaration · Acknowledgement · **Abstract** (150-200 words: problem, rule-based approach, 5-factor scoring, result: Spearman rho on 30 samples) · Table of contents · List of figures/tables · Abbreviations (ATS, JD, NLP, JWT, API, ER, DFD)

## 1. Introduction (3-4 pp)
1.1 Background (ATS filtering, why resumes get rejected) · 1.2 Problem statement · 1.3 **Objectives** (explainable scoring, free/offline, stateless privacy, commercial-ready tiers) · 1.4 Scope and limitations · 1.5 Report organization

## 2. Literature Survey (4-5 pp)
Table comparing 4-6 existing tools (e.g., Jobscan, Resume Worded, Enhancv, open-source parsers): features, cost, explainability, privacy. Add 3-5 research papers on resume parsing / keyword extraction / text similarity. End with the **gap**: no free, explainable, privacy-first tool.

## 3. System Requirements Specification (4-5 pp)
3.1 Functional requirements (upload, parse, score, preview, export, auth, history, tiers) · 3.2 Non-functional (privacy, performance < 5 s, usability, 100% free stack) · 3.3 Hardware/software requirements · 3.4 Use-case list · 3.5 Constraints and assumptions

## 4. System Design (6-8 pp)
4.1 **Architecture diagram** (React → FastAPI → parser → rule modules → scoring → JSON) · 4.2 **DFD** level 0 and level 1 · 4.3 **ER diagram** (User 1-N Scan) · 4.4 **UML**: use-case, sequence (analyze flow), class (Parsed, Line, Issue) · 4.5 API contract table · 4.6 UI wireframes/screenshots · 4.7 Database schema

## 5. Algorithms and Implementation (8-10 pp)
5.1 PDF parsing (lines, coordinates, fonts) · 5.2 Section and contact detection (alias lookup, regex) · 5.3 **Keyword matching** (role packs, synonyms, RapidFuzz threshold 90, spaCy noun chunks, must=2x weight) · 5.4 Formatting heuristics (multi-column gutter test, tables, fonts) · 5.5 Impact rules (action verb, metric regex, weak phrases) · 5.6 Completeness (sections, date consistency, gap detection) · 5.7 Readability (12-25 word bullets) · 5.8 **Scoring formula**: Overall = 0.30K + 0.25I + 0.20F + 0.15C + 0.10R, with band table · 5.9 What-If scorer · 5.10 DOCX handling · 5.11 Auth (bcrypt, JWT), metering, rate limiting · 5.12 Tech-stack justification. Include short pseudocode for 5.3, 5.4 and 5.8.

## 6. Testing (4-5 pp)
6.1 Test strategy · 6.2 pytest unit/API cases (table: ID, input, expected, actual, pass/fail) · 6.3 Validation tests (fake PDF, >5 MB, scanned, wrong type) · 6.4 Security tests (401, 402, 403, 429) · 6.5 Browser/responsive checks

## 7. Results and Evaluation (4-5 pp)
7.1 Evaluation dataset (30 samples, 6 quality levels) · 7.2 Human labelling method · 7.3 **Pearson, Spearman, MAE, band agreement** table from `compare.py` · 7.4 Scatter chart (human vs system, from `results.csv`) · 7.5 Calibration: what you tuned and why · 7.6 Screenshots (see checklist) · 7.7 Limitations (heuristic layout, DOCX rebuilt, English only)

## 8. Conclusion and Future Scope (2 pp)
Conclusion tied to each objective. Future: OCR for scanned PDFs, multi-language, real payment gateway, browser extension, ML ranking trained on labelled data, LinkedIn import, Docker/cloud deployment.

## References (IEEE style) and Appendices
A. Key source code excerpts · B. API sample request/response · C. User manual · D. Dataset sample

## Screenshots checklist
1. Upload page (dark) and light theme 2. Loading overlay 3. Overall + 5 gauges 4. Preview with highlights 5. ATS text view 6. Issue panels expanded + resolved item 7. Keyword matrix (JD mode and pack mode) 8. What-If before/after 9. Before vs after card 10. Login modal 11. History tab 12. Plan tab (Free/Pro) 13. Admin tab 14. Error states (scanned PDF, 402 limit) 15. `/docs` Swagger page 16. pytest passing 17. `compare.py` output
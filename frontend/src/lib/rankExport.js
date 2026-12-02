// Export the shortlist as CSV (opens in Excel) or as a printable PDF page. Runs fully in the browser.
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Quote a CSV cell; a leading = + - @ is neutralised so Excel never runs it as a formula
const cell = (v) => {
  let s = String(v ?? "");
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
};

/* rows: ranked candidates; names: {file: correctedName}; selected: Set of file names */
export function exportCSV(rows, names, selected, onlySelected = true) {
  const list = rows.filter((r) => !onlySelected || selected.has(r.file));
  const head = ["Rank", "Selected", "Name", "Email", "Phone", "LinkedIn", "GitHub", "Degree", "Experience (yrs)",
                "Score", "Eligible", "Reasons", "Matched skills", "Missing skills", "File"];
  const body = list.map((r) => [
    r.rank, selected.has(r.file) ? "Yes" : "No", names[r.file] ?? r.candidate.name, r.candidate.email, r.candidate.phone,
    r.candidate.linkedin, r.candidate.github, r.candidate.degree, r.candidate.experience_years, r.score,
    r.eligible ? "Yes" : "No", r.reasons.join("; "), r.matched.join(", "), r.missing.join(", "), r.file,
  ]);
  const csv = "\uFEFF" + [head, ...body].map((row) => row.map(cell).join(",")).join("\r\n"); // BOM = Excel-friendly
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = onlySelected ? "shortlist.csv" : "all-candidates.csv";
  a.click();
  URL.revokeObjectURL(a.href);
}

/* Printable shortlist; use the print dialog's "Save as PDF". */
export function exportShortlistPDF(rows, names, selected, title = "") {
  const w = window.open("", "_blank");
  if (!w) return alert("Please allow pop-ups to export the PDF.");
  const list = rows.filter((r) => selected.has(r.file));
  const tr = list.map((r) => `<tr><td>${r.rank}</td><td><b>${esc(names[r.file] ?? r.candidate.name) || "-"}</b><br>
    <small>${esc(r.candidate.email)} ${esc(r.candidate.phone)}</small></td>
    <td>${esc(r.candidate.degree)}<br><small>${r.candidate.experience_years} yrs</small></td>
    <td><b>${r.score}</b></td><td><small>${esc(r.matched.join(", "))}</small></td></tr>`).join("");
  w.document.write(`<!doctype html><html><head><title>Shortlist</title><style>
    body{font-family:Arial,sans-serif;max-width:820px;margin:30px auto;color:#0f172a}
    table{border-collapse:collapse;width:100%} td,th{padding:7px 9px;border-bottom:1px solid #e2e8f0;text-align:left;vertical-align:top;font-size:13px}
    th{background:#1e3a5f;color:#fff} small{color:#475569}
  </style></head><body><h1>Candidate shortlist</h1><p>${esc(title)} - ${list.length} candidate(s)</p>
  <table><tr><th>#</th><th>Candidate</th><th>Degree / Experience</th><th>Score</th><th>Matched skills</th></tr>${tr}</table>
  <p><small>Generated locally by the ATS platform. Ranking uses job-related signals only; final decisions rest with a human reviewer.</small></p>
  <script>window.onload=()=>window.print()<\/script></body></html>`);
  w.document.close();
}
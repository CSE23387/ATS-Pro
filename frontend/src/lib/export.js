// Export the analysis as JSON (download) or PDF (browser "Save as PDF"). Nothing is uploaded anywhere.

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* Download the result as a .json file (page images removed to keep the file small). */
export function exportJSON(result) {
  const slim = { ...result, pages: result.pages.map(({ img, ...rest }) => rest) };
  const blob = new Blob([JSON.stringify(slim, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "ats-report.json";
  a.click();
  URL.revokeObjectURL(a.href);
}

/* Open a clean printable report; the print dialog's "Save as PDF" makes the PDF. */
export function exportPDF(result, resolved = new Set()) {
  const w = window.open("", "_blank");
  if (!w) return alert("Please allow pop-ups to export the PDF.");

  const names = { keywords: "Keywords & JD", impact: "Impact & Verbs", formatting: "ATS Formatting",
                  completeness: "Completeness", readability: "Readability" };
  const col = (s) => (s >= 90 ? "#16a34a" : s >= 75 ? "#0d9488" : s >= 50 ? "#d97706" : "#dc2626");
  const sev = { high: "#dc2626", medium: "#d97706", low: "#0284c7" };

  const scores = Object.entries(result.scores)
    .map(([k, v]) => `<tr><td>${names[k]}</td><td style="color:${col(v)};font-weight:700">${v}</td></tr>`).join("");

  const issues = result.issues
    .map((i) => `<li style="border-left:4px solid ${sev[i.sev]}">
      <b>${esc(i.msg)}</b> ${resolved.has(i.id) ? "<i>(resolved)</i>" : ""}<br>
      <span>Fix: ${esc(i.fix)}</span></li>`).join("");

  const missing = result.keywords.terms.filter((t) => !t.matched).map((t) => esc(t.term)).join(", ") || "None";

  w.document.write(`<!doctype html><html><head><title>ATS Report</title><style>
    body{font-family:Arial,sans-serif;max-width:760px;margin:30px auto;color:#0f172a}
    h1{margin-bottom:0} .big{font-size:56px;font-weight:800;color:${col(result.overall)}}
    table{border-collapse:collapse;width:100%} td{padding:6px 10px;border-bottom:1px solid #e2e8f0}
    ul{list-style:none;padding:0} li{padding:8px 12px;margin:8px 0;background:#f8fafc;font-size:14px}
    span{color:#475569}
  </style></head><body>
    <h1>ATS Resume Report</h1>
    <div class="big">${result.overall}/100</div><p><b>${esc(result.band)}</b></p>
    <h2>Sub-scores</h2><table>${scores}</table>
    <h2>Issues (${result.issues.length})</h2><ul>${issues || "<li>No issues found.</li>"}</ul>
    <h2>Missing keywords</h2><p>${missing}</p>
    <script>window.onload=()=>window.print()<\/script>
  </body></html>`);
  w.document.close();
}
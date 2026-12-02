// Sends the resumes in small batches (10 per request), then asks the server to sort and select the Top-N.
// Nothing is stored: the server only returns scores.
const API = "http://127.0.0.1:8000";
const BATCH = 10;

async function post(path, body, isJson) {
  let res;
  try {
    res = await fetch(`${API}${path}`, {
      method: "POST", body: isJson ? JSON.stringify(body) : body,
      headers: isJson ? { "Content-Type": "application/json" } : {},
    });
  } catch {
    throw new Error("Cannot reach the server. Is the backend running?");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Request failed.");
  return data;
}

/* files: File[]; rules: {jd, title, skills, years, degree}; ctl: {cancelled:boolean}
   onProgress(done, total) is called after every batch. Returns {ranked, failed, summary}. */
export async function rankResumes(files, rules, topN, strict, onProgress, ctl = {}) {
  const all = [];
  for (let i = 0; i < files.length; i += BATCH) {
    if (ctl.cancelled) throw new Error("Cancelled.");
    const chunk = files.slice(i, i + BATCH);
    const form = new FormData();
    chunk.forEach((f) => form.append("files", f));
    form.append("jd", rules.jd);
    form.append("job_title", rules.title);
    form.append("must_skills", rules.skills);
    form.append("min_years", String(rules.years || 0));
    form.append("min_degree", rules.degree);
    try {
      const d = await post("/api/rank/score", form, false);
      all.push(...d.results);
    } catch (e) {
      if (/Too Many/i.test(e.message)) throw new Error("Rate limit reached. Wait a minute and try again.");
      chunk.forEach((f) => all.push({ file: f.name, error: e.message })); // keep going, mark the batch as failed
    }
    onProgress(Math.min(i + BATCH, files.length), files.length);
  }
  return post("/api/rank/finalize", { results: all, top_n: topN, strict }, true);
}
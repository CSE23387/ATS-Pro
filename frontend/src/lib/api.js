/* Talks to the FastAPI backend. Nothing is stored; the file goes straight to /api/analyze. */
const API = "http://127.0.0.1:8000";

export async function analyzeResume(file, jd = "", jobTitle = "", token = "", force = false) {
  const form = new FormData();
  form.append("file", file);
  form.append("jd", jd);
  form.append("job_title", jobTitle);
  form.append("force", force ? "true" : "false");

  let res;
  try {
    res = await fetch(`${API}/api/analyze`, {
      method: "POST",
      body: form,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } catch {
    throw new Error("Cannot reach the server. Is the backend running?");
  }

  if (!res.ok) {
    let msg = "Something went wrong.", doc = null;
    try {
      const j = await res.json();
      if (typeof j.detail === "string") msg = j.detail;
      else if (j.detail && j.detail.code === "not_resume") { msg = j.detail.message; doc = j.detail; }
    } catch {}
    const err = new Error(msg);
    err.doc = doc;               // present only when the file does not look like a resume
    throw err;
  }
  return res.json();
}

// Band -> colour (used by gauges and badges)
export const bandColor = (score) =>
  score >= 90 ? "#22c55e" : score >= 75 ? "#14b8a6" : score >= 50 ? "#f59e0b" : "#ef4444";
// Talent Screening client: sends resumes in batches of 10, retries when the rate limit is hit,
// and always returns whatever was scored. Nothing is stored; the server only returns scores.
const API = "http://127.0.0.1:8000";
export const MAX_FILES = 1000;
const BATCH = 10;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Unique name per file: the folder path when the browser gives one, so A/cv.pdf and B/cv.pdf stay separate
const pathOf = (f) => f.webkitRelativePath || f.name;

async function post(path, body, isJson) {
  let res;
  try {
    res = await fetch(`${API}${path}`, {
      method: "POST",
      body: isJson ? JSON.stringify(body) : body,
      headers: isJson ? { "Content-Type": "application/json" } : {},
    });
  } catch {
    const e = new Error("Cannot reach the server. Is the backend running?");
    e.network = true;
    throw e;
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // slowapi answers 429 with {"error": ...}, not {"detail": ...}, so check the status code
    const e = new Error(
      res.status === 429 ? "Rate limit reached." : typeof data.detail === "string" ? data.detail : "Request failed."
    );
    e.status = res.status;
    throw e;
  }
  return data;
}

// One batch, with up to 4 automatic retries (waits 15, 30, 45, 60 s) when the server answers 429
async function scoreBatch(form, ctl, onWait) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await post("/api/rank/score", form, false);
    } catch (e) {
      if (e.status !== 429 || attempt >= 4 || ctl.cancelled) throw e;
      for (let s = 15 * (attempt + 1); s > 0 && !ctl.cancelled; s--) {
        onWait(s);
        await sleep(1000);
      }
      onWait(0);
    }
  }
}

/* files: File[]; rules: {jd, title, skills, years, degree}; ctl: {cancelled:boolean}
   onProgress(done, total, waitSeconds) runs after every batch (waitSeconds > 0 while waiting on the rate limit).
   Returns {ranked, failed, summary, partial}; partial is null for a complete run. */
export async function rankResumes(files, rules, topN, strict, onProgress, ctl = {}) {
  const all = [];
  let stopped = "";

  for (let i = 0; i < files.length; i += BATCH) {
    if (ctl.cancelled) {
      stopped = "Stopped by you.";
      break;
    }
    const chunk = files.slice(i, i + BATCH);
    const form = new FormData();
    chunk.forEach((f) => form.append("files", f, pathOf(f)));
    form.append("jd", rules.jd);
    form.append("job_title", rules.title);
    form.append("must_skills", rules.skills);
    form.append("min_years", String(rules.years || 0));
    form.append("min_degree", rules.degree);

    try {
      const d = await scoreBatch(form, ctl, (s) => onProgress(all.length, files.length, s));
      all.push(...d.results);
    } catch (e) {
      if (e.network) {
        stopped = e.message;
        break;
      }
      if (e.status === 429) {
        stopped = "The server kept limiting requests, so this is a partial result.";
        break;
      }
      chunk.forEach((f) => all.push({ file: pathOf(f), error: e.message })); // mark this batch as failed, keep going
    }
    onProgress(Math.min(i + BATCH, files.length), files.length, 0);
  }

  if (!all.length) throw new Error(stopped || "Nothing was processed.");
  const res = await post("/api/rank/finalize", { results: all, top_n: topN, strict }, true);
  return { ...res, partial: stopped ? { reason: stopped, scored: all.length, total: files.length } : null };
}
import { useRef, useState } from "react";
import { FolderUp, Loader2, AlertCircle, ShieldCheck, Users } from "lucide-react";
import { rankResumes, MAX_FILES } from "../lib/rank";

const MAX = 5 * 1024 * 1024;

// 83 -> "1 min 23 s"
const fmt = (s) => (s < 60 ? `${Math.max(1, Math.round(s))} s` : `${Math.floor(s / 60)} min ${Math.round(s % 60)} s`);

/* Recruiter upload: folder of resumes (1 to 1000), job rules, shortlist size. Calls onDone(result, topN). */
export default function RecruiterUpload({ onDone }) {
  const input = useRef(null);
  const ctl = useRef({ cancelled: false });
  const t0 = useRef(0);
  const [files, setFiles] = useState([]);
  const [skipped, setSkipped] = useState(0);
  const [capped, setCapped] = useState(0);
  const [title, setTitle] = useState("");
  const [jd, setJd] = useState("");
  const [skills, setSkills] = useState("");
  const [years, setYears] = useState(0);
  const [degree, setDegree] = useState("any");
  const [topN, setTopN] = useState(10);
  const [strict, setStrict] = useState(true);
  const [busy, setBusy] = useState(false);
  const [prog, setProg] = useState({ done: 0, total: 0, wait: 0 });
  const [err, setErr] = useState("");

  const pick = (list) => {
    const all = Array.from(list);
    const ok = all.filter((f) => /\.(pdf|docx)$/i.test(f.name) && f.size > 0 && f.size <= MAX);
    setSkipped(all.length - ok.length);
    setCapped(Math.max(0, ok.length - MAX_FILES));
    setFiles(ok.slice(0, MAX_FILES));
    setErr("");
  };

  const run = async () => {
    setBusy(true); setErr(""); ctl.current = { cancelled: false }; t0.current = Date.now();
    setProg({ done: 0, total: files.length, wait: 0 });
    try {
      const rules = { jd, title, skills, years: Number(years) || 0, degree };
      const n = Math.max(1, Math.min(Number(topN) || 10, MAX_FILES));
      const res = await rankResumes(files, rules, n, strict, (done, total, wait) => setProg({ done, total, wait }), ctl.current);
      onDone(res, n);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const pct = prog.total ? Math.round((100 * prog.done) / prog.total) : 0;
  const elapsed = (Date.now() - t0.current) / 1000;
  const eta = prog.done > 0 ? (elapsed / prog.done) * (prog.total - prog.done) : null;

  return (
    <div className="card p-6 space-y-6">
      {/* Step 1: folder */}
      <div>
        <p className="text-sm font-semibold mb-2">1. Choose the folder with resumes</p>
        <div onClick={() => !busy && input.current.click()}
             className="cursor-pointer rounded-lg border border-dashed border-[var(--card-border)] hover:bg-[var(--soft)] px-6 py-8 text-center transition-colors">
          <input ref={input} type="file" hidden multiple webkitdirectory="" directory=""
                 onChange={(e) => pick(e.target.files)} />
          <FolderUp size={32} className="mx-auto text-brand" />
          {files.length ? (
            <p className="mt-2 font-medium flex items-center justify-center gap-2">
              <Users size={16} className="text-brand" /> {files.length} resume{files.length === 1 ? "" : "s"} ready
            </p>
          ) : (
            <p className="mt-2 font-medium">Click to <span className="text-brand">choose a folder</span> (PDF and DOCX files)</p>
          )}
          <p className="text-sm text-muted mt-1">1 to {MAX_FILES} files, up to 5 MB each</p>
          {skipped > 0 && <p className="text-xs text-muted mt-1">{skipped} file(s) skipped: not PDF or DOCX, empty, or over 5 MB.</p>}
          {capped > 0 && <p className="text-xs mt-1" style={{ color: "rgb(var(--amber))" }}>
            {capped} more file(s) ignored: only the first {MAX_FILES} are used per batch.</p>}
        </div>
      </div>

      {/* Step 2: job rules */}
      <div>
        <p className="text-sm font-semibold mb-2">2. Job rules</p>
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="text-xs text-muted">Job title
            <input className="input mt-1" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Software Engineer" />
          </label>
          <label className="text-xs text-muted">Must-have skills (comma separated)
            <input className="input mt-1" value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="python, sql" />
          </label>
          <label className="text-xs text-muted">Minimum experience (years)
            <input type="number" min="0" max="40" step="0.5" className="input mt-1" value={years} onChange={(e) => setYears(e.target.value)} />
          </label>
          <label className="text-xs text-muted">Minimum degree
            <select className="input mt-1" value={degree} onChange={(e) => setDegree(e.target.value)}>
              {["any", "diploma", "bachelor", "master", "phd"].map((d) => (
                <option key={d} value={d}>{d === "any" ? "Any" : d[0].toUpperCase() + d.slice(1)}</option>
              ))}
            </select>
          </label>
        </div>
        <textarea className="input resize-none mt-3" rows={3} value={jd} onChange={(e) => setJd(e.target.value)}
                  placeholder="Paste the job description (optional). It makes keyword matching specific to this job." />
      </div>

      {/* Step 3: shortlist size */}
      <div>
        <p className="text-sm font-semibold mb-2">3. Shortlist size</p>
        <div className="flex flex-wrap items-center gap-2">
          {[5, 10, 20, 50].map((n) => (
            <button key={n} onClick={() => setTopN(n)}
                    className={`px-3.5 py-1.5 rounded-full text-sm border transition-colors ${
                      Number(topN) === n ? "bg-brand text-white border-brand" : "border-[var(--card-border)] hover:bg-[var(--soft)]"}`}>
              Top {n}
            </button>
          ))}
          <label className="text-xs text-muted flex items-center gap-2 ml-1">Custom
            <input type="number" min="1" max={MAX_FILES} value={topN} onChange={(e) => setTopN(e.target.value)} className="input !w-24" />
          </label>
          <label className="text-xs text-muted flex items-center gap-2 ml-auto cursor-pointer">
            <input type="checkbox" checked={strict} onChange={(e) => setStrict(e.target.checked)} />
            Only candidates who meet every rule can be selected
          </label>
        </div>
      </div>

      <p className="text-xs text-muted flex items-start gap-2">
        <ShieldCheck size={14} className="mt-0.5 shrink-0 text-brand" />
        Ranking uses only job-related signals (skills, experience, degree level, resume quality), never name, age,
        gender or college. The tool suggests a shortlist; a person makes the final decision.
      </p>

      {err && <p className="flex items-center gap-2 text-sm" style={{ color: "rgb(var(--red))" }}><AlertCircle size={16} /> {err}</p>}

      {busy && (
        <div>
          <div className="h-2 rounded-full bg-[var(--track)] overflow-hidden">
            <div className="h-full bg-brand transition-all duration-300" style={{ width: `${pct}%` }} />
          </div>
          <p className="text-xs text-muted mt-1.5">
            {prog.wait > 0
              ? `Server is busy. Resuming in ${prog.wait} s...`
              : `${prog.done} of ${prog.total} resumes scored (${pct}%)${eta !== null ? ` | about ${fmt(eta)} left` : ""}`}
          </p>
        </div>
      )}

      <div className="flex items-center gap-3">
        <button disabled={!files.length || busy} onClick={run} className="btn-primary flex items-center gap-2">
          {busy ? <><Loader2 className="animate-spin" size={16} /> Ranking...</> : `Rank ${files.length || ""} resume${files.length === 1 ? "" : "s"}`}
        </button>
        {busy && <button onClick={() => (ctl.current.cancelled = true)} className="btn-secondary">Stop and show results so far</button>}
      </div>
    </div>
  );
}
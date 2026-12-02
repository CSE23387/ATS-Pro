import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { FolderUp, Loader2, AlertCircle, ShieldCheck, Users } from "lucide-react";
import { rankResumes } from "../lib/rank";

const MAX = 5 * 1024 * 1024;
const field = "glass px-4 py-3 text-sm bg-transparent outline-none focus:shadow-glow w-full";

/* Recruiter mode: pick a folder of resumes, set job rules, choose Top-N. Calls onDone(result, topN). */
export default function RecruiterUpload({ onDone }) {
  const input = useRef(null);
  const ctl = useRef({ cancelled: false });
  const [files, setFiles] = useState([]);
  const [skipped, setSkipped] = useState(0);
  const [title, setTitle] = useState("");
  const [jd, setJd] = useState("");
  const [skills, setSkills] = useState("");
  const [years, setYears] = useState(0);
  const [degree, setDegree] = useState("any");
  const [topN, setTopN] = useState(10);
  const [strict, setStrict] = useState(true);
  const [busy, setBusy] = useState(false);
  const [prog, setProg] = useState([0, 0]);
  const [err, setErr] = useState("");

  const pick = (list) => {
    const all = Array.from(list);
    const ok = all.filter((f) => /\.(pdf|docx)$/i.test(f.name) && f.size <= MAX && f.size > 0);
    setFiles(ok);
    setSkipped(all.length - ok.length);
    setErr("");
  };

  const run = async () => {
    setBusy(true); setErr(""); ctl.current = { cancelled: false }; setProg([0, files.length]);
    try {
      const rules = { jd, title, skills, years: Number(years) || 0, degree };
      const res = await rankResumes(files, rules, Number(topN) || 10, strict, (d, t) => setProg([d, t]), ctl.current);
      onDone(res, Number(topN) || 10);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const pct = prog[1] ? Math.round((100 * prog[0]) / prog[1]) : 0;

  return (
    <div className="glass p-6 md:p-8 text-left space-y-5">
      {/* Folder picker */}
      <motion.div whileHover={{ scale: 1.01 }} onClick={() => !busy && input.current.click()}
                  className="cursor-pointer rounded-2xl border-2 border-dashed border-neon-violet/40 hover:border-neon-cyan p-8 text-center transition-all">
        <input ref={input} type="file" hidden multiple webkitdirectory="" directory=""
               onChange={(e) => pick(e.target.files)} />
        <FolderUp size={42} className="mx-auto text-neon-violet animate-float" />
        {files.length ? (
          <p className="mt-3 font-semibold flex items-center justify-center gap-2">
            <Users size={16} className="text-neon-cyan" /> {files.length} resume(s) ready
            {skipped > 0 && <span className="text-xs text-muted">({skipped} skipped: not PDF/DOCX or over 5 MB)</span>}
          </p>
        ) : (
          <>
            <p className="mt-3 font-semibold">Click to choose a folder of resumes (PDF / DOCX)</p>
            <p className="text-sm text-muted mt-1">Processed in memory, nothing is stored</p>
          </>
        )}
      </motion.div>

      {/* Job rules */}
      <div>
        <p className="text-sm font-semibold mb-2">Job rules</p>
        <div className="grid md:grid-cols-2 gap-4">
          <input className={field} value={title} onChange={(e) => setTitle(e.target.value)}
                 placeholder="Job title (e.g. Software Engineer)" />
          <input className={field} value={skills} onChange={(e) => setSkills(e.target.value)}
                 placeholder="Must-have skills, comma separated (e.g. python, sql)" />
          <label className="text-xs text-muted flex items-center gap-3">
            Min. experience (years)
            <input type="number" min="0" max="40" step="0.5" value={years} onChange={(e) => setYears(e.target.value)}
                   className={field + " !w-24"} />
          </label>
          <label className="text-xs text-muted flex items-center gap-3">
            Min. degree
            <select value={degree} onChange={(e) => setDegree(e.target.value)} className={field + " !w-40"}>
              {["any", "diploma", "bachelor", "master", "phd"].map((d) => (
                <option key={d} value={d} className="text-black">{d === "any" ? "Any" : d[0].toUpperCase() + d.slice(1)}</option>
              ))}
            </select>
          </label>
        </div>
        <textarea className={field + " mt-4 resize-none"} rows={3} value={jd} onChange={(e) => setJd(e.target.value)}
                  placeholder="Paste the job description (optional, makes keyword matching specific to this job)" />
      </div>

      {/* Top-N */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-semibold">Shortlist</span>
        {[5, 10, 20].map((n) => (
          <button key={n} onClick={() => setTopN(n)}
                  className={`glass px-3 py-1.5 text-sm ${Number(topN) === n ? "shadow-glow text-neon-cyan" : ""}`}>Top {n}</button>
        ))}
        <input type="number" min="1" max="500" value={topN} onChange={(e) => setTopN(e.target.value)}
               className={field + " !w-20 !py-1.5"} aria-label="Custom Top-N" />
        <label className="text-xs text-muted flex items-center gap-2 ml-auto cursor-pointer">
          <input type="checkbox" checked={strict} onChange={(e) => setStrict(e.target.checked)} />
          Only eligible candidates can be selected
        </label>
      </div>

      <p className="text-xs text-muted flex items-start gap-2">
        <ShieldCheck size={14} className="mt-0.5 shrink-0 text-neon-cyan" />
        Ranking uses only job-related signals (skills, experience, degree level, resume quality), never name, age, gender or college.
        The tool shortlists; a human makes the final decision.
      </p>

      {err && <p className="flex items-center gap-2 text-sm text-band-red"><AlertCircle size={16} /> {err}</p>}

      {busy && (
        <div>
          <div className="h-2 rounded-full bg-white/10 overflow-hidden">
            <motion.div className="h-full bg-gradient-to-r from-neon-cyan to-neon-violet" animate={{ width: `${pct}%` }} />
          </div>
          <p className="text-xs text-muted mt-1">{prog[0]} / {prog[1]} resumes scored</p>
        </div>
      )}

      <div className="flex gap-3">
        <button disabled={!files.length || busy} onClick={run}
                className="btn-neon flex-1 flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed">
          {busy ? <><Loader2 className="animate-spin" size={18} /> Ranking...</> : `Rank ${files.length || ""} resumes`}
        </button>
        {busy && <button onClick={() => (ctl.current.cancelled = true)} className="glass px-4 text-sm">Cancel</button>}
      </div>
    </div>
  );
}
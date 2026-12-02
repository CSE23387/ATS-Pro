import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FileText, RotateCcw, FileJson, FileDown, UserCircle, LogIn, AlertTriangle } from "lucide-react";
import ThemeToggle from "./components/ThemeToggle";
import UploadZone from "./components/UploadZone";
import RecruiterUpload from "./components/RecruiterUpload";
import ResultsTable from "./components/ResultsTable";
import Gauge from "./components/Gauge";
import SubScores from "./components/SubScores";
import TailorPlan from "./components/TailorPlan";
import ResumePreview from "./components/ResumePreview";
import IssuePanel from "./components/IssuePanel";
import KeywordMatrix from "./components/KeywordMatrix";
import ATSSimulator from "./components/ATSSimulator";
import WhatIf from "./components/WhatIf";
import Compare from "./components/Compare";
import LoadingOverlay from "./components/LoadingOverlay";
import AuthModal from "./components/AuthModal";
import AccountPanel from "./components/AccountPanel";
import { useAuth } from "./lib/auth";
import { analyzeResume, bandColor } from "./lib/api";
import { exportJSON, exportPDF } from "./lib/export";

const fade = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.25 } };

export default function App() {
  const { user, meter, token, refreshMeter } = useAuth();
  const [showAuth, setShowAuth] = useState(false);
  const [showAcct, setShowAcct] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resolved, setResolved] = useState(new Set());
  const [activeId, setActiveId] = useState(null);
  const [prev, setPrev] = useState(null);              // previous scan, kept for before/after
  const [mode, setMode] = useState("single");          // single | bulk
  const [bulk, setBulk] = useState(null);              // recruiter ranking result
  const [notResume, setNotResume] = useState(null);    // resume-gate result

  const run = async (file, jd, title, force = false) => {
    setLoading(true);
    setError("");
    setNotResume(null);
    try {
      setResult(await analyzeResume(file, jd, title, token, force));
      refreshMeter();
      setResolved(new Set());
      setActiveId(null);
    } catch (e) {
      if (e.doc) setNotResume({ ...e.doc, args: [file, jd, title] });
      else setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const toggle = (id) =>
    setResolved((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });

  const tab = (k, label) => (
    <button
      onClick={() => setMode(k)}
      className={`h-full px-4 text-sm font-semibold border-b-2 transition-colors ${
        mode === k ? "border-brand text-brand" : "border-transparent text-muted hover:text-[var(--text)]"
      }`}
    >
      {label}
    </button>
  );

  const toolBtn = "btn-secondary !py-1.5 !px-3 text-sm flex items-center gap-2";

  return (
    <div className="min-h-screen">
      <AnimatePresence>{loading && <LoadingOverlay />}</AnimatePresence>

      {/* ---------- Top navigation bar ---------- */}
      <header className="sticky top-0 z-30 bg-[var(--card)] border-b border-[var(--card-border)]">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center gap-6">
          <div className="flex items-center gap-2 font-semibold">
            <span className="w-8 h-8 rounded-md bg-brand flex items-center justify-center text-white"><FileText size={17} /></span>
            ResumeATS
          </div>
          <nav className="flex h-full">
            {tab("single", "Resume checker")}
            {tab("bulk", "Recruiter")}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            {meter && meter.tier !== "guest" && (
              <span className="hidden sm:inline text-xs font-semibold text-brand border border-brand/40 rounded-full px-3 py-1">
                {meter.tier === "pro" ? "Pro: unlimited" : `${meter.remaining}/${meter.limit} scans left`}
              </span>
            )}
            {user ? (
              <button onClick={() => setShowAcct(true)} className={toolBtn}><UserCircle size={16} /> Account</button>
            ) : (
              <button onClick={() => setShowAuth(true)} className={toolBtn}><LogIn size={16} /> Log in</button>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* ================= Recruiter tab ================= */}
        {mode === "bulk" && (
          bulk ? (
            <motion.div key="bulk-res" {...fade}>
              <ResultsTable res={bulk.res} topN={bulk.topN} onBack={() => setBulk(null)} />
            </motion.div>
          ) : (
            <motion.div key="bulk-up" {...fade} className="max-w-3xl mx-auto">
              <h1 className="text-3xl font-semibold">Shortlist candidates in bulk</h1>
              <p className="text-muted mt-2 mb-6">
                Upload a folder of resumes (1 to 1000), set the job rules and pick how many to shortlist.
              </p>
              <RecruiterUpload onDone={(res, topN) => setBulk({ res, topN })} />
            </motion.div>
          )
        )}

        {/* ================= Resume checker tab ================= */}
        {mode === "single" && !result && (
          <motion.div key="single-up" {...fade} className="max-w-3xl mx-auto">
            <h1 className="text-3xl font-semibold">Check how an ATS reads your resume</h1>
            <p className="text-muted mt-2 mb-6">
              Upload a PDF or Word resume and get a clear score with specific fixes. Your file is processed on this
              computer and is not stored.
            </p>

            {prev && (
              <p className="text-sm text-brand mb-4">
                Previous score: {prev.overall}. Upload your improved resume to see the comparison.
              </p>
            )}

            {notResume && (
              <motion.div {...fade} className="card p-5 mb-5 border-l-4 !border-l-[rgb(var(--amber))]">
                <p className="font-semibold flex items-center gap-2" style={{ color: "rgb(var(--amber))" }}>
                  <AlertTriangle size={18} /> This does not look like a resume
                </p>
                <p className="text-sm mt-2">
                  Detected: <b>{notResume.type}</b> (resume confidence {notResume.confidence}%)
                </p>
                {notResume.missing?.length > 0 && (
                  <p className="text-sm text-muted mt-1">Missing: {notResume.missing.slice(0, 3).join("; ")}.</p>
                )}
                {notResume.found?.length > 0 && (
                  <p className="text-sm text-muted mt-1">Found: {notResume.found.join("; ")}.</p>
                )}
                <div className="flex gap-3 mt-4">
                  <button className="btn-secondary !py-1.5 text-sm" onClick={() => setNotResume(null)}>Choose another file</button>
                  <button className="btn-primary !py-1.5 text-sm" onClick={() => run(...notResume.args, true)}>Analyze anyway</button>
                </div>
              </motion.div>
            )}

            <UploadZone onAnalyze={run} loading={loading} error={error} />
          </motion.div>
        )}

        {mode === "single" && result && (
          <motion.div key="single-res" {...fade} className="space-y-6">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold mr-auto">Your resume report</h1>
              <button onClick={() => { setPrev(result); setResult(null); }} className={toolBtn}><RotateCcw size={15} /> New scan</button>
              <button onClick={() => exportJSON(result)} className={toolBtn}><FileJson size={15} /> JSON</button>
              <button onClick={() => exportPDF(result, resolved)} className={toolBtn}><FileDown size={15} /> PDF</button>
            </div>

            {/* Overall score */}
            <div className="card p-6 flex flex-col sm:flex-row items-center gap-8">
              <Gauge value={result.overall} size={170} big />
              <div className="text-center sm:text-left">
                <p className="text-sm text-muted">Overall ATS compatibility</p>
                <p className="text-3xl font-semibold" style={{ color: bandColor(result.overall) }}>{result.band}</p>
                <p className="mt-2 text-sm text-muted">
                  {result.stats.pages} page(s) | {result.stats.words} words | {result.issues.length} issues found
                </p>
                {result.doc && !result.doc.is_resume && (
                  <p className="mt-2 text-xs" style={{ color: "rgb(var(--amber))" }}>
                    Note: this file looks like {result.doc.type.toLowerCase()}, so the score may not be meaningful.
                  </p>
                )}
              </div>
            </div>

            {prev && <Compare prev={prev} now={result} onClose={() => setPrev(null)} />}

            <SubScores scores={result.scores} />
            <TailorPlan plan={result.tailor} />

            <div className="grid lg:grid-cols-2 gap-6 items-start">
              <ResumePreview pages={result.pages} issues={result.issues} resolved={resolved}
                             activeId={activeId} onSelect={setActiveId} />
              <IssuePanel issues={result.issues} resolved={resolved} onToggle={toggle}
                          activeId={activeId} onSelect={setActiveId} />
            </div>

            <ATSSimulator view={result.ats_view} />
            <KeywordMatrix keywords={result.keywords} />
            <WhatIf />
          </motion.div>
        )}
      </main>

      <AnimatePresence>{showAuth && <AuthModal onClose={() => setShowAuth(false)} />}</AnimatePresence>
      <AnimatePresence>{showAcct && user && <AccountPanel onClose={() => setShowAcct(false)} />}</AnimatePresence>
    </div>
  );
}
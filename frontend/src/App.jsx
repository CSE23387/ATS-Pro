import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Cpu, RotateCcw, FileJson, FileDown, UserCircle, LogIn, AlertTriangle,
  Lock, FileSearch, Target, Users, Activity, Zap, Gauge as GaugeIcon,
} from "lucide-react";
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

/* ---- Names shown in the interface: change them here only ---- */
const APP_NAME = "ATS Pro";
const MODES = [
  { key: "single", label: "Resume Analyzer" },
  { key: "bulk", label: "Talent Screening" },
];

const STATS = [
  ["5", "scoring factors"],
  ["1 - 1000", "resumes per screening"],
  ["0", "files stored"],
  ["100%", "free to run"],
];

const FEATURES = [
  { icon: GaugeIcon, title: "Explainable ATS score", text: "Five weighted factors. Every point lost has a reason and a fix." },
  { icon: FileSearch, title: "Parser view", text: "See the profile an ATS extracts from your file, and what it misses." },
  { icon: Target, title: "Tailoring plan", text: "The edits that raise your score most, ranked by estimated gain." },
  { icon: Users, title: "Talent screening", text: "Rank up to 1000 resumes against your job rules in minutes." },
  { icon: Lock, title: "Private by design", text: "Files are processed in memory and never stored." },
  { icon: Zap, title: "Resume gate", text: "Assignments and letters are caught before they are scored." },
];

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
  const [prev, setPrev] = useState(null); // previous scan, kept for before/after
  const [mode, setMode] = useState("single"); // single | bulk
  const [bulk, setBulk] = useState(null); // screening result
  const [notResume, setNotResume] = useState(null); // resume-gate result

  const run = async (file, jd, title, force = false) => {
    setLoading(true);
    setError("");
    setNotResume(null);
    try {
      const next = await analyzeResume(file, jd, title, token, force);
      setResult(next);
      refreshMeter();
      setResolved(new Set());
      setActiveId(null);
    } catch (e) {
      if (e?.doc) setNotResume({ ...e.doc, args: [file, jd, title] });
      else setError(e?.message || "Failed to analyze resume.");
    } finally {
      setLoading(false);
    }
  };

  const toggle = (id) =>
    setResolved((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const goHome = () => {
    setResult(null);
    setBulk(null);
    setNotResume(null);
    setError("");
  };

  const toolBtn = "btn-secondary !py-1.5 !px-3 text-sm flex items-center gap-2";
  const onHome = !result && !bulk;

  return (
    <div className="min-h-screen">
      <AnimatePresence>{loading && <LoadingOverlay />}</AnimatePresence>

      {/* ---------- Top bar ---------- */}
      <header className="sticky top-0 z-30 bg-[var(--card)]/90 backdrop-blur border-b border-[var(--card-border)]">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center gap-4">
          <button type="button" onClick={goHome} className="flex items-center gap-2 font-semibold" aria-label={`${APP_NAME} home`}>
            <span className="w-8 h-8 rounded-lg bg-brand flex items-center justify-center text-[var(--btn-text)]">
              <Cpu size={17} />
            </span>
            <span className="text-lg tracking-tight">{APP_NAME}</span>
          </button>

          <div className="ml-auto flex items-center gap-3">
            {meter && meter.tier !== "guest" && (
              <span className="hidden sm:inline text-xs font-semibold text-brand border border-brand/40 rounded-full px-3 py-1">
                {meter.tier === "pro" ? "Pro: unlimited" : `${meter.remaining}/${meter.limit} scans left`}
              </span>
            )}
            {user ? (
              <button type="button" onClick={() => setShowAcct(true)} className={toolBtn}>
                <UserCircle size={16} /> Account
              </button>
            ) : (
              <button type="button" onClick={() => setShowAuth(true)} className={toolBtn}>
                <LogIn size={16} /> Log in
              </button>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main>
        {/* ================= HOME ================= */}
        {onHome && (
          <section className="relative overflow-hidden">
            <div className="bg-grid" />
            <div className="hero-glow" />

            <div className="relative z-10 max-w-6xl mx-auto px-4 pt-14 pb-16">
              {/* Hero */}
              <div className="text-center max-w-3xl mx-auto">
                <motion.span {...fade} className="badge">
                  <Activity size={13} /> Free | Runs on your computer | Nothing is stored
                </motion.span>
                <motion.h1
                  {...fade}
                  transition={{ duration: 0.3, delay: 0.05 }}
                  className="mt-5 text-4xl md:text-6xl font-semibold tracking-tight leading-[1.1]"
                >
                  Resume intelligence for the <span className="gradient-text">ATS era</span>
                </motion.h1>
                <motion.p
                  {...fade}
                  transition={{ duration: 0.3, delay: 0.1 }}
                  className="mt-5 text-lg text-muted"
                >
                  {APP_NAME} shows how applicant tracking systems read a resume, scores it with clear rules, and
                  tells you exactly what to fix. Recruiters can screen hundreds of resumes against a job in minutes.
                </motion.p>

                {/* Mode switch */}
                <motion.div {...fade} transition={{ duration: 0.3, delay: 0.15 }} className="mt-8 flex justify-center">
                  <div className="seg" role="group" aria-label="Choose a tool">
                    {MODES.map((m) => (
                      <button key={m.key} type="button" aria-pressed={mode === m.key} onClick={() => setMode(m.key)}>
                        {m.label}
                      </button>
                    ))}
                  </div>
                </motion.div>
              </div>

              {/* Tool card */}
              <motion.div {...fade} transition={{ duration: 0.3, delay: 0.2 }} className="mt-8 max-w-3xl mx-auto text-left">
                {mode === "single" ? (
                  <>
                    {prev && (
                      <p className="text-sm text-brand mb-3 text-center">
                        Previous score: {prev.overall}. Upload your improved resume to see the comparison.
                      </p>
                    )}
                    {notResume && (
                      <motion.div
                        {...fade}
                        className="card p-5 mb-4 border-l-4"
                        style={{ borderLeftColor: "rgb(var(--amber))" }}
                      >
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
                          <button type="button" className="btn-secondary !py-1.5 text-sm" onClick={() => setNotResume(null)}>
                            Choose another file
                          </button>
                          <button type="button" className="btn-primary !py-1.5 text-sm" onClick={() => run(...notResume.args, true)}>
                            Analyze anyway
                          </button>
                        </div>
                      </motion.div>
                    )}
                    <UploadZone onAnalyze={run} loading={loading} error={error} />
                  </>
                ) : (
                  <RecruiterUpload onDone={(res, topN) => setBulk({ res, topN })} />
                )}
              </motion.div>

              {/* Stats strip */}
              <div className="mt-14 max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-3">
                {STATS.map(([n, l]) => (
                  <div key={l} className="card px-4 py-4 text-center">
                    <p className="text-2xl font-semibold gradient-text">{n}</p>
                    <p className="text-xs text-muted mt-1">{l}</p>
                  </div>
                ))}
              </div>

              {/* Feature grid */}
              <div className="mt-12">
                <h2 className="text-center text-xl font-semibold">Built for job seekers and hiring teams</h2>
                <p className="text-center text-sm text-muted mt-1 mb-6">Everything runs locally with free, open-source tools.</p>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {FEATURES.map(({ icon: Icon, title, text }) => (
                    <div key={title} className="card card-hover p-5">
                      <span className="w-9 h-9 rounded-lg bg-[var(--soft)] text-brand flex items-center justify-center">
                        <Icon size={18} />
                      </span>
                      <p className="font-semibold mt-3">{title}</p>
                      <p className="text-sm text-muted mt-1">{text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ================= TALENT SCREENING RESULTS ================= */}
        {bulk && (
          <div className="max-w-6xl mx-auto px-4 py-8">
            <motion.div {...fade}>
              <ResultsTable res={bulk.res} topN={bulk.topN} onBack={() => setBulk(null)} />
            </motion.div>
          </div>
        )}

        {/* ================= RESUME ANALYZER REPORT ================= */}
        {result && !bulk && (
          <div className="max-w-6xl mx-auto px-4 py-8">
            <motion.div {...fade} className="space-y-6">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-semibold mr-auto">Your resume report</h1>
                <button
                  type="button"
                  onClick={() => {
                    setPrev(result);
                    setResult(null);
                  }}
                  className={toolBtn}
                >
                  <RotateCcw size={15} /> New scan
                </button>
                <button type="button" onClick={() => exportJSON(result)} className={toolBtn}>
                  <FileJson size={15} /> JSON
                </button>
                <button type="button" onClick={() => exportPDF(result, resolved)} className={toolBtn}>
                  <FileDown size={15} /> PDF
                </button>
              </div>

              <div className="card p-6 flex flex-col sm:flex-row items-center gap-8">
                <Gauge value={result.overall} size={170} big />
                <div className="text-center sm:text-left">
                  <p className="text-sm text-muted">Overall ATS compatibility</p>
                  <p className="text-3xl font-semibold" style={{ color: bandColor(result.overall) }}>
                    {result.band}
                  </p>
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
                <ResumePreview
                  pages={result.pages}
                  issues={result.issues}
                  resolved={resolved}
                  activeId={activeId}
                  onSelect={setActiveId}
                />
                <IssuePanel
                  issues={result.issues}
                  resolved={resolved}
                  onToggle={toggle}
                  activeId={activeId}
                  onSelect={setActiveId}
                />
              </div>

              <ATSSimulator view={result.ats_view} />
              <KeywordMatrix keywords={result.keywords} />
              <WhatIf />
            </motion.div>
          </div>
        )}
      </main>

      <AnimatePresence>{showAuth && <AuthModal onClose={() => setShowAuth(false)} />}</AnimatePresence>
      <AnimatePresence>{showAcct && user && <AccountPanel onClose={() => setShowAcct(false)} />}</AnimatePresence>
    </div>
  );
}
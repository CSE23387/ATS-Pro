import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ShieldCheck, RotateCcw, FileJson, FileDown, UserCircle, LogIn, AlertTriangle } from "lucide-react";
import ThemeToggle from "./components/ThemeToggle";
import UploadZone from "./components/UploadZone";
import Gauge from "./components/Gauge";
import SubScores from "./components/SubScores";
import TailorPlan from "./components/TailorPlan";
import ResumePreview from "./components/ResumePreview";
import IssuePanel from "./components/IssuePanel";
import KeywordMatrix from "./components/KeywordMatrix";
import WhatIf from "./components/WhatIf";
import Compare from "./components/Compare";
import LoadingOverlay from "./components/LoadingOverlay";
import RecruiterUpload from "./components/RecruiterUpload";
import ResultsTable from "./components/ResultsTable";
import ATSSimulator from "./components/ATSSimulator";
import AuthModal from "./components/AuthModal";
import AccountPanel from "./components/AccountPanel";
import { useAuth } from "./lib/auth";
import { analyzeResume, bandColor } from "./lib/api";
import { exportJSON, exportPDF } from "./lib/export";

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
  const [bulk, setBulk] = useState(null); // recruiter ranking result
  const [notResume, setNotResume] = useState(null); // gate result when a file does not look like a resume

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
      if (n.has(id)) {
        n.delete(id);
      } else {
        n.add(id);
      }
      return n;
    });

  return (
    <div className="min-h-screen relative overflow-hidden">
      <AnimatePresence>{loading && <LoadingOverlay />}</AnimatePresence>

      {/* Floating neon blobs (decor) */}
      <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-neon-cyan/20 blur-3xl animate-float" />
      <div className="absolute bottom-0 -right-24 w-96 h-96 rounded-full bg-neon-violet/20 blur-3xl animate-float" />

      <header className="relative z-10 flex items-center justify-between px-6 py-5 max-w-6xl mx-auto">
        <div className="flex items-center gap-2 font-bold text-lg">
          <ShieldCheck className="text-neon-cyan" /> ResumeATS
        </div>
        <div className="flex items-center gap-3">
          {result && !bulk && (
            <>
              <button
                type="button"
                onClick={() => exportJSON(result)}
                className="glass px-3 py-2 text-sm flex items-center gap-2 hover:shadow-glow"
              >
                <FileJson size={16} /> JSON
              </button>
              <button
                type="button"
                onClick={() => exportPDF(result, resolved)}
                className="glass px-3 py-2 text-sm flex items-center gap-2 hover:shadow-glow"
              >
                <FileDown size={16} /> PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  setPrev(result);
                  setResult(null);
                }}
                className="glass px-3 py-2 text-sm flex items-center gap-2 hover:shadow-glow"
              >
                <RotateCcw size={16} /> New scan
              </button>
            </>
          )}
          {meter && meter.tier !== "guest" && (
            <span className="glass px-3 py-2 text-xs font-semibold text-neon-cyan">
              {meter.tier === "pro" ? "PRO · unlimited" : `${meter.remaining}/${meter.limit} scans left`}
            </span>
          )}
          {user ? (
            <button
              type="button"
              onClick={() => setShowAcct(true)}
              className="glass px-3 py-2 text-sm flex items-center gap-2 hover:shadow-glow"
            >
              <UserCircle size={16} /> Account
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowAuth(true)}
              className="glass px-3 py-2 text-sm flex items-center gap-2 hover:shadow-glow"
            >
              <LogIn size={16} /> Log in
            </button>
          )}
          <ThemeToggle />
        </div>
      </header>

      <main className="relative z-10 max-w-6xl mx-auto px-6 pb-16">
        <AnimatePresence mode="wait">
          {bulk ? (
            <motion.div key="bulk" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <ResultsTable res={bulk.res} topN={bulk.topN} onBack={() => setBulk(null)} />
            </motion.div>
          ) : !result ? (
            /* Upload screen (single resume or recruiter folder) */
            <motion.div
              key="up"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-3xl mx-auto text-center pt-10"
            >
              <h1 className="text-4xl md:text-6xl font-bold neon-text leading-tight">
                Beat the ATS. Land the interview.
              </h1>
              <p className="mt-5 mb-10 text-muted text-lg">
                Upload your resume and get an explainable ATS score with concrete fixes.
              </p>
              {prev && (
                <p className="-mt-6 mb-6 text-sm text-neon-cyan">
                  Previous score: {prev.overall}. Upload your improved resume to see the comparison.
                </p>
              )}
              <div className="flex justify-center gap-2 mb-5">
                {[
                  ["single", "Single resume"],
                  ["bulk", "Recruiter: bulk ranking"],
                ].map(([k, l]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setMode(k)}
                    className={`glass px-4 py-2 text-sm ${mode === k ? "shadow-glow text-neon-cyan" : ""}`}
                  >
                    {l}
                  </button>
                ))}
              </div>
              {notResume && mode === "single" && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                            className="glass p-5 mb-5 text-left border border-band-amber/60">
                  <p className="font-semibold flex items-center gap-2 text-band-amber">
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
                    <button className="glass px-4 py-2 text-sm" onClick={() => setNotResume(null)}>Choose another file</button>
                    <button className="btn-neon !py-2 text-sm" onClick={() => run(...notResume.args, true)}>Analyze anyway</button>
                  </div>
                </motion.div>
              )}
              {mode === "single" ? (
                <UploadZone onAnalyze={run} loading={loading} error={error} />
              ) : (
                <RecruiterUpload onDone={(res, topN) => setBulk({ res, topN })} />
              )}
            </motion.div>
          ) : (
            /* Single-resume report */
            <motion.div
              key="res"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              {/* Overall gauge */}
              <div className="glass p-6 flex flex-col md:flex-row items-center justify-center gap-8">
                <Gauge value={result.overall} size={220} big />
                <div className="text-center md:text-left">
                  <p className="text-sm text-muted">Overall ATS compatibility</p>
                  <p className="text-4xl font-bold" style={{ color: bandColor(result.overall) }}>
                    {result.band}
                  </p>
                  <p className="mt-2 text-sm text-muted">
                    {result.stats.pages} page(s) · {result.stats.words} words · {result.issues.length} issues
                  </p>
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
          )}
        </AnimatePresence>
      </main>

      <AnimatePresence>{showAuth && <AuthModal onClose={() => setShowAuth(false)} />}</AnimatePresence>
      <AnimatePresence>{showAcct && user && <AccountPanel onClose={() => setShowAcct(false)} />}</AnimatePresence>
    </div>
  );
}
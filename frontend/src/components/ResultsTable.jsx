import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Download, FileDown, Search, ChevronDown, CheckCircle2, AlertTriangle, Mail, Phone, Link2 } from "lucide-react";
import { bandColor } from "../lib/api";
import { exportCSV, exportShortlistPDF } from "../lib/rankExport";

const LABEL = { keywords: "Keyword fit", experience: "Experience fit", impact: "Impact & verbs", quality: "Resume quality" };

/* Props: res ({ranked, failed, summary}), topN, jobTitle, onBack() */
export default function ResultsTable({ res, topN, jobTitle = "", onBack }) {
  const ranked = res?.ranked ?? [];
  const failed = res?.failed ?? [];
  const summary = res?.summary ?? { total: 0, ranked: 0, eligible: 0 };

  const [selected, setSelected] = useState(() => new Set(ranked.filter((r) => r.selected).map((r) => r.file)));
  const [names, setNames] = useState({});
  const [open, setOpen] = useState(null);
  const [q, setQ] = useState("");
  const [onlySel, setOnlySel] = useState(false);
  const [showFailed, setShowFailed] = useState(false);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return ranked.filter((r) => {
      if (onlySel && !selected.has(r.file)) return false;
      if (!s) return true;
      const hay = [names[r.file] ?? r.candidate.name, r.candidate.email, r.file, ...r.candidate.skills].join(" ").toLowerCase();
      return hay.includes(s);
    });
  }, [ranked, q, onlySel, selected, names]);

  const toggle = (f) => setSelected((s) => { const n = new Set(s); n.has(f) ? n.delete(f) : n.add(f); return n; });
  const label = (r) => names[r.file] ?? r.candidate.name;

  return (
    <div className="space-y-5">
      {/* Summary and actions */}
      <div className="glass p-5 flex flex-wrap items-center gap-4">
        <button onClick={onBack} className="glass px-3 py-2 text-sm flex items-center gap-2 hover:shadow-glow">
          <ArrowLeft size={16} /> New batch
        </button>
        <div className="flex-1 min-w-[220px]">
          <p className="font-semibold">Ranked {summary.ranked} of {summary.total} resumes</p>
          <p className="text-xs text-muted">
            {summary.eligible} eligible | {selected.size} selected (Top {topN} suggested) |{" "}
            {failed.length > 0 ? (
              <button className="underline" onClick={() => setShowFailed(!showFailed)}>{failed.length} skipped or unreadable</button>
            ) : "0 skipped or unreadable"}
          </p>
        </div>
        <button onClick={() => exportCSV(ranked, names, selected, true)} className="glass px-3 py-2 text-sm flex items-center gap-2 hover:shadow-glow">
          <Download size={16} /> Shortlist CSV
        </button>
        <button onClick={() => exportCSV(ranked, names, selected, false)} className="glass px-3 py-2 text-sm flex items-center gap-2 hover:shadow-glow">
          <Download size={16} /> All CSV
        </button>
        <button onClick={() => exportShortlistPDF(ranked, names, selected, jobTitle)} className="glass px-3 py-2 text-sm flex items-center gap-2 hover:shadow-glow">
          <FileDown size={16} /> Shortlist PDF
        </button>
      </div>

      {showFailed && (
        <div className="glass p-4 text-sm">
          <p className="font-semibold mb-2">Skipped or unreadable files</p>
          {failed.map((f) => <p key={f.file} className="text-muted"><b>{f.file}</b>: {f.error}</p>)}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="glass flex items-center gap-2 px-3 py-2 flex-1 min-w-[220px]">
          <Search size={16} className="text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email or skill"
                 className="bg-transparent outline-none text-sm w-full" />
        </div>
        <label className="text-sm flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={onlySel} onChange={(e) => setOnlySel(e.target.checked)} /> Selected only
        </label>
      </div>

      {/* Rows */}
      <div className="space-y-2">
        {rows.map((r, idx) => {
          const sel = selected.has(r.file);
          const isOpen = open === r.file;
          return (
            <motion.div key={r.file} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(idx, 12) * 0.03 }}
                        className={`glass overflow-hidden ${sel ? "ring-1 ring-neon-cyan/60" : ""}`}>
              <div className="flex items-center gap-3 p-3 cursor-pointer" onClick={() => setOpen(isOpen ? null : r.file)}>
                <input type="checkbox" checked={sel} onClick={(e) => e.stopPropagation()} onChange={() => toggle(r.file)}
                       aria-label="Select candidate" />
                <span className="w-8 text-center text-sm font-bold text-muted">#{r.rank}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{label(r) || <span className="text-muted italic">(name not found)</span>}</p>
                  <p className="text-xs text-muted truncate">{r.candidate.email || r.file}</p>
                  {r.doc?.level === "uncertain" && (
                    <p className="text-xs text-band-amber">Check: may not be a resume ({r.doc.confidence}%)</p>
                  )}
                </div>
                <span className="hidden md:block text-xs text-muted w-28 text-right">{r.candidate.degree}<br />{r.candidate.experience_years} yrs</span>
                <span className={`hidden sm:flex items-center gap-1 text-xs ${r.eligible ? "text-band-green" : "text-band-amber"}`}
                      title={r.reasons.join("; ")}>
                  {r.eligible ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}{r.eligible ? "Eligible" : "Not eligible"}
                </span>
                <div className="w-24">
                  <p className="text-right font-bold" style={{ color: bandColor(r.score) }}>{r.score}</p>
                  <div className="h-1.5 rounded-full bg-white/10">
                    <div className="h-full rounded-full" style={{ width: `${r.score}%`, background: bandColor(r.score) }} />
                  </div>
                </div>
                <ChevronDown size={16} className={`transition-transform ${isOpen ? "rotate-180" : ""}`} />
              </div>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <div className="px-4 pb-4 grid md:grid-cols-2 gap-5 text-sm">
                      <div className="space-y-3">
                        <label className="block text-xs text-muted">Name (correct it if the guess is wrong)
                          <input value={label(r) || ""} onChange={(e) => setNames({ ...names, [r.file]: e.target.value })}
                                 className="glass w-full px-3 py-2 mt-1 text-sm bg-transparent outline-none focus:shadow-glow" />
                        </label>
                        <div className="space-y-1 text-muted">
                          {r.candidate.email && <p className="flex items-center gap-2"><Mail size={14} /> {r.candidate.email}</p>}
                          {r.candidate.phone && <p className="flex items-center gap-2"><Phone size={14} /> {r.candidate.phone}</p>}
                          {r.candidate.linkedin && <p className="flex items-center gap-2"><Link2 size={14} /> {r.candidate.linkedin}</p>}
                          {r.candidate.github && <p className="flex items-center gap-2"><Link2 size={14} /> {r.candidate.github}</p>}
                          <p>Education: {r.candidate.education.join(" | ") || "not found"}</p>
                          <p className="text-xs">File: {r.file}</p>
                        </div>
                        {r.reasons.length > 0 && (
                          <div className="rounded-xl border border-band-amber/50 p-2 text-band-amber text-xs">
                            {r.reasons.map((x) => <p key={x}>{x}</p>)}
                          </div>
                        )}
                      </div>
                      <div className="space-y-3">
                        <p className="font-semibold">Why this score</p>
                        {Object.entries(r.breakdown).map(([k, v]) => (
                          <div key={k}>
                            <p className="text-xs flex justify-between"><span>{LABEL[k]} (weight {v.weight}%)</span><b>{v.score}</b></p>
                            <div className="h-1.5 rounded-full bg-white/10">
                              <div className="h-full rounded-full bg-gradient-to-r from-neon-cyan to-neon-violet" style={{ width: `${v.score}%` }} />
                            </div>
                          </div>
                        ))}
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {r.matched.map((t) => <span key={t} className="px-2 py-0.5 rounded-full text-xs bg-band-green/15 border border-band-green/50 text-band-green">{t}</span>)}
                          {r.missing.map((t) => <span key={t} className="px-2 py-0.5 rounded-full text-xs bg-band-red/10 border border-band-red/40 text-band-red">{t}</span>)}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
        {!rows.length && <div className="glass p-6 text-center text-muted text-sm">No candidates match the filter.</div>}
      </div>
    </div>
  );
}
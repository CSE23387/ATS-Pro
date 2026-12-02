import { motion } from "framer-motion";
import { ScanSearch, CheckCircle2, XCircle, AlertTriangle, Briefcase, GraduationCap, Wrench } from "lucide-react";
import Gauge from "./Gauge";

/* "How an ATS sees you": the structured profile a parser extracted. Props: view (result.ats_view) */
export default function ATSSimulator({ view }) {
  if (!view) return null;
  const rec = new Set(view.skills.recognized.map((s) => s.toLowerCase()));
  const isRec = (s) => rec.has(s.toLowerCase());

  return (
    <div className="glass p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="font-semibold flex items-center gap-2"><ScanSearch size={18} className="text-neon-cyan" /> ATS simulator</h3>
          <p className="text-sm text-muted">The profile a parser would store from your resume. Red rows are data it could not read.</p>
        </div>
        <Gauge value={view.quality} size={84} label="Parse quality" />
      </div>

      <div className="grid md:grid-cols-[260px_1fr] gap-5">
        {/* Extracted fields */}
        <div className="space-y-2">
          {view.fields.map((f, i) => (
            <motion.div key={f.label} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                        className={`rounded-xl border px-3 py-2 flex items-start gap-2 text-sm ${f.ok ? "border-band-green/40" : "border-band-red/50 bg-band-red/5"}`}>
              {f.ok ? <CheckCircle2 size={16} className="text-band-green mt-0.5 shrink-0" /> : <XCircle size={16} className="text-band-red mt-0.5 shrink-0" />}
              <div className="min-w-0">
                <p className="text-xs text-muted">{f.label}</p>
                <p className="truncate font-medium">{f.value || "not found"}</p>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="space-y-4">
          {/* Experience timeline */}
          <div>
            <p className="text-sm font-semibold flex items-center gap-2 mb-2"><Briefcase size={15} className="text-neon-violet" /> Experience timeline
              <span className="text-xs text-muted font-normal">({view.years} yrs counted)</span></p>
            {view.experience.length ? (
              <div className="border-l-2 border-neon-violet/40 pl-4 space-y-2">
                {view.experience.map((e, i) => (
                  <div key={i} className="text-sm">
                    <p className="font-medium">{e.title}</p>
                    <p className="text-xs text-muted">{e.dates} | {e.bullets} bullet(s) captured</p>
                  </div>
                ))}
              </div>
            ) : <p className="text-sm text-band-red">No dated roles found.</p>}
          </div>

          {/* Education */}
          <div>
            <p className="text-sm font-semibold flex items-center gap-2 mb-2"><GraduationCap size={15} className="text-neon-cyan" /> Education</p>
            {view.education.length ? view.education.map((e, i) => <p key={i} className="text-sm">{e}</p>)
              : <p className="text-sm text-band-red">Not recognized.</p>}
          </div>

          {/* Skills */}
          <div>
            <p className="text-sm font-semibold flex items-center gap-2 mb-2"><Wrench size={15} className="text-neon-pink" /> Skills read
              <span className="text-xs text-muted font-normal">(green = recognized by the keyword engine)</span></p>
            <div className="flex flex-wrap gap-1.5">
              {view.skills.listed.map((s) => (
                <span key={s} className={`px-2 py-0.5 rounded-full text-xs border ${isRec(s)
                  ? "bg-band-green/15 border-band-green/50 text-band-green" : "border-white/15 text-muted"}`}>{s}</span>
              ))}
              {!view.skills.listed.length && <span className="text-sm text-band-red">No skills list read.</span>}
            </div>
          </div>
        </div>
      </div>

      {view.warnings.length > 0 && (
        <div className="mt-4 rounded-xl border border-band-amber/50 p-3 space-y-1">
          {view.warnings.map((w) => (
            <p key={w} className="text-sm text-band-amber flex items-start gap-2"><AlertTriangle size={14} className="mt-0.5 shrink-0" /> {w}</p>
          ))}
        </div>
      )}
    </div>
  );
}
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, CheckCircle2, Circle, Wrench } from "lucide-react";

const SEV = { high: "#cc1016", medium: "#b87100", low: "#0a66c2" }; // muted, professional severity colours
const CATS = {
  keywords: "Keywords", impact: "Impact & Verbs", formatting: "ATS Formatting",
  completeness: "Completeness", readability: "Readability",
};

/* Collapsible panels grouped by category, with "Mark resolved" toggles.
   Props: issues, resolved (Set), onToggle(id), activeId, onSelect(id) */
export default function IssuePanel({ issues, resolved, onToggle, activeId, onSelect }) {
  const [open, setOpen] = useState({});

  // Auto-open the category of the issue selected from the preview
  useEffect(() => {
    const it = issues.find((i) => i.id === activeId);
    if (it) setOpen((o) => ({ ...o, [it.cat]: true }));
  }, [activeId, issues]);

  const groups = Object.keys(CATS)
    .map((c) => ({ cat: c, list: issues.filter((i) => i.cat === c) }))
    .filter((g) => g.list.length);

  if (!groups.length)
    return <div className="glass p-6 text-center">No issues found. Great resume!</div>;

  return (
    <div className="space-y-3">
      {groups.map(({ cat, list }) => {
        const left = list.filter((i) => !resolved.has(i.id)).length;
        const isOpen = !!open[cat];
        return (
          <div key={cat} className="glass overflow-hidden">
            <button onClick={() => setOpen({ ...open, [cat]: !isOpen })}
                    className="w-full flex items-center justify-between p-4 text-left">
              <span className="font-semibold">{CATS[cat]}</span>
              <span className="flex items-center gap-3 text-sm text-muted">
                {left} open
                <ChevronDown size={18} className={`transition-transform ${isOpen ? "rotate-180" : ""}`} />
              </span>
            </button>

            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <div className="px-4 pb-4 space-y-3">
                    {list.map((i) => {
                      const done = resolved.has(i.id);
                      return (
                        <div key={i.id} onClick={() => onSelect?.(i.id)}
                             className={`rounded-xl p-3 border cursor-pointer transition-all ${done ? "opacity-50" : ""}`}
                             style={{
                               borderColor: `${SEV[i.sev]}${activeId === i.id ? "" : "55"}`,
                               boxShadow: activeId === i.id ? `0 0 14px ${SEV[i.sev]}66` : "none",
                             }}>
                          <div className="flex items-start gap-2">
                            <span className="mt-1.5 w-2 h-2 rounded-full shrink-0" style={{ background: SEV[i.sev] }} />
                            <p className={`text-sm font-medium flex-1 ${done ? "line-through" : ""}`}>{i.msg}</p>
                            <button onClick={(e) => { e.stopPropagation(); onToggle(i.id); }}
                                    aria-label="Mark resolved" className="shrink-0">
                              {done ? <CheckCircle2 size={18} className="text-band-green" /> : <Circle size={18} className="text-muted" />}
                            </button>
                          </div>
                          <p className="mt-2 ml-4 text-sm text-muted flex items-start gap-2">
                            <Wrench size={14} className="mt-0.5 shrink-0 text-neon-cyan" /> {i.fix}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, FileText } from "lucide-react";

const SEV = { high: "#cc1016", medium: "#b87100", low: "#0a66c2" }; // muted, professional severity colours
const IMG_SCALE = 1.5; // must match the zoom used in parser.py

/* Page images with highlight boxes on problem lines + ATS plain-text toggle.
   Props: pages (result.pages), issues (result.issues), resolved (Set of ids), activeId, onSelect(id) */
export default function ResumePreview({ pages, issues, resolved = new Set(), activeId, onSelect }) {
  const [plain, setPlain] = useState(false);

  return (
    <div className="glass p-4">
      {/* Toggle */}
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold">{plain ? "What the ATS sees" : "Resume preview"}</h3>
        <button onClick={() => setPlain(!plain)}
                className="glass px-3 py-1.5 text-sm flex items-center gap-2 hover:shadow-glow transition-all">
          {plain ? <><Eye size={14} /> Visual</> : <><FileText size={14} /> ATS text view</>}
        </button>
      </div>

      <AnimatePresence mode="wait">
        {plain ? (
          <motion.pre key="t" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className="font-mono text-xs whitespace-pre-wrap max-h-[75vh] overflow-auto p-4 rounded-xl bg-black/30">
            {pages.map((p) => p.text).join("\n\n--- page break ---\n\n")}
          </motion.pre>
        ) : (
          <motion.div key="v" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className="space-y-4 max-h-[75vh] overflow-auto">
            {pages.map((pg, pi) => (
              <div key={pi} className="relative w-full rounded-lg overflow-hidden shadow-lg">
                <img src={pg.img} alt={`Page ${pi + 1}`} className="w-full block" draggable={false} />
                {/* Highlight boxes as % of page size, so they scale with the image */}
                {issues.filter((i) => i.box && i.box.page === pi).map((i) => {
                  const done = resolved.has(i.id);
                  const active = activeId === i.id;
                  return (
                    <motion.div key={i.id} onClick={() => onSelect?.(i.id)}
                      animate={{ opacity: done ? 0.15 : 1 }}
                      title={i.msg}
                      className="absolute cursor-pointer rounded-sm"
                      style={{
                        left: `${(i.box.x0 / pg.w) * 100}%`,
                        top: `${(i.box.y0 / pg.h) * 100}%`,
                        width: `${((i.box.x1 - i.box.x0) / pg.w) * 100}%`,
                        height: `${((i.box.y1 - i.box.y0) / pg.h) * 100}%`,
                        background: `${SEV[i.sev]}${active ? "55" : "30"}`,
                        outline: `2px solid ${SEV[i.sev]}`,
                        boxShadow: active ? `0 0 14px ${SEV[i.sev]}` : "none",
                      }} />
                  );
                })}
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

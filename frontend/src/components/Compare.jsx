import { motion } from "framer-motion";
import { ArrowUp, ArrowDown, Minus, X } from "lucide-react";

const NAMES = { keywords: "Keywords", impact: "Impact", formatting: "Formatting",
                completeness: "Completeness", readability: "Readability" };

// One coloured delta chip: green up, red down, grey same
function Delta({ d }) {
  const c = d > 0 ? "text-band-green" : d < 0 ? "text-band-red" : "text-muted";
  const I = d > 0 ? ArrowUp : d < 0 ? ArrowDown : Minus;
  return <span className={`flex items-center gap-0.5 font-semibold ${c}`}><I size={14} />{d > 0 ? "+" : ""}{d}</span>;
}

/* Before/after card. Props: prev (older result), now (new result), onClose() */
export default function Compare({ prev, now, onClose }) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="glass p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold">Before vs after</h3>
        <button onClick={onClose} aria-label="Dismiss" className="p-1 rounded-full hover:bg-red-500/20"><X size={16} /></button>
      </div>

      <div className="flex items-center justify-center gap-6 mb-5">
        <div className="text-center"><p className="text-xs text-muted">Before</p><p className="text-3xl font-bold">{prev.overall}</p></div>
        <span className="text-2xl text-muted">→</span>
        <div className="text-center"><p className="text-xs text-muted">After</p><p className="text-3xl font-bold neon-text">{now.overall}</p></div>
        <div className="text-xl"><Delta d={now.overall - prev.overall} /></div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-6 gap-3 text-sm">
        {Object.keys(NAMES).map((k) => (
          <div key={k} className="rounded-xl border border-white/10 p-3 text-center">
            <p className="text-xs text-muted">{NAMES[k]}</p>
            <p>{prev.scores[k]} → {now.scores[k]}</p>
            <Delta d={now.scores[k] - prev.scores[k]} />
          </div>
        ))}
        <div className="rounded-xl border border-white/10 p-3 text-center">
          <p className="text-xs text-muted">Issues</p>
          <p>{prev.issues.length} → {now.issues.length}</p>
          <Delta d={prev.issues.length - now.issues.length} />
        </div>
      </div>
    </motion.div>
  );
}
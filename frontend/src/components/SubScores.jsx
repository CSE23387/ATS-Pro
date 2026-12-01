import { motion } from "framer-motion";
import { KeyRound, Zap, LayoutTemplate, ListChecks, BookOpen } from "lucide-react";
import Gauge from "./Gauge";

// key -> label, icon, weight (matches backend WEIGHTS)
const ITEMS = [
  { key: "keywords", label: "Keywords & JD", icon: KeyRound, w: "30%" },
  { key: "impact", label: "Impact & Verbs", icon: Zap, w: "25%" },
  { key: "formatting", label: "ATS Formatting", icon: LayoutTemplate, w: "20%" },
  { key: "completeness", label: "Completeness", icon: ListChecks, w: "15%" },
  { key: "readability", label: "Readability", icon: BookOpen, w: "10%" },
];

/* Row of 5 sub-score gauges with staggered entrance animation. */
export default function SubScores({ scores }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
      {ITEMS.map(({ key, label, icon: Icon, w }, i) => (
        <motion.div
          key={key}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 * i, duration: 0.5 }}
          whileHover={{ y: -6 }}
          className="glass p-4 flex flex-col items-center hover:shadow-glow transition-shadow"
        >
          <Gauge value={scores[key] ?? 0} size={100} />
          <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-center">
            <Icon size={14} className="text-neon-cyan" /> {label}
          </p>
          <span className="text-xs text-muted">weight {w}</span>
        </motion.div>
      ))}
    </div>
  );
}
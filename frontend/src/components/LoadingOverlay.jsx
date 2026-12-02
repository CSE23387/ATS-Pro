import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ScanLine } from "lucide-react";

// Friendly rotating status lines (cosmetic; they mirror the real pipeline steps)
const STEPS = [
  "Reading your resume...",
  "Detecting sections and contact info...",
  "Checking ATS formatting...",
  "Matching keywords...",
  "Scoring impact and readability...",
];

/* Full-screen glass overlay with a scanning beam while /api/analyze runs. */
export default function LoadingOverlay() {
  const [i, setI] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % STEPS.length), 1100);
    return () => clearInterval(t);
  }, []);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="glass p-8 w-[320px] text-center">
        {/* Mini "document" with a moving scan beam */}
        <div className="relative mx-auto w-28 h-36 rounded-lg border border-neon-cyan/50 overflow-hidden bg-white/5">
          {[...Array(7)].map((_, k) => (
            <div key={k} className="h-1.5 mx-3 mt-3 rounded bg-neon-violet/40" style={{ width: `${55 + ((k * 17) % 40)}%` }} />
          ))}
          <div className="absolute left-0 right-0 h-1 bg-neon-cyan shadow-glow animate-scan" />
        </div>

        <ScanLine className="mx-auto mt-5 text-neon-cyan animate-pulse" />
        <motion.p key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                  className="mt-2 text-sm font-medium">{STEPS[i]}</motion.p>
      </div>
    </motion.div>
  );
}
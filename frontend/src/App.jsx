import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ShieldCheck, Sparkles } from "lucide-react";
import ThemeToggle from "./components/ThemeToggle";

const API = "http://127.0.0.1:8000";

export default function App() {
  const [status, setStatus] = useState("checking"); // checking | online | offline

  // Ping the backend once on load
  useEffect(() => {
    fetch(`${API}/api/health`)
      .then((r) => r.json())
      .then(() => setStatus("online"))
      .catch(() => setStatus("offline"));
  }, []);

  const dot = {
    checking: "bg-amber-400",
    online: "bg-band-green",
    offline: "bg-band-red",
  }[status];

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Floating neon blobs (decor) */}
      <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-neon-cyan/20 blur-3xl animate-float" />
      <div className="absolute bottom-0 -right-24 w-96 h-96 rounded-full bg-neon-violet/20 blur-3xl animate-float" />

      {/* Top bar */}
      <header className="relative z-10 flex items-center justify-between px-6 py-5 max-w-6xl mx-auto">
        <div className="flex items-center gap-2 font-bold text-lg">
          <ShieldCheck className="text-neon-cyan" /> ResumeATS
        </div>
        <ThemeToggle />
      </header>

      {/* Hero */}
      <main className="relative z-10 max-w-3xl mx-auto px-6 pt-16 text-center">
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="text-4xl md:text-6xl font-bold neon-text leading-tight"
        >
          Beat the ATS. Land the interview.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.7 }}
          className="mt-5 text-muted text-lg"
        >
          Upload your resume and get an explainable ATS score with concrete fixes.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5 }}
          className="glass mt-12 p-8"
        >
          <Sparkles className="mx-auto text-neon-violet mb-3" />
          <p className="font-semibold">v0 setup complete</p>
          <p className="mt-2 text-sm text-muted flex items-center justify-center gap-2">
            <span className={`inline-block w-2.5 h-2.5 rounded-full ${dot} animate-pulse`} />
            Backend: {status}
          </p>
        </motion.div>
      </main>
    </div>
  );
}
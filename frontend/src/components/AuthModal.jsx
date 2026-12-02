import { useState } from "react";
import { motion } from "framer-motion";
import { X, Loader2, LogIn, UserPlus } from "lucide-react";
import { useAuth } from "../lib/auth";

/* Login / register modal. Props: onClose() */
export default function AuthModal({ onClose }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const go = async () => {
    setBusy(true); setErr("");
    try {
      await (mode === "login" ? login(email, pw) : register(email, pw));
      onClose();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const field = "glass w-full px-4 py-3 text-sm bg-transparent outline-none focus:shadow-glow";

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={onClose}
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <motion.div initial={{ scale: 0.92, y: 20 }} animate={{ scale: 1, y: 0 }} onClick={(e) => e.stopPropagation()}
                  className="glass p-7 w-full max-w-sm">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-xl font-bold neon-text">{mode === "login" ? "Welcome back" : "Create account"}</h3>
          <button onClick={onClose} aria-label="Close" className="p-1 rounded-full hover:bg-red-500/20"><X size={18} /></button>
        </div>

        <div className="space-y-3">
          <input className={field} type="email" placeholder="Email" value={email}
                 onChange={(e) => setEmail(e.target.value)} />
          <input className={field} type="password" placeholder="Password (6+ characters)" value={pw}
                 onChange={(e) => setPw(e.target.value)} onKeyDown={(e) => e.key === "Enter" && go()} />
        </div>

        {err && <p className="mt-3 text-sm text-band-red">{err}</p>}

        <button onClick={go} disabled={busy || !email || !pw}
                className="btn-neon w-full mt-5 flex items-center justify-center gap-2 disabled:opacity-40">
          {busy ? <Loader2 className="animate-spin" size={18} /> : mode === "login" ? <LogIn size={18} /> : <UserPlus size={18} />}
          {mode === "login" ? "Log in" : "Sign up"}
        </button>

        <p className="mt-4 text-center text-sm text-muted">
          {mode === "login" ? "No account?" : "Already registered?"}{" "}
          <button className="text-neon-cyan font-semibold"
                  onClick={() => { setMode(mode === "login" ? "register" : "login"); setErr(""); }}>
            {mode === "login" ? "Sign up" : "Log in"}
          </button>
        </p>
      </motion.div>
    </motion.div>
  );
}
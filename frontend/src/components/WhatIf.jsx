import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { FlaskConical, Check, X, Sparkles, Loader2 } from "lucide-react";
import Gauge from "./Gauge";

const API = "http://127.0.0.1:8000";

/* What-If sandbox: type or paste one bullet, see its score update live (debounced 400 ms). */
export default function WhatIf() {
  const [text, setText] = useState("Responsible for managing the database");
  const [res, setRes] = useState(null);
  const [err, setErr] = useState("");
  const [aiOn, setAiOn] = useState(false);
  const [busy, setBusy] = useState(false);

  // Show the rewrite button only if the backend has Ollama enabled
  useEffect(() => {
    fetch(`${API}/api/rewrite/status`)
      .then((r) => r.json())
      .then((d) => setAiOn(Boolean(d?.enabled)))
      .catch(() => {});
  }, []);

  const rewrite = async () => {
    setBusy(true);
    setErr("");
    try {
      const r = await fetch(`${API}/api/rewrite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.detail || "Rewrite failed.");
      setText(d.text); // the live scorer re-scores it automatically
    } catch (e) {
      setErr(e?.message || "Rewrite failed.");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!text.trim()) {
      setRes(null);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`${API}/api/whatif`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        });
        setRes(await r.json());
        setErr("");
      } catch {
        setErr("Cannot reach the server.");
      }
    }, 400);
    return () => clearTimeout(t);
  }, [text]);

  return (
    <div className="glass p-5">
      <h3 className="font-semibold flex items-center gap-2 mb-1">
        <FlaskConical size={18} className="text-neon-violet" /> What-If bullet sandbox
      </h3>
      <p className="text-sm text-muted mb-4">Rewrite a weak bullet and watch its score rise live.</p>

      <div className="grid md:grid-cols-[1fr_auto] gap-5 items-start">
        <div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={4}
            placeholder="e.g. Built a REST API serving 10k users, cutting latency by 40%"
            className="glass w-full px-4 py-3 text-sm bg-transparent outline-none focus:shadow-glow resize-none"
          />
          <p className="text-xs text-muted mt-1">{res?.words ?? 0} words</p>
          {aiOn && (
            <button
              type="button"
              onClick={rewrite}
              disabled={busy || !text.trim()}
              className="glass mt-2 px-3 py-1.5 text-sm flex items-center gap-2 hover:shadow-glow disabled:opacity-40"
            >
              {busy ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Sparkles size={14} className="text-neon-violet" />
              )}
              AI rewrite (local)
            </button>
          )}
          {err && <p className="text-sm text-band-red mt-1">{err}</p>}

          <div className="mt-3 space-y-2">
            {res?.checks?.map((c) => (
              <motion.div key={c.label} layout className="flex items-start gap-2 text-sm">
                {c.ok ? (
                  <Check size={16} className="text-band-green mt-0.5 shrink-0" />
                ) : (
                  <X size={16} className="text-band-red mt-0.5 shrink-0" />
                )}
                <div>
                  <span className={c.ok ? "" : "font-medium"}>{c.label}</span>
                  {!c.ok && <p className="text-xs text-muted">{c.tip}</p>}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
        <Gauge value={res?.score ?? 0} size={130} label="Bullet score" />
      </div>
    </div>
  );
}
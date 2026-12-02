import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { X, History, Crown, BarChart3, LogOut, Loader2 } from "lucide-react";
import { useAuth } from "../lib/auth";
import { bandColor } from "../lib/api";

/* Slide-in drawer with 3 tabs: History, Plan (mock upgrade), Admin (admins only). Props: onClose() */
export default function AccountPanel({ onClose }) {
  const { user, meter, api, refreshMeter, logout } = useAuth();
  const [tab, setTab] = useState("history");
  const [rows, setRows] = useState(null);
  const [stats, setStats] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (tab === "history") api("/api/history").then(setRows).catch((e) => setErr(e.message));
    if (tab === "admin") api("/api/admin/stats").then(setStats).catch((e) => setErr(e.message));
  }, [tab]); // eslint-disable-line

  const switchPlan = async (path) => {
    setBusy(true); setErr("");
    try { await api(path, { method: "POST" }); window.location.reload(); } // reload refreshes user + meter
    catch (e) { setErr(e.message); setBusy(false); }
  };

  const tabs = [
    { k: "history", label: "History", icon: History },
    { k: "plan", label: "Plan", icon: Crown },
    ...(user.is_admin ? [{ k: "admin", label: "Admin", icon: BarChart3 }] : []),
  ];
  const maxDay = Math.max(1, ...(stats?.per_day || []).map((d) => d.count));

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}
                className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex justify-end">
      <motion.aside initial={{ x: 420 }} animate={{ x: 0 }} exit={{ x: 420 }} transition={{ type: "spring", damping: 26 }}
                    onClick={(e) => e.stopPropagation()}
                    className="glass !rounded-r-none w-full max-w-md h-full overflow-auto p-6">
        <div className="flex items-center justify-between mb-1">
          <h3 className="font-bold text-lg neon-text">Account</h3>
          <button onClick={onClose} aria-label="Close" className="p-1 rounded-full hover:bg-red-500/20"><X size={18} /></button>
        </div>
        <p className="text-sm text-muted mb-4">{user.email} · <b className="uppercase">{user.tier}</b></p>

        <div className="flex gap-2 mb-5">
          {tabs.map(({ k, label, icon: I }) => (
            <button key={k} onClick={() => { setTab(k); setErr(""); }}
                    className={`glass px-3 py-2 text-sm flex items-center gap-1.5 ${tab === k ? "shadow-glow text-neon-cyan" : ""}`}>
              <I size={14} /> {label}
            </button>
          ))}
        </div>

        {err && <p className="text-sm text-band-red mb-3">{err}</p>}

        {/* History */}
        {tab === "history" && (rows === null ? <Loader2 className="animate-spin mx-auto" /> :
          !rows.length ? <p className="text-sm text-muted">No scans yet. Analyze a resume while logged in.</p> :
          <div className="space-y-3">
            {rows.map((r) => (
              <div key={r.id} className="rounded-xl border border-white/10 p-3 flex items-center gap-3">
                <span className="text-2xl font-bold w-12 text-center" style={{ color: bandColor(r.overall) }}>{r.overall}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{r.filename || "resume"}</p>
                  <p className="text-xs text-muted">{r.band} · {r.issues} issues · {r.date}</p>
                </div>
              </div>
            ))}
          </div>)}

        {/* Plan (mock payment) */}
        {tab === "plan" && (
          <div className="space-y-4">
            <div className="rounded-xl border border-white/10 p-4 text-sm">
              <p className="font-semibold mb-1">Current: {user.tier.toUpperCase()}</p>
              <p className="text-muted">
                {meter ? (meter.tier === "pro" ? "Unlimited scans." : `${meter.used}/${meter.limit} scans used this month.`) : ""}
              </p>
            </div>
            <div className="rounded-xl border border-neon-violet/40 p-4 text-sm">
              <p className="font-semibold">Pro (demo)</p>
              <ul className="text-muted list-disc ml-5 mt-1"><li>Unlimited scans</li><li>History of 100 scans</li></ul>
              <p className="text-xs text-muted mt-2">Mock payment: no card, no money.</p>
            </div>
            {user.tier === "free"
              ? <button disabled={busy} onClick={() => switchPlan("/api/billing/upgrade")} className="btn-neon w-full">Upgrade to Pro (mock)</button>
              : <button disabled={busy} onClick={() => switchPlan("/api/billing/downgrade")} className="glass w-full py-2.5 text-sm">Switch back to Free</button>}
          </div>
        )}

        {/* Admin analytics */}
        {tab === "admin" && stats && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 text-center">
              {[["Users", stats.users], ["Pro users", stats.pro_users], ["Scans", stats.scans], ["Avg score", stats.avg_score]].map(([l, v]) => (
                <div key={l} className="rounded-xl border border-white/10 p-3">
                  <p className="text-2xl font-bold neon-text">{v}</p><p className="text-xs text-muted">{l}</p>
                </div>
              ))}
            </div>
            <div>
              <p className="text-sm font-medium mb-2">Band distribution</p>
              {Object.entries(stats.bands).map(([b, c]) => (
                <p key={b} className="text-sm flex justify-between"><span>{b}</span><span className="text-muted">{c}</span></p>
              ))}
            </div>
            <div>
              <p className="text-sm font-medium mb-2">Scans per day</p>
              <div className="flex items-end gap-1.5 h-24">
                {stats.per_day.map((d) => (
                  <div key={d.day} title={`${d.day}: ${d.count}`} className="flex-1 rounded-t bg-gradient-to-t from-neon-cyan to-neon-violet"
                       style={{ height: `${(d.count / maxDay) * 100}%` }} />
                ))}
              </div>
            </div>
          </div>
        )}

        <button onClick={() => { logout(); onClose(); }}
                className="glass w-full mt-8 py-2.5 text-sm flex items-center justify-center gap-2 hover:shadow-glow">
          <LogOut size={14} /> Log out
        </button>
      </motion.aside>
    </motion.div>
  );
}
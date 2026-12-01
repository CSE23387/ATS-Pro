import { useEffect, useState } from "react";

export default function App() {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("http://127.0.0.1:8000/api/health")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => setHealth(data))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="glass p-8 max-w-md w-full text-center space-y-4">
        <h1 className="text-3xl font-bold neon-text">Resume ATS Checker</h1>
        <p className="text-muted text-sm">v0 Full-Stack Connection Test</p>

        {health && (
          <div className="p-4 rounded-xl border border-emerald-400/40 bg-emerald-500/10 font-mono text-sm">
            Backend Connected: {health.status} (v{health.version})
          </div>
        )}

        {error && (
          <div className="p-4 rounded-xl border border-rose-400/40 bg-rose-500/10 font-mono text-sm">
            Connection Failed: {error}
          </div>
        )}

        {!health && !error && (
          <p className="text-sm text-muted">Checking backend...</p>
        )}
      </div>
    </div>
  );
}
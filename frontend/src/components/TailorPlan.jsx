import { useState } from "react";
import { motion } from "framer-motion";
import { Target, TrendingUp, CheckCircle2, Circle } from "lucide-react";
import { bandColor } from "../lib/api";

const EFF = { Low: "rgb(var(--green))", Medium: "rgb(var(--amber))", High: "rgb(var(--red))" };

/* Ranked edit plan. Tick the edits you will make and watch the projected score move.
   Props: plan (result.tailor). Renders nothing if the backend did not send a plan. */
export default function TailorPlan({ plan }) {
  const [done, setDone] = useState(new Set());
  if (!plan || !plan.items?.length) return null;

  const gain = plan.items.filter((x) => done.has(x.id)).reduce((s, x) => s + x.gain, 0);
  const projected = Math.min(100, Math.round(plan.current + gain));
  const toggle = (id) =>
    setDone((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const max = Math.max(...plan.items.map((x) => x.gain));

  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <div>
          <h3 className="font-semibold flex items-center gap-2">
            <Target size={18} className="text-brand" /> Tailoring plan
          </h3>
          <p className="text-sm text-muted">Highest-impact edits first. Tick the ones you plan to make.</p>
        </div>
        <div className="card flex items-center gap-3 px-4 py-2">
          <span className="text-2xl font-semibold" style={{ color: bandColor(plan.current) }}>{plan.current}</span>
          <TrendingUp size={18} className="text-brand" />
          <motion.span
            key={projected}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            className="text-2xl font-semibold"
            style={{ color: bandColor(projected) }}
          >
            {projected}
          </motion.span>
          <span className="text-xs text-muted">projected</span>
        </div>
      </div>

      <div className="space-y-2">
        {plan.items.map((x) => {
          const on = done.has(x.id);
          return (
            <div
              key={x.id}
              role="button"
              tabIndex={0}
              onClick={() => toggle(x.id)}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && toggle(x.id)}
              className={`rounded-lg border p-3 cursor-pointer transition-colors ${
                on ? "bg-[var(--soft)]" : "hover:bg-[var(--soft)]"
              }`}
              style={{ borderColor: on ? "rgb(var(--green))" : "var(--card-border)" }}
            >
              <div className="flex items-start gap-3">
                {on ? (
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0" style={{ color: "rgb(var(--green))" }} />
                ) : (
                  <Circle size={18} className="text-muted mt-0.5 shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${on ? "line-through opacity-60" : ""}`}>
                    {x.rank}. {x.title}
                  </p>
                  <p className="text-xs text-muted mt-0.5">{x.detail}</p>
                  <div className="h-1 rounded-full bg-[var(--track)] mt-2 max-w-[220px]">
                    <div className="h-full rounded-full bg-brand" style={{ width: `${(100 * x.gain) / max}%` }} />
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-semibold" style={{ color: "rgb(var(--green))" }}>+{x.gain}</p>
                  <p className="text-xs" style={{ color: EFF[x.effort] }}>{x.effort} effort</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-muted mt-3">
        Estimates use the scoring formulas. Applying the top 5 could reach about {plan.potential_top5}. Real results depend
        on how each edit is written.
      </p>
    </div>
  );
}
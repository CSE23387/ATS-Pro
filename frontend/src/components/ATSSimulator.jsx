import { ScanSearch, CheckCircle2, XCircle, AlertTriangle, Briefcase, GraduationCap, Wrench } from "lucide-react";
import Gauge from "./Gauge";

/* "How an ATS sees you": the structured profile a parser extracted.
   Props: view (result.ats_view). Renders nothing if the backend did not send it. */
export default function ATSSimulator({ view }) {
  if (!view) return null;
  const rec = new Set((view.skills?.recognized ?? []).map((s) => s.toLowerCase()));
  const listed = view.skills?.listed ?? [];
  const experience = view.experience ?? [];
  const education = view.education ?? [];
  const warnings = view.warnings ?? [];
  const isRec = (s) => rec.has(s.toLowerCase());

  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="font-semibold flex items-center gap-2">
            <ScanSearch size={18} className="text-brand" /> ATS simulator
          </h3>
          <p className="text-sm text-muted">The profile a parser would store from your resume. Red rows are data it could not read.</p>
        </div>
        <Gauge value={view.quality} size={84} label="Parse quality" />
      </div>

      <div className="grid md:grid-cols-[260px_1fr] gap-5">
        <div className="space-y-2">
          {view.fields.map((f) => (
            <div
              key={f.label}
              className="rounded-lg border px-3 py-2 flex items-start gap-2 text-sm"
              style={{ borderColor: f.ok ? "rgb(var(--green) / 0.5)" : "rgb(var(--red) / 0.6)" }}
            >
              {f.ok ? (
                <CheckCircle2 size={16} className="mt-0.5 shrink-0" style={{ color: "rgb(var(--green))" }} />
              ) : (
                <XCircle size={16} className="mt-0.5 shrink-0" style={{ color: "rgb(var(--red))" }} />
              )}
              <div className="min-w-0">
                <p className="text-xs text-muted">{f.label}</p>
                <p className="truncate font-medium">{f.value || "not found"}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-4">
          <div>
            <p className="text-sm font-semibold flex items-center gap-2 mb-2">
              <Briefcase size={15} className="text-brand" /> Experience timeline
              <span className="text-xs text-muted font-normal">({view.years} yrs counted)</span>
            </p>
            {experience.length ? (
              <div className="border-l-2 pl-4 space-y-2" style={{ borderColor: "rgb(var(--brand) / 0.4)" }}>
                {experience.map((e, i) => (
                  <div key={i} className="text-sm">
                    <p className="font-medium">{e.title}</p>
                    <p className="text-xs text-muted">{e.dates} | {e.bullets} bullet(s) captured</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm" style={{ color: "rgb(var(--red))" }}>No dated roles found.</p>
            )}
          </div>

          <div>
            <p className="text-sm font-semibold flex items-center gap-2 mb-2">
              <GraduationCap size={15} className="text-brand" /> Education
            </p>
            {education.length ? (
              education.map((e, i) => <p key={i} className="text-sm">{e}</p>)
            ) : (
              <p className="text-sm" style={{ color: "rgb(var(--red))" }}>Not recognized.</p>
            )}
          </div>

          <div>
            <p className="text-sm font-semibold flex items-center gap-2 mb-2">
              <Wrench size={15} className="text-brand" /> Skills read
              <span className="text-xs text-muted font-normal">(green = recognized by the keyword engine)</span>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {listed.map((s) => (
                <span
                  key={s}
                  className="px-2 py-0.5 rounded-full text-xs border"
                  style={
                    isRec(s)
                      ? { color: "rgb(var(--green))", borderColor: "rgb(var(--green) / 0.5)", backgroundColor: "rgb(var(--green) / 0.1)" }
                      : { color: "var(--muted)", borderColor: "var(--card-border)" }
                  }
                >
                  {s}
                </span>
              ))}
              {!listed.length && <span className="text-sm" style={{ color: "rgb(var(--red))" }}>No skills list read.</span>}
            </div>
          </div>
        </div>
      </div>

      {warnings.length > 0 && (
        <div className="mt-4 rounded-lg border p-3 space-y-1" style={{ borderColor: "rgb(var(--amber))" }}>
          {warnings.map((w) => (
            <p key={w} className="text-sm flex items-start gap-2" style={{ color: "rgb(var(--amber))" }}>
              <AlertTriangle size={14} className="mt-0.5 shrink-0" /> {w}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
import { useEffect, useState } from "react";
import { bandColor } from "../lib/api";

/* Circular score gauge (plain SVG). value 0-100, size = pixel diameter, big = larger ring and "/ 100" label. */
export default function Gauge({ value = 0, size = 120, label = "", big = false }) {
  const [shown, setShown] = useState(0);
  const color = bandColor(value);

  // Count up from 0 to value in about 800 ms (ease-out)
  useEffect(() => {
    let raf, start;
    const step = (t) => {
      start = start ?? t;
      const k = Math.min((t - start) / 800, 1);
      setShown(value * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  const stroke = big ? 9 : 8;
  const r = 50 - stroke / 2;
  const circ = 2 * Math.PI * r;
  const num = Math.round(shown);

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={`${label || "Score"} ${value} out of 100`}>
          <circle cx="50" cy="50" r={r} fill="none" strokeWidth={stroke} style={{ stroke: "var(--track)" }} />
          <circle cx="50" cy="50" r={r} fill="none" strokeWidth={stroke} strokeLinecap="round"
                  strokeDasharray={circ} strokeDashoffset={circ * (1 - shown / 100)}
                  transform="rotate(-90 50 50)" style={{ stroke: color }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`font-semibold leading-none ${big ? "text-5xl" : "text-2xl"}`} style={{ color }}>{num}</span>
          {big && <span className="text-xs text-muted mt-1">out of 100</span>}
        </div>
      </div>
      {label && <p className="mt-2 text-sm font-medium text-center">{label}</p>}
    </div>
  );
}
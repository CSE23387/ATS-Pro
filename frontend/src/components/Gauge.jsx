import { useEffect, useState } from "react";
import { RadialBarChart, RadialBar, PolarAngleAxis } from "recharts";
import { bandColor } from "../lib/api";

/* Animated radial gauge. value 0-100. size = pixel diameter. big = overall gauge with glow. */
export default function Gauge({ value = 0, size = 120, label = "", big = false }) {
  const [shown, setShown] = useState(0);
  const color = bandColor(value);

  // Count-up animation from 0 to value (~900 ms)
  useEffect(() => {
    let raf, start;
    const step = (t) => {
      start = start ?? t;
      const k = Math.min((t - start) / 900, 1);
      setShown(Math.round(value * (1 - Math.pow(1 - k, 3)))); // ease-out
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size, filter: big ? `drop-shadow(0 0 18px ${color}88)` : "none" }}>
        <RadialBarChart width={size} height={size} innerRadius="78%" outerRadius="100%"
                        data={[{ v: shown, fill: color }]} startAngle={90} endAngle={-270}>
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
          <RadialBar dataKey="v" cornerRadius={20} background={{ fill: "rgba(148,163,184,0.18)" }} isAnimationActive={false} />
        </RadialBarChart>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`font-bold ${big ? "text-5xl" : "text-2xl"}`} style={{ color }}>{shown}</span>
          {big && <span className="text-xs text-muted -mt-1">/ 100</span>}
        </div>
      </div>
      {label && <p className="mt-2 text-sm font-medium text-center">{label}</p>}
    </div>
  );
}
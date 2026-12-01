import { motion } from "framer-motion";
import { Check, X } from "lucide-react";

/* Keyword gap matrix: matched vs missing terms, split into Must-have and Nice-to-have.
   Props: keywords (result.keywords) */
export default function KeywordMatrix({ keywords }) {
  const { jd_used, terms } = keywords;
  const tiers = [
    { key: "must", title: "Must-have" },
    { key: "nice", title: "Nice-to-have" },
  ];

  return (
    <div className="glass p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h3 className="font-semibold">Keyword gap matrix</h3>
        <span className="text-xs px-2.5 py-1 rounded-full bg-neon-violet/20 text-neon-violet">
          {jd_used ? "Based on your job description" : "Based on role keyword pack"}
        </span>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        {tiers.map(({ key, title }) => {
          const list = terms.filter((t) => t.tier === key);
          const hit = list.filter((t) => t.matched).length;
          return (
            <div key={key}>
              <p className="text-sm font-medium mb-2 flex justify-between">
                {title}
                <span className="text-muted">{hit}/{list.length} matched</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {list.map((t, i) => (
                  <motion.span key={t.term}
                    initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.03 }}
                    className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1.5 border ${
                      t.matched
                        ? "bg-band-green/15 border-band-green/50 text-band-green"
                        : "bg-band-red/10 border-band-red/40 text-band-red"
                    }`}>
                    {t.matched ? <Check size={12} /> : <X size={12} />} {t.term}
                  </motion.span>
                ))}
                {!list.length && <span className="text-xs text-muted">None</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
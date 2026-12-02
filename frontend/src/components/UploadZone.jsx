import { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { UploadCloud, FileText, X, Loader2, AlertCircle } from "lucide-react";

const MAX = 5 * 1024 * 1024;

/* Drag-and-drop PDF upload + optional job title and JD. Calls onAnalyze(file, jd, title). */
export default function UploadZone({ onAnalyze, loading, error }) {
  const [file, setFile] = useState(null);
  const [jd, setJd] = useState("");
  const [title, setTitle] = useState("");
  const [drag, setDrag] = useState(false);
  const [localErr, setLocalErr] = useState("");
  const input = useRef(null);

  const pick = (f) => {
    setLocalErr("");
    if (!f) return;
   if (!/\.(pdf|docx)$/i.test(f.name)) return setLocalErr("Please choose a PDF or DOCX file.");
    if (f.size > MAX) return setLocalErr("File is larger than 5 MB.");
    setFile(f);
  };

  const msg = localErr || error;

  return (
    <div className="glass p-6 md:p-8 text-left">
      {/* Drop area */}
      <motion.div
        whileHover={{ scale: 1.01 }}
        onClick={() => input.current.click()}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]); }}
        className={`cursor-pointer rounded-2xl border-2 border-dashed p-10 text-center transition-all duration-300 ${
          drag ? "border-neon-cyan bg-neon-cyan/10 shadow-glow" : "border-neon-violet/40 hover:border-neon-cyan"
        }`}
      >
        <input ref={input} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden
               onChange={(e) => pick(e.target.files[0])} />
        <AnimatePresence mode="wait">
          {file ? (
            <motion.div key="f" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                        className="flex items-center justify-center gap-3">
              <FileText className="text-neon-cyan" />
              <span className="font-semibold">{file.name}</span>
              <span className="text-muted text-sm">({(file.size / 1024).toFixed(0)} KB)</span>
              <button onClick={(e) => { e.stopPropagation(); setFile(null); }}
                      className="p-1 rounded-full hover:bg-red-500/20" aria-label="Remove file">
                <X size={16} />
              </button>
            </motion.div>
          ) : (
            <motion.div key="e" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <UploadCloud size={44} className="mx-auto text-neon-violet animate-float" />
              <p className="mt-3 font-semibold">Drop your resume (PDF or DOCX) here, or click to browse</p>
              <p className="text-sm text-muted mt-1">Max 5 MB · processed in memory, never stored</p>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Optional inputs */}
      <div className="grid md:grid-cols-3 gap-4 mt-5">
        <input value={title} onChange={(e) => setTitle(e.target.value)}
               placeholder="Target job title (e.g. Software Engineer)"
               className="glass px-4 py-3 text-sm bg-transparent outline-none focus:shadow-glow md:col-span-1" />
        <textarea value={jd} onChange={(e) => setJd(e.target.value)} rows={3}
                  placeholder="Paste job description (optional, improves keyword match)"
                  className="glass px-4 py-3 text-sm bg-transparent outline-none focus:shadow-glow md:col-span-2 resize-none" />
      </div>

      {msg && (
        <p className="mt-4 flex items-center gap-2 text-sm text-band-red">
          <AlertCircle size={16} /> {msg}
        </p>
      )}

      <button disabled={!file || loading} onClick={() => onAnalyze(file, jd, title)}
              className="btn-neon w-full mt-5 flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed">
        {loading ? <><Loader2 className="animate-spin" size={18} /> Analyzing...</> : "Analyze Resume"}
      </button>
    </div>
  );
}
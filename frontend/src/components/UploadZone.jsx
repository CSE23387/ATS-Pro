import { useRef, useState } from "react";
import { UploadCloud, FileText, X, Loader2, AlertCircle } from "lucide-react";

const MAX = 5 * 1024 * 1024;
const kb = (n) => (n < 1024 * 1024 ? `${Math.round(n / 1024)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

/* Single-resume upload: file picker (drag and drop works too) plus optional job title and description.
   Calls onAnalyze(file, jd, title). */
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
    <div className="card p-6 space-y-5">
      {/* Step 1 */}
      <div>
        <p className="text-sm font-semibold mb-2">1. Upload your resume</p>
        <div
          onClick={() => input.current.click()}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]); }}
          className={`cursor-pointer rounded-lg border border-dashed px-6 py-8 text-center transition-colors ${
            drag ? "border-brand bg-[var(--soft)]" : "border-[var(--card-border)] hover:bg-[var(--soft)]"
          }`}
        >
          <input ref={input} type="file" hidden onChange={(e) => pick(e.target.files[0])}
                 accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" />
          {file ? (
            <div className="flex items-center justify-center gap-3">
              <FileText className="text-brand" size={22} />
              <span className="font-medium">{file.name}</span>
              <span className="text-muted text-sm">{kb(file.size)}</span>
              <button onClick={(e) => { e.stopPropagation(); setFile(null); }} aria-label="Remove file"
                      className="p-1 rounded-full hover:bg-[var(--track)]">
                <X size={16} />
              </button>
            </div>
          ) : (
            <>
              <UploadCloud size={32} className="mx-auto text-brand" />
              <p className="mt-2 font-medium">Drag a file here, or <span className="text-brand">browse</span></p>
              <p className="text-sm text-muted mt-1">PDF or DOCX, up to 5 MB</p>
            </>
          )}
        </div>
      </div>

      {/* Step 2 */}
      <div>
        <p className="text-sm font-semibold mb-2">2. Target job <span className="font-normal text-muted">(optional)</span></p>
        <input className="input mb-3" value={title} onChange={(e) => setTitle(e.target.value)}
               placeholder="Job title, for example Software Engineer" />
        <textarea className="input resize-none" rows={4} value={jd} onChange={(e) => setJd(e.target.value)}
                  placeholder="Paste the job description for a keyword match that is specific to this job" />
      </div>

      {msg && (
        <p className="flex items-center gap-2 text-sm" style={{ color: "rgb(var(--red))" }}>
          <AlertCircle size={16} /> {msg}
        </p>
      )}

      <div className="flex items-center gap-4">
        <button disabled={!file || loading} onClick={() => onAnalyze(file, jd, title)}
                className="btn-primary flex items-center gap-2">
          {loading ? <><Loader2 className="animate-spin" size={16} /> Analyzing...</> : "Analyze resume"}
        </button>
        <p className="text-xs text-muted">Processed on this computer. Your file is not stored.</p>
      </div>
    </div>
  );
}
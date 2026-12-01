"""FastAPI entry point. v0: health check only. /api/analyze arrives in v1."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Resume ATS Checker", version="0.1.0")

# Allow the Vite dev server (React) to call this API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health() -> dict:
    """Simple check that the server is alive."""
    return {"status": "ok", "version": app.version}
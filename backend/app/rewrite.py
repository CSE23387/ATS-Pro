"""Optional AI rewrite via a LOCAL free model (Ollama). OFF unless ENABLE_OLLAMA=1. No keys, no cloud."""
import os

import httpx
from fastapi import HTTPException

ENABLED = os.getenv("ENABLE_OLLAMA", "0") == "1"
URL = os.getenv("OLLAMA_URL", "http://localhost:11434")
MODEL = os.getenv("OLLAMA_MODEL", "llama3.2:3b")

PROMPT = (
    "Rewrite this resume bullet as ONE line of 12-25 words. Start with a strong action verb, "
    "use active voice, no pronouns. Do NOT invent facts; where a number is missing, use a "
    "placeholder like [X]%. Output only the bullet.\n\nBullet: {t}"
)


def rewrite(text: str) -> str:
    if not ENABLED:
        raise HTTPException(status_code=403, detail="AI rewrite is turned off.")
    try:
        r = httpx.post(f"{URL}/api/generate", timeout=90,
                       json={"model": MODEL, "prompt": PROMPT.format(t=text), "stream": False})
        r.raise_for_status()
        return r.json()["response"].strip().lstrip("•-– ").strip()
    except Exception:
        raise HTTPException(status_code=503, detail="Ollama is not running or the model is not installed.")
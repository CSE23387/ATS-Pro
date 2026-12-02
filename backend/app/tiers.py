"""Free vs Pro tiers: monthly scan metering. Guests get a small per-session-less allowance via IP in main.py."""
from datetime import datetime
from typing import Dict

from fastapi import HTTPException
from sqlalchemy.orm import Session

from .db import User

# Feature flags per tier (mock billing flips user.tier between these)
TIERS: Dict[str, Dict] = {
    "free": {"monthly_scans": 5, "history": True, "pdf_export": True, "jd_match": True, "history_limit": 5},
    "pro":  {"monthly_scans": 10_000, "history": True, "pdf_export": True, "jd_match": True, "history_limit": 100},
}


def _period() -> str:
    return datetime.utcnow().strftime("%Y-%m")


def limits(user: User) -> Dict:
    return TIERS.get(user.tier, TIERS["free"])


def usage(user: User) -> Dict:
    """Current usage for the UI (resets automatically when the month changes)."""
    used = user.scans_used if user.period == _period() else 0
    cap = limits(user)["monthly_scans"]
    return {"tier": user.tier, "used": used, "limit": cap, "remaining": max(0, cap - used)}


def consume(user: User, db: Session) -> None:
    """Call once per successful analysis. Raises 402 when the free quota is used up."""
    if user.period != _period():
        user.period, user.scans_used = _period(), 0
    if user.scans_used >= limits(user)["monthly_scans"]:
        raise HTTPException(status_code=402,
                            detail="Free scan limit reached. Upgrade to Pro (demo) for unlimited scans.")
    user.scans_used += 1
    db.commit()
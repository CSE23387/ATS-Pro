"""History, mock billing and admin analytics routes (v3)."""
from typing import Dict, List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from .auth import current_user
from .db import Scan, User, get_db
from .tiers import limits, usage

router = APIRouter(prefix="/api", tags=["extra"])


@router.get("/history")
def history(u: User = Depends(current_user), db: Session = Depends(get_db)) -> List[Dict]:
    """Latest scans (scores only). Count depends on the tier."""
    rows = (db.query(Scan).filter(Scan.user_id == u.id)
            .order_by(Scan.id.desc()).limit(limits(u)["history_limit"]).all())
    return [{"id": r.id, "filename": r.filename, "job_title": r.job_title, "overall": r.overall,
             "band": r.band, "issues": r.issue_count, "date": r.created_at.strftime("%d %b %Y %H:%M"),
             "scores": {"keywords": r.keywords, "impact": r.impact, "formatting": r.formatting,
                        "completeness": r.completeness, "readability": r.readability}} for r in rows]


@router.post("/billing/upgrade")
def upgrade(u: User = Depends(current_user), db: Session = Depends(get_db)) -> Dict:
    """MOCK payment: no card, no money. Just flips the tier flag to 'pro'."""
    u.tier = "pro"
    db.commit()
    return {"ok": True, "usage": usage(u)}


@router.post("/billing/downgrade")
def downgrade(u: User = Depends(current_user), db: Session = Depends(get_db)) -> Dict:
    u.tier = "free"
    db.commit()
    return {"ok": True, "usage": usage(u)}


@router.get("/admin/stats")
def admin_stats(u: User = Depends(current_user), db: Session = Depends(get_db)) -> Dict:
    """Admin-only analytics: totals, average score, band distribution, scans per day."""
    if not u.is_admin:
        raise HTTPException(status_code=403, detail="Admins only.")
    bands = dict(db.query(Scan.band, func.count(Scan.id)).group_by(Scan.band).all())
    per_day = db.query(func.date(Scan.created_at), func.count(Scan.id)) \
                .group_by(func.date(Scan.created_at)).order_by(func.date(Scan.created_at)).limit(14).all()
    return {
        "users": db.query(User).count(),
        "pro_users": db.query(User).filter(User.tier == "pro").count(),
        "scans": db.query(Scan).count(),
        "avg_score": round(db.query(func.avg(Scan.overall)).scalar() or 0),
        "bands": bands,
        "per_day": [{"day": str(d), "count": c} for d, c in per_day],
    }
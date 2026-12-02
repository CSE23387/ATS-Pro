"""SQLite database via SQLAlchemy. Stores only accounts and score summaries, never resume files or text."""
from datetime import datetime
from pathlib import Path

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Boolean, create_engine
from sqlalchemy.orm import declarative_base, relationship, sessionmaker

DB_PATH = Path(__file__).parent.parent / "ats.db"
engine = create_engine(f"sqlite:///{DB_PATH}", connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine, autoflush=False)
Base = declarative_base()


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    tier = Column(String, default="free")        # "free" | "pro" (mock payment flips this)
    is_admin = Column(Boolean, default=False)
    scans_used = Column(Integer, default=0)      # metering counter (reset monthly in tiers.py)
    period = Column(String, default="")          # "YYYY-MM" of the current counter
    created_at = Column(DateTime, default=datetime.utcnow)
    scans = relationship("Scan", back_populates="user", cascade="all, delete-orphan")


class Scan(Base):
    """One history row = scores only (no file, no resume text)."""
    __tablename__ = "scans"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    filename = Column(String, default="")
    job_title = Column(String, default="")
    overall = Column(Integer, default=0)
    band = Column(String, default="")
    keywords = Column(Integer, default=0)
    impact = Column(Integer, default=0)
    formatting = Column(Integer, default=0)
    completeness = Column(Integer, default=0)
    readability = Column(Integer, default=0)
    issue_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    user = relationship("User", back_populates="scans")


def init_db() -> None:
    """Create tables if they do not exist."""
    Base.metadata.create_all(engine)


def get_db():
    """FastAPI dependency: one session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
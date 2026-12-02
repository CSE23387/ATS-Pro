"""Auth: password hashing (passlib/bcrypt), JWT tokens (python-jose), register/login routes."""
import os
from datetime import datetime, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from passlib.context import CryptContext
from pydantic import BaseModel
from sqlalchemy.orm import Session

from .db import User, get_db

# Demo secret. For real deployment set an environment variable SECRET_KEY.
SECRET_KEY = os.getenv("SECRET_KEY", "change-me-demo-secret-key")
ALGO = "HS256"
TOKEN_HOURS = 24

pwd = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2 = OAuth2PasswordBearer(tokenUrl="/api/auth/login", auto_error=False)
router = APIRouter(prefix="/api/auth", tags=["auth"])


class Creds(BaseModel):
    email: str
    password: str


def make_token(user: User) -> str:
    exp = datetime.utcnow() + timedelta(hours=TOKEN_HOURS)
    return jwt.encode({"sub": str(user.id), "exp": exp}, SECRET_KEY, algorithm=ALGO)


def current_user_optional(token: Optional[str] = Depends(oauth2), db: Session = Depends(get_db)) -> Optional[User]:
    """Returns the logged-in user, or None for guests (guests can still analyze)."""
    if not token:
        return None
    try:
        uid = int(jwt.decode(token, SECRET_KEY, algorithms=[ALGO])["sub"])
    except (JWTError, KeyError, ValueError):
        return None
    return db.get(User, uid)


def current_user(user: Optional[User] = Depends(current_user_optional)) -> User:
    """Use on routes that REQUIRE login."""
    if not user:
        raise HTTPException(status_code=401, detail="Please log in.")
    return user


def public(u: User) -> dict:
    return {"id": u.id, "email": u.email, "tier": u.tier, "is_admin": u.is_admin}


@router.post("/register")
def register(c: Creds, db: Session = Depends(get_db)) -> dict:
    email = c.email.strip().lower()
    if "@" not in email or len(c.password) < 6:
        raise HTTPException(status_code=400, detail="Enter a valid email and a password of 6+ characters.")
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="This email is already registered.")
    # First registered user becomes admin (handy for the demo admin page)
    first = db.query(User).count() == 0
    u = User(email=email, password_hash=pwd.hash(c.password), is_admin=first)
    db.add(u)
    db.commit()
    db.refresh(u)
    return {"token": make_token(u), "user": public(u)}


@router.post("/login")
def login(c: Creds, db: Session = Depends(get_db)) -> dict:
    u = db.query(User).filter(User.email == c.email.strip().lower()).first()
    if not u or not pwd.verify(c.password, u.password_hash):
        raise HTTPException(status_code=401, detail="Wrong email or password.")
    return {"token": make_token(u), "user": public(u)}


@router.get("/me")
def me(u: User = Depends(current_user)) -> dict:
    return public(u)
import bcrypt
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.schemas import LoginRequest, RegisterRequest
from app.security import create_access_token
from app.dependencies import get_current_user

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", status_code=201)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    """Create a user. Only the bcrypt hash of the password is stored."""
    hashed = bcrypt.hashpw(payload.password.encode(), bcrypt.gensalt()).decode()
    db.add(User(email=payload.email, hashed_password=hashed))
    try:
        db.commit()
    except IntegrityError:
        # The database's unique rule on email caught a duplicate.
        db.rollback()
        raise HTTPException(status_code=409, detail="Email already registered")


@router.post("/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()

    if user is None or not bcrypt.checkpw(
        payload.password.encode(), user.hashed_password.encode()
    ):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_access_token(str(user.id))
    return {"access_token": token, "token_type": "bearer"}

@router.get("/me")
def me(current_user: User = Depends(get_current_user)):
    """Return the email and role, never the whole User (it holds hashed_password)."""
    return {"email": current_user.email, "role": current_user.role.value}
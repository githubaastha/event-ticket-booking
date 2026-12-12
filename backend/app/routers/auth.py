import bcrypt
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.schemas import RegisterRequest

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", status_code=201)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    """Create a user. Only the bcrypt hash of the password is stored."""
    hashed = bcrypt.hashpw(payload.password.encode(), bcrypt.gensalt()).decode()
    db.add(User(email=payload.email, hashed_password=hashed))
    db.commit()


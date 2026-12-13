import bcrypt
from sqlalchemy.orm import Session

from app.models import User, UserRole


def create_admin(db: Session, email: str, password: str) -> User:
    """Create an admin user. If the email already exists, return that user unchanged."""
    existing = db.query(User).filter_by(email=email).first()
    if existing:
        return existing

    hashed = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()
    admin = User(email=email, hashed_password=hashed, role=UserRole.ADMIN)
    db.add(admin)
    db.commit()
    return admin
import os
import sys

import bcrypt
from dotenv import load_dotenv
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


def main() -> None:
    """Create the admin from ADMIN_EMAIL and ADMIN_PASSWORD in .env."""
    load_dotenv()
    email = os.getenv("ADMIN_EMAIL")
    password = os.getenv("ADMIN_PASSWORD")
    if not email or not password:
        sys.exit("ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env")

    from app.database import SessionLocal  # imported here so tests can import create_admin alone

    db = SessionLocal()
    try:
        admin = create_admin(db, email, password)
        if admin.role != UserRole.ADMIN:
            sys.exit(f"{email} already exists as a regular user. Use a different ADMIN_EMAIL.")
        print(f"Admin ready: {admin.email}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
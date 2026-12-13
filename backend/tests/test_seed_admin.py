import bcrypt

from app.models import User, UserRole
from app.seed_admin import create_admin


def test_create_admin_creates_one_admin_with_hashed_password(db_session):
    create_admin(db_session, "admin@example.com", "AdminPass123")
    create_admin(db_session, "admin@example.com", "AdminPass123")

    admins = db_session.query(User).filter_by(email="admin@example.com").all()

    assert len(admins) == 1
    assert admins[0].role == UserRole.ADMIN
    assert admins[0].hashed_password != "AdminPass123"
    assert bcrypt.checkpw(b"AdminPass123", admins[0].hashed_password.encode())
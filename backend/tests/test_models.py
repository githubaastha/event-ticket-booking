from app.models import User, UserRole
import pytest
from sqlalchemy.exc import IntegrityError



def test_user_can_be_saved_and_read_back(db_session):
    db_session.add(User(email="a@example.com", hashed_password="hashed-value"))
    db_session.commit()

    saved = db_session.query(User).filter_by(email="a@example.com").one()

    assert saved.id is not None


def test_user_role_defaults_to_user(db_session):
    db_session.add(User(email="b@example.com", hashed_password="hashed-value"))
    db_session.commit()

    saved = db_session.query(User).filter_by(email="b@example.com").one()

    assert saved.role == UserRole.USER

def test_duplicate_user_email_is_rejected(db_session):
    db_session.add(User(email="a@example.com", hashed_password="hash-1"))
    db_session.commit()

    db_session.add(User(email="a@example.com", hashed_password="hash-2"))
    with pytest.raises(IntegrityError):
        db_session.commit()

    db_session.rollback()

    assert db_session.query(User).count() == 1
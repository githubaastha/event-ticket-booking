from app.models import User, UserRole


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
from app.models import User


def test_register_creates_user_and_returns_201(client, db_session):
    response = client.post(
        "/api/auth/register",
        json={"email": "new@example.com", "password": "StrongPass123"},
    )

    assert response.status_code == 201
    assert db_session.query(User).filter_by(email="new@example.com").one()
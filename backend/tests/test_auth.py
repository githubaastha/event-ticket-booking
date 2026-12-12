from app.models import User


def test_register_creates_user_and_returns_201(client, db_session):
    response = client.post(
        "/api/auth/register",
        json={"email": "new@example.com", "password": "StrongPass123"},
    )

    assert response.status_code == 201
    assert db_session.query(User).filter_by(email="new@example.com").one()

def test_register_duplicate_email_returns_409(client, db_session):
    payload = {"email": "dup@example.com", "password": "StrongPass123"}

    first = client.post("/api/auth/register", json=payload)
    assert first.status_code == 201

    second = client.post("/api/auth/register", json=payload)

    assert second.status_code == 409
    assert "already" in second.json()["detail"].lower()
    assert db_session.query(User).filter_by(email="dup@example.com").count() == 1

def test_register_invalid_email_returns_422_and_saves_no_user(client, db_session):
    response = client.post(
        "/api/auth/register",
        json={"email": "not-an-email", "password": "StrongPass123"},
    )

    assert response.status_code == 422
    assert db_session.query(User).count() == 0
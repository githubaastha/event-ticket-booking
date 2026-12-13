from app.models import User, UserRole
import bcrypt
import pytest


def test_register_creates_user_and_returns_201(client, db_session):
    response = client.post(
        "/api/auth/register",
        json={"email": "new@example.com", "password": "StrongPass123!"},
    )

    assert response.status_code == 201
    assert db_session.query(User).filter_by(email="new@example.com").one()

def test_register_duplicate_email_returns_409(client, db_session):
    payload = {"email": "dup@example.com", "password": "StrongPass123!"}

    first = client.post("/api/auth/register", json=payload)
    assert first.status_code == 201

    second = client.post("/api/auth/register", json=payload)

    assert second.status_code == 409
    assert "already" in second.json()["detail"].lower()
    assert db_session.query(User).filter_by(email="dup@example.com").count() == 1

def test_register_invalid_email_returns_422_and_saves_no_user(client, db_session):
    response = client.post(
        "/api/auth/register",
        json={"email": "not-an-email", "password": "StrongPass123!"},
    )

    assert response.status_code == 422
    assert db_session.query(User).count() == 0

def test_register_stores_bcrypt_hash_not_plain_password(client, db_session):
    password = "StrongPass123!"

    response = client.post(
        "/api/auth/register",
        json={"email": "hash@example.com", "password": password},
    )
    assert response.status_code == 201

    saved = db_session.query(User).filter_by(email="hash@example.com").one()

    assert saved.hashed_password != password
    assert bcrypt.checkpw(password.encode(), saved.hashed_password.encode())

def test_login_returns_bearer_access_token(client):
    credentials = {"email": "login@example.com", "password": "StrongPass123!"}

    registered = client.post("/api/auth/register", json=credentials)
    assert registered.status_code == 201

    response = client.post("/api/auth/login", json=credentials)

    assert response.status_code == 200
    body = response.json()
    assert body["access_token"]
    assert body["token_type"] == "bearer"

def test_login_wrong_password_returns_401(client):
    registered = client.post(
        "/api/auth/register",
        json={"email": "wrong@example.com", "password": "StrongPass123!"},
    )
    assert registered.status_code == 201

    response = client.post(
        "/api/auth/login",
        json={"email": "wrong@example.com", "password": "WrongPass999"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password"
    assert "access_token" not in response.json()

def test_login_unknown_email_returns_401(client):
    response = client.post(
        "/api/auth/login",
        json={"email": "nobody@example.com", "password": "StrongPass123!"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password"
    assert "access_token" not in response.json()

def test_me_without_authorization_header_returns_401(client):
    response = client.get("/api/auth/me")

    assert response.status_code == 401

def test_me_with_invalid_token_returns_401(client):
    response = client.get(
        "/api/auth/me",
        headers={"Authorization": "Bearer not-a-real-token"},
    )

    assert response.status_code == 401

def test_me_with_valid_token_returns_user_email(client):
    credentials = {"email": "me@example.com", "password": "StrongPass123!"}

    registered = client.post("/api/auth/register", json=credentials)
    assert registered.status_code == 201

    login = client.post("/api/auth/login", json=credentials)
    assert login.status_code == 200
    token = login.json()["access_token"]

    response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert response.json().get("email") == "me@example.com"

def test_me_with_token_of_deleted_user_returns_401(client, db_session):
    credentials = {"email": "gone@example.com", "password": "StrongPass123!"}

    registered = client.post("/api/auth/register", json=credentials)
    assert registered.status_code == 201

    login = client.post("/api/auth/login", json=credentials)
    assert login.status_code == 200
    token = login.json()["access_token"]

    user = db_session.query(User).filter_by(email="gone@example.com").one()
    db_session.delete(user)
    db_session.commit()

    response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 401

def test_admin_route_forbidden_for_regular_user(client):
    credentials = {"email": "user@example.com", "password": "StrongPass123!"}
    client.post("/api/auth/register", json=credentials)
    token = client.post("/api/auth/login", json=credentials).json()["access_token"]

    response = client.get(
        "/api/admin/ping",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403


def test_admin_route_allows_admin(client, db_session):
    credentials = {"email": "admin@example.com", "password": "StrongPass123!"}
    client.post("/api/auth/register", json=credentials)

    user = db_session.query(User).filter_by(email="admin@example.com").one()
    user.role = UserRole.ADMIN
    db_session.commit()

    token = client.post("/api/auth/login", json=credentials).json()["access_token"]
    response = client.get(
        "/api/admin/ping",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

def test_me_returns_user_role(client):
    credentials = {"email": "role@example.com", "password": "StrongPass123!"}
    client.post("/api/auth/register", json=credentials)
    token = client.post("/api/auth/login", json=credentials).json()["access_token"]

    response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.json()["role"] == "user"

@pytest.mark.parametrize(
    "password",
    [
        "Ab1!xyz",    # too short (7 characters)
        "ABCDEFG1!",  # no lowercase letter
        "abcdefg1!",  # no capital letter
        "Abcdefgh!",  # no number
        "Abcdefgh1",  # no symbol
    ],
)
def test_register_rejects_weak_password(client, db_session, password):
    response = client.post(
        "/api/auth/register",
        json={"email": "weak@example.com", "password": password},
    )

    assert response.status_code == 422
    assert db_session.query(User).filter_by(email="weak@example.com").count() == 0
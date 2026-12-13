from datetime import datetime, timedelta, timezone
from decimal import Decimal
import pytest

from app.models import Booking, BookingStatus, Event, User


def test_user_can_book_tickets_and_seats_decrease(client, db_session):
    event = Event(
        code="BOOK-001",
        name="Bookable Event",
        venue="City Hall",
        category="concert",
        starts_at=datetime.now(timezone.utc) + timedelta(days=30),
        ticket_price=Decimal("500.00"),
        seats_available=100,
    )
    db_session.add(event)
    db_session.commit()
    event_id = event.id

    credentials = {"email": "booker@example.com", "password": "StrongPass123"}
    registered = client.post("/api/auth/register", json=credentials)
    assert registered.status_code == 201
    login = client.post("/api/auth/login", json=credentials)
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    response = client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": 2},
        headers=headers,
    )

    assert response.status_code == 201
    db_session.refresh(event)
    assert event.seats_available == 98
def test_booking_is_saved_with_user_event_tickets_and_total(client, db_session):
    event = Event(
        code="BOOK-002",
        name="Recorded Event",
        venue="City Hall",
        category="concert",
        starts_at=datetime.now(timezone.utc) + timedelta(days=30),
        ticket_price=Decimal("500.00"),
        seats_available=100,
    )
    db_session.add(event)
    db_session.commit()
    event_id = event.id

    credentials = {"email": "recorder@example.com", "password": "StrongPass123"}
    registered = client.post("/api/auth/register", json=credentials)
    assert registered.status_code == 201
    login = client.post("/api/auth/login", json=credentials)
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    response = client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": 2},
        headers=headers,
    )
    assert response.status_code == 201

    user = db_session.query(User).filter_by(email="recorder@example.com").one()
    bookings = db_session.query(Booking).all()

    assert len(bookings) == 1
    booking = bookings[0]
    assert booking.user_id == user.id
    assert booking.event_id == event_id
    assert booking.tickets == 2
    assert booking.total_price == Decimal("1000.00")
    assert booking.status == BookingStatus.CONFIRMED
    assert booking.booked_at is not None

def test_booking_more_tickets_than_seats_returns_409(client, db_session):
    event = Event(
        code="BOOK-003",
        name="Almost Full Event",
        venue="City Hall",
        category="concert",
        starts_at=datetime.now(timezone.utc) + timedelta(days=30),
        ticket_price=Decimal("500.00"),
        seats_available=3,
    )
    db_session.add(event)
    db_session.commit()
    event_id = event.id

    credentials = {"email": "greedy@example.com", "password": "StrongPass123"}
    registered = client.post("/api/auth/register", json=credentials)
    assert registered.status_code == 201
    login = client.post("/api/auth/login", json=credentials)
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    response = client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": 5},
        headers=headers,
    )

    assert response.status_code == 409
    assert "seats" in response.json()["detail"].lower()
    db_session.refresh(event)
    assert event.seats_available == 3
    assert db_session.query(Booking).count() == 0

def test_booking_sold_out_event_returns_409(client, db_session):
    event = Event(
        code="BOOK-004",
        name="Sold Out Event",
        venue="City Hall",
        category="concert",
        starts_at=datetime.now(timezone.utc) + timedelta(days=30),
        ticket_price=Decimal("500.00"),
        seats_available=0,
    )
    db_session.add(event)
    db_session.commit()
    event_id = event.id

    credentials = {"email": "late@example.com", "password": "StrongPass123"}
    registered = client.post("/api/auth/register", json=credentials)
    assert registered.status_code == 201
    login = client.post("/api/auth/login", json=credentials)
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    response = client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": 1},
        headers=headers,
    )

    assert response.status_code == 409
    db_session.refresh(event)
    assert event.seats_available == 0
    assert db_session.query(Booking).count() == 0

@pytest.mark.parametrize("tickets", [0, -2, 1.5, "abc"])
def test_booking_with_invalid_ticket_count_returns_422(client, db_session, tickets):
    event = Event(
        code="BOOK-005",
        name="Strict Event",
        venue="City Hall",
        category="concert",
        starts_at=datetime.now(timezone.utc) + timedelta(days=30),
        ticket_price=Decimal("500.00"),
        seats_available=10,
    )
    db_session.add(event)
    db_session.commit()
    event_id = event.id

    credentials = {"email": "invalid@example.com", "password": "StrongPass123"}
    registered = client.post("/api/auth/register", json=credentials)
    assert registered.status_code == 201
    login = client.post("/api/auth/login", json=credentials)
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    response = client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": tickets},
        headers=headers,
    )

    assert response.status_code == 422
    db_session.refresh(event)
    assert event.seats_available == 10
    assert db_session.query(Booking).count() == 0

def test_booking_past_event_returns_409(client, db_session):
    event = Event(
        code="BOOK-006",
        name="Past Event",
        venue="City Hall",
        category="concert",
        starts_at=datetime.now(timezone.utc) - timedelta(days=365),
        ticket_price=Decimal("500.00"),
        seats_available=100,
    )
    db_session.add(event)
    db_session.commit()
    event_id = event.id

    credentials = {"email": "toolate@example.com", "password": "StrongPass123"}
    registered = client.post("/api/auth/register", json=credentials)
    assert registered.status_code == 201
    login = client.post("/api/auth/login", json=credentials)
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    response = client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": 1},
        headers=headers,
    )

    assert response.status_code == 409
    assert "started" in response.json()["detail"].lower()
    db_session.refresh(event)
    assert event.seats_available == 100
    assert db_session.query(Booking).count() == 0

def test_booking_missing_event_returns_404(client, db_session):
    credentials = {"email": "lost@example.com", "password": "StrongPass123"}
    registered = client.post("/api/auth/register", json=credentials)
    assert registered.status_code == 201
    login = client.post("/api/auth/login", json=credentials)
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    response = client.post(
        "/api/events/999999/book",
        json={"tickets": 1},
        headers=headers,
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Event not found"
    assert db_session.query(Booking).count() == 0

def test_booking_without_token_returns_401(client, db_session):
    event = Event(
        code="BOOK-007",
        name="Members Only Event",
        venue="City Hall",
        category="concert",
        starts_at=datetime.now(timezone.utc) + timedelta(days=30),
        ticket_price=Decimal("500.00"),
        seats_available=100,
    )
    db_session.add(event)
    db_session.commit()
    event_id = event.id

    response = client.post(f"/api/events/{event_id}/book", json={"tickets": 1})

    assert response.status_code == 401
    db_session.refresh(event)
    assert event.seats_available == 100
    assert db_session.query(Booking).count() == 0
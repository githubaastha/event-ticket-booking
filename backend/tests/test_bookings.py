from datetime import datetime, timedelta, timezone
from decimal import Decimal
import pytest

from app.models import Booking, BookingStatus, Event, User

import threading
from concurrent.futures import ThreadPoolExecutor

from fastapi.testclient import TestClient
from sqlalchemy.orm import sessionmaker

from app.database import get_db
from app.main import app as fastapi_app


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

    credentials = {"email": "booker@example.com", "password": "StrongPass123!"}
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

    credentials = {"email": "recorder@example.com", "password": "StrongPass123!"}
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

    credentials = {"email": "greedy@example.com", "password": "StrongPass123!"}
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

    credentials = {"email": "late@example.com", "password": "StrongPass123!"}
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

    credentials = {"email": "invalid@example.com", "password": "StrongPass123!"}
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

    credentials = {"email": "toolate@example.com", "password": "StrongPass123!"}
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
    credentials = {"email": "lost@example.com", "password": "StrongPass123!"}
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

def test_my_bookings_lists_only_own_bookings_newest_first(client, db_session):
    starts_at = datetime(2030, 1, 15, 18, 30, tzinfo=timezone.utc)
    event = Event(
        code="MINE-001",
        name="Listed Event",
        venue="City Hall",
        category="concert",
        starts_at=starts_at,
        ticket_price=Decimal("500.00"),
        seats_available=100,
    )
    db_session.add(event)
    db_session.commit()

    def register_and_login(email):
        credentials = {"email": email, "password": "StrongPass123!"}
        registered = client.post("/api/auth/register", json=credentials)
        assert registered.status_code == 201
        login = client.post("/api/auth/login", json=credentials)
        assert login.status_code == 200
        return {"Authorization": f"Bearer {login.json()['access_token']}"}

    headers_a = register_and_login("a@example.com")
    headers_b = register_and_login("b@example.com")
    user_a = db_session.query(User).filter_by(email="a@example.com").one()
    user_b = db_session.query(User).filter_by(email="b@example.com").one()

    now = datetime.now(timezone.utc)
    a_newer = Booking(
        user_id=user_a.id,
        event_id=event.id,
        tickets=2,
        total_price=Decimal("1000.00"),
        booked_at=now - timedelta(days=1),
    )
    a_older = Booking(
        user_id=user_a.id,
        event_id=event.id,
        tickets=1,
        total_price=Decimal("500.00"),
        booked_at=now - timedelta(days=2),
    )
    b_only = Booking(
        user_id=user_b.id,
        event_id=event.id,
        tickets=3,
        total_price=Decimal("1500.00"),
        booked_at=now - timedelta(hours=1),
    )
    db_session.add_all([a_older, b_only, a_newer])
    db_session.commit()

    response_a = client.get("/api/bookings/me", headers=headers_a)
    assert response_a.status_code == 200
    items_a = response_a.json()
    assert [item["id"] for item in items_a] == [a_newer.id, a_older.id]

    first = items_a[0]
    expected_fields = {
        "id",
        "event_id",
        "event_name",
        "event_starts_at",
        "tickets",
        "total_price",
        "booked_at",
        "status",
    }
    assert expected_fields <= set(first)
    assert first["event_id"] == event.id
    assert first["event_name"] == "Listed Event"
    assert datetime.fromisoformat(first["event_starts_at"]) == starts_at
    assert first["tickets"] == 2
    assert Decimal(str(first["total_price"])) == Decimal("1000.00")
    assert first["status"] == "confirmed"
    assert first["booked_at"]

    response_b = client.get("/api/bookings/me", headers=headers_b)
    assert response_b.status_code == 200
    assert [item["id"] for item in response_b.json()] == [b_only.id]

def test_user_can_cancel_own_booking_and_seats_return(client, db_session):
    event = Event(
        code="CANCEL-001",
        name="Cancellable Event",
        venue="City Hall",
        category="concert",
        starts_at=datetime.now(timezone.utc) + timedelta(days=30),
        ticket_price=Decimal("500.00"),
        seats_available=98,  # 100 seats minus the 2 already booked
    )
    db_session.add(event)
    db_session.commit()
    event_id = event.id

    credentials = {"email": "canceller@example.com", "password": "StrongPass123!"}
    registered = client.post("/api/auth/register", json=credentials)
    assert registered.status_code == 201
    login = client.post("/api/auth/login", json=credentials)
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    user = db_session.query(User).filter_by(email="canceller@example.com").one()
    booking = Booking(
        user_id=user.id,
        event_id=event_id,
        tickets=2,
        total_price=Decimal("1000.00"),
    )
    db_session.add(booking)
    db_session.commit()
    booking_id = booking.id

    response = client.post(f"/api/bookings/{booking_id}/cancel", headers=headers)

    assert response.status_code == 200
    body = response.json()
    assert body["id"] == booking_id
    assert body["status"] == "cancelled"

    db_session.refresh(booking)
    assert booking.status == BookingStatus.CANCELLED
    db_session.refresh(event)
    assert event.seats_available == 100

def test_user_cannot_cancel_another_users_booking(client, db_session):
    event = Event(
        code="CANCEL-002",
        name="Shared Event",
        venue="City Hall",
        category="concert",
        starts_at=datetime.now(timezone.utc) + timedelta(days=30),
        ticket_price=Decimal("500.00"),
        seats_available=98,  # 100 seats minus the 2 already booked
    )
    db_session.add(event)
    db_session.commit()
    event_id = event.id

    def register_and_login(email):
        credentials = {"email": email, "password": "StrongPass123!"}
        registered = client.post("/api/auth/register", json=credentials)
        assert registered.status_code == 201
        login = client.post("/api/auth/login", json=credentials)
        assert login.status_code == 200
        return {"Authorization": f"Bearer {login.json()['access_token']}"}

    register_and_login("owner@example.com")
    headers_b = register_and_login("intruder@example.com")

    owner = db_session.query(User).filter_by(email="owner@example.com").one()
    booking = Booking(
        user_id=owner.id,
        event_id=event_id,
        tickets=2,
        total_price=Decimal("1000.00"),
    )
    db_session.add(booking)
    db_session.commit()
    booking_id = booking.id

    response = client.post(f"/api/bookings/{booking_id}/cancel", headers=headers_b)

    assert response.status_code == 403
    assert "your own" in response.json()["detail"].lower()

    db_session.refresh(booking)
    assert booking.status == BookingStatus.CONFIRMED
    db_session.refresh(event)
    assert event.seats_available == 98

def test_cancel_booking_after_event_started_returns_409(client, db_session):
    credentials = {"email": "late-cancel@example.com", "password": "StrongPass123!"}
    registered = client.post("/api/auth/register", json=credentials)
    assert registered.status_code == 201
    login = client.post("/api/auth/login", json=credentials)
    assert login.status_code == 200
    token = login.json()["access_token"]

    user = db_session.query(User).filter_by(email=credentials["email"]).one()
    event = Event(
        code="CANCEL-PAST",
        name="Old Concert",
        venue="City Hall",
        category="concert",
        starts_at=datetime(2020, 1, 15, 18, 0, tzinfo=timezone.utc),
        ticket_price=Decimal("500.00"),
        seats_available=98,
    )
    db_session.add(event)
    db_session.commit()

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=2,
        total_price=Decimal("1000.00"),
    )
    db_session.add(booking)
    db_session.commit()

    response = client.post(
        f"/api/bookings/{booking.id}/cancel",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 409
    assert "started" in response.json()["detail"].lower()

    db_session.refresh(booking)
    db_session.refresh(event)
    assert booking.status == BookingStatus.CONFIRMED
    assert event.seats_available == 98

def test_cancelling_a_booking_twice_returns_409_and_seats_once(client, db_session):
    credentials = {"email": "twice@example.com", "password": "StrongPass123!"}
    registered = client.post("/api/auth/register", json=credentials)
    assert registered.status_code == 201
    login = client.post("/api/auth/login", json=credentials)
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    user = db_session.query(User).filter_by(email=credentials["email"]).one()
    event = Event(
        code="CANCEL-TWICE",
        name="Future Concert",
        venue="City Hall",
        category="concert",
        starts_at=datetime(2030, 1, 15, 18, 0, tzinfo=timezone.utc),
        ticket_price=Decimal("500.00"),
        seats_available=98,
    )
    db_session.add(event)
    db_session.commit()

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=2,
        total_price=Decimal("1000.00"),
    )
    db_session.add(booking)
    db_session.commit()

    first = client.post(f"/api/bookings/{booking.id}/cancel", headers=headers)
    assert first.status_code == 200

    second = client.post(f"/api/bookings/{booking.id}/cancel", headers=headers)

    assert second.status_code == 409
    assert "already" in second.json()["detail"].lower()

    db_session.refresh(event)
    assert event.seats_available == 100

def test_cancel_missing_booking_returns_404(client):
    credentials = {"email": "nobooking@example.com", "password": "StrongPass123!"}
    registered = client.post("/api/auth/register", json=credentials)
    assert registered.status_code == 201
    login = client.post("/api/auth/login", json=credentials)
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    response = client.post("/api/bookings/999999/cancel", headers=headers)

    assert response.status_code == 404
    assert response.json()["detail"] == "Booking not found"

def test_cancel_booking_without_token_returns_401(client, db_session):
    event = Event(
        code="CANCEL-003",
        name="Protected Event",
        venue="City Hall",
        category="concert",
        starts_at=datetime.now(timezone.utc) + timedelta(days=30),
        ticket_price=Decimal("500.00"),
        seats_available=98,  # 100 seats minus the 2 already booked
    )
    db_session.add(event)
    db_session.commit()
    event_id = event.id

    credentials = {"email": "owner@example.com", "password": "StrongPass123!"}
    registered = client.post("/api/auth/register", json=credentials)
    assert registered.status_code == 201
    owner = db_session.query(User).filter_by(email="owner@example.com").one()

    booking = Booking(
        user_id=owner.id,
        event_id=event_id,
        tickets=2,
        total_price=Decimal("1000.00"),
    )
    db_session.add(booking)
    db_session.commit()
    booking_id = booking.id

    response = client.post(f"/api/bookings/{booking_id}/cancel")

    assert response.status_code == 401
    db_session.refresh(booking)
    assert booking.status == BookingStatus.CONFIRMED
    db_session.refresh(event)
    assert event.seats_available == 98

def test_two_users_booking_last_seat_only_one_succeeds(client, db_session):
    event = Event(
        code="RACE-001",
        name="Last Seat Event",
        venue="City Hall",
        category="concert",
        starts_at=datetime.now(timezone.utc) + timedelta(days=30),
        ticket_price=Decimal("500.00"),
        seats_available=1,
    )
    db_session.add(event)
    db_session.commit()
    event_id = event.id

    def register_and_login(email):
        credentials = {"email": email, "password": "StrongPass123!"}
        registered = client.post("/api/auth/register", json=credentials)
        assert registered.status_code == 201
        login = client.post("/api/auth/login", json=credentials)
        assert login.status_code == 200
        return {"Authorization": f"Bearer {login.json()['access_token']}"}

    headers_a = register_and_login("racer-a@example.com")
    headers_b = register_and_login("racer-b@example.com")

    # Each request gets its own session, so the two requests really compete
    # in the database instead of sharing one session.
    session_factory = sessionmaker(bind=db_session.get_bind())

    def own_session_per_request():
        session = session_factory()
        try:
            yield session
        finally:
            session.close()

    previous_override = fastapi_app.dependency_overrides.get(get_db)
    fastapi_app.dependency_overrides[get_db] = own_session_per_request

    barrier = threading.Barrier(2)

    def book(headers):
        thread_client = TestClient(fastapi_app)
        barrier.wait(timeout=10)  # both threads send at the same moment
        return thread_client.post(
            f"/api/events/{event_id}/book",
            json={"tickets": 1},
            headers=headers,
        )

    try:
        with ThreadPoolExecutor(max_workers=2) as pool:
            futures = [pool.submit(book, headers_a), pool.submit(book, headers_b)]
            responses = [future.result() for future in futures]
    finally:
        fastapi_app.dependency_overrides[get_db] = previous_override

    assert sorted(response.status_code for response in responses) == [201, 409]
    db_session.refresh(event)
    assert event.seats_available == 0
    assert db_session.query(Booking).count() == 1
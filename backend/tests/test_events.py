from datetime import datetime, timedelta, timezone
from decimal import Decimal
import pytest
from app.models import Booking, Event, User


def test_admin_can_create_event(client, db_session, admin_headers):  # <- swap admin_headers for your helper
    payload = {
        "code": "CONCERT-001",
        "name": "Winter Concert",
        "venue": "City Hall",
        "category": "concert",
        "starts_at": "2030-01-15T18:30:00+00:00",
        "ticket_price": "1500.00",
        "seats_available": 100,
    }

    response = client.post("/api/events", json=payload, headers=admin_headers)

    assert response.status_code == 201
    body = response.json()
    assert body["id"]
    assert body["code"] == "CONCERT-001"
    assert body["name"] == "Winter Concert"
    assert body["venue"] == "City Hall"
    assert body["category"] == "concert"
    assert body["seats_available"] == 100
    assert Decimal(str(body["ticket_price"])) == Decimal("1500.00")
    assert datetime.fromisoformat(body["starts_at"]) == datetime(
        2030, 1, 15, 18, 30, tzinfo=timezone.utc
    )

    saved = db_session.query(Event).filter_by(code="CONCERT-001").one()
    assert saved.seats_available == 100

def test_regular_user_cannot_create_event(client, db_session):
    credentials = {"email": "user@example.com", "password": "StrongPass123!"}

    registered = client.post("/api/auth/register", json=credentials)
    assert registered.status_code == 201

    login = client.post("/api/auth/login", json=credentials)
    assert login.status_code == 200
    token = login.json()["access_token"]

    payload = {
        "code": "CONCERT-002",
        "name": "Spring Concert",
        "venue": "City Hall",
        "category": "concert",
        "starts_at": "2030-03-01T18:00:00+00:00",
        "ticket_price": "500.00",
        "seats_available": 100,
    }

    response = client.post(
        "/api/events",
        json=payload,
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403
    assert db_session.query(Event).count() == 0

def test_create_event_without_token_returns_401(client, db_session):
    payload = {
        "code": "CONCERT-003",
        "name": "Summer Concert",
        "venue": "City Hall",
        "category": "concert",
        "starts_at": "2030-06-01T18:00:00+00:00",
        "ticket_price": "500.00",
        "seats_available": 100,
    }

    response = client.post("/api/events", json=payload)

    assert response.status_code == 401
    assert db_session.query(Event).count() == 0


def test_create_event_with_duplicate_code_returns_409(
    client, db_session, admin_headers
):
    first = {
        "code": "CONCERT-004",
        "name": "Autumn Concert",
        "venue": "City Hall",
        "category": "concert",
        "starts_at": "2030-09-01T18:00:00+00:00",
        "ticket_price": "500.00",
        "seats_available": 100,
    }
    created = client.post("/api/events", json=first, headers=admin_headers)
    assert created.status_code == 201

    second = {
        **first,
        "name": "Another Concert",
        "venue": "Town Square",
        "ticket_price": "900.00",
        "seats_available": 50,
    }
    response = client.post("/api/events", json=second, headers=admin_headers)

    assert response.status_code == 409
    assert "already" in response.json()["detail"].lower()
    assert db_session.query(Event).count() == 1


def test_create_event_with_negative_seats_returns_422(
    client, db_session, admin_headers
):
    payload = {
        "code": "CONCERT-005",
        "name": "Winter Concert",
        "venue": "City Hall",
        "category": "concert",
        "starts_at": "2030-01-15T18:30:00+00:00",
        "ticket_price": "500.00",
        "seats_available": -1,
    }

    response = client.post("/api/events", json=payload, headers=admin_headers)

    assert response.status_code == 422
    assert db_session.query(Event).count() == 0

def test_create_event_with_negative_price_returns_422(client, db_session, admin_headers):
    payload = {
        "code": "CONCERT-006",
        "name": "Cheap Concert",
        "venue": "City Hall",
        "category": "concert",
        "starts_at": "2030-10-01T18:00:00+00:00",
        "ticket_price": "-10.00",
        "seats_available": 100,
    }

    response = client.post("/api/events", json=payload, headers=admin_headers)

    assert response.status_code == 422
    assert db_session.query(Event).count() == 0

def test_list_events_returns_only_upcoming_sorted_by_start(client, db_session):
    now = datetime.now(timezone.utc)

    def make_event(code, starts_at):
        return Event(
            code=code,
            name=f"Event {code}",
            venue="City Hall",
            category="concert",
            starts_at=starts_at,
            ticket_price=Decimal("500.00"),
            seats_available=100,
        )

    db_session.add_all(
        [
            make_event("LATER", now + timedelta(days=30)),
            make_event("PAST", now - timedelta(days=1)),
            make_event("SOONER", now + timedelta(days=10)),
        ]
    )
    db_session.commit()

    credentials = {"email": "lister@example.com", "password": "StrongPass123!"}
    registered = client.post("/api/auth/register", json=credentials)
    assert registered.status_code == 201
    login = client.post("/api/auth/login", json=credentials)
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    response = client.get("/api/events", headers=headers)

    assert response.status_code == 200
    assert [event["code"] for event in response.json()] == ["SOONER", "LATER"]

def test_search_events_by_category_returns_upcoming_matches_in_order(
    client, db_session
):
    now = datetime.now(timezone.utc)

    def make_event(code, category, starts_at):
        return Event(
            code=code,
            name=f"Event {code}",
            venue="City Hall",
            category=category,
            starts_at=starts_at,
            ticket_price=Decimal("500.00"),
            seats_available=100,
        )

    db_session.add_all(
        [
            make_event("CONC-LATER", "concert", now + timedelta(days=30)),
            make_event("THEATRE", "theatre", now + timedelta(days=5)),
            make_event("CONC-PAST", "concert", now - timedelta(days=1)),
            make_event("CONC-SOONER", "Concert", now + timedelta(days=10)),
        ]
    )
    db_session.commit()

    credentials = {"email": "searcher@example.com", "password": "StrongPass123!"}
    registered = client.post("/api/auth/register", json=credentials)
    assert registered.status_code == 201
    login = client.post("/api/auth/login", json=credentials)
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    response = client.get(
        "/api/events/search", params={"category": "concert"}, headers=headers
    )

    assert response.status_code == 200
    assert [event["code"] for event in response.json()] == [
        "CONC-SOONER",
        "CONC-LATER",
    ]

def test_search_events_by_name_is_case_insensitive_and_upcoming_only(client, db_session):
    def make_event(code, name, year):
        return Event(
            code=code,
            name=name,
            venue="City Hall",
            category="concert",
            starts_at=datetime(year, 1, 15, 18, 0, tzinfo=timezone.utc),
            ticket_price=Decimal("500.00"),
            seats_available=100,
        )

    db_session.add_all(
        [
            make_event("NAME-LATER", "Winter Gala", 2031),
            make_event("NAME-SOONER", "WINTER Concert", 2030),
            make_event("NAME-OTHER", "Summer Fest", 2032),
            make_event("NAME-PAST", "Winter Past", 2020),
        ]
    )
    db_session.commit()

    credentials = {"email": "searcher@example.com", "password": "StrongPass123!"}
    registered = client.post("/api/auth/register", json=credentials)
    assert registered.status_code == 201
    login = client.post("/api/auth/login", json=credentials)
    assert login.status_code == 200
    token = login.json()["access_token"]

    response = client.get(
        "/api/events/search",
        params={"name": "winter"},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert [event["code"] for event in response.json()] == ["NAME-SOONER", "NAME-LATER"]

def test_search_events_by_venue_is_case_insensitive_and_upcoming_only(client, db_session):
    def make_event(code, venue, year):
        return Event(
            code=code,
            name="Some Event",
            venue=venue,
            category="concert",
            starts_at=datetime(year, 1, 15, 18, 0, tzinfo=timezone.utc),
            ticket_price=Decimal("500.00"),
            seats_available=100,
        )

    db_session.add_all(
        [
            make_event("VEN-LATER", "Grand Hall East", 2031),
            make_event("VEN-SOONER", "GRAND HALL", 2030),
            make_event("VEN-OTHER", "Town Square", 2032),
            make_event("VEN-PAST", "Grand Hall Old", 2020),
        ]
    )
    db_session.commit()

    credentials = {"email": "venue-searcher@example.com", "password": "StrongPass123!"}
    registered = client.post("/api/auth/register", json=credentials)
    assert registered.status_code == 201
    login = client.post("/api/auth/login", json=credentials)
    assert login.status_code == 200
    token = login.json()["access_token"]

    response = client.get(
        "/api/events/search",
        params={"venue": "grand hall"},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert [event["code"] for event in response.json()] == ["VEN-SOONER", "VEN-LATER"]

def test_search_events_by_date_range_includes_both_boundary_days(
    client, db_session
):
    def make_event(code, starts_at):
        return Event(
            code=code,
            name=f"Event {code}",
            venue="City Hall",
            category="concert",
            starts_at=starts_at,
            ticket_price=Decimal("500.00"),
            seats_available=100,
        )

    utc = timezone.utc
    db_session.add_all(
        [
            make_event("AFTER", datetime(2030, 7, 1, 0, 0, tzinfo=utc)),
            make_event("LAST-DAY", datetime(2030, 6, 30, 23, 30, tzinfo=utc)),
            make_event("BEFORE", datetime(2030, 5, 31, 23, 59, tzinfo=utc)),
            make_event("INSIDE", datetime(2030, 6, 15, 12, 0, tzinfo=utc)),
            make_event("FIRST-DAY", datetime(2030, 6, 1, 0, 0, tzinfo=utc)),
        ]
    )
    db_session.commit()

    credentials = {"email": "ranger@example.com", "password": "StrongPass123!"}
    registered = client.post("/api/auth/register", json=credentials)
    assert registered.status_code == 201
    login = client.post("/api/auth/login", json=credentials)
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    response = client.get(
        "/api/events/search",
        params={"date_from": "2030-06-01", "date_to": "2030-06-30"},
        headers=headers,
    )

    assert response.status_code == 200
    assert [event["code"] for event in response.json()] == [
        "FIRST-DAY",
        "INSIDE",
        "LAST-DAY",
    ]


def test_search_events_by_price_range_is_inclusive_and_upcoming_only(client, db_session):
    def make_event(code, price, year):
        return Event(
            code=code,
            name="Some Event",
            venue="City Hall",
            category="concert",
            starts_at=datetime(year, 1, 15, 18, 0, tzinfo=timezone.utc),
            ticket_price=Decimal(price),
            seats_available=100,
        )

    db_session.add_all(
        [
            make_event("PRICE-MID", "500.00", 2032),
            make_event("PRICE-MIN", "100.00", 2031),
            make_event("PRICE-MAX", "1000.00", 2030),
            make_event("PRICE-CHEAP", "99.99", 2033),
            make_event("PRICE-PRICEY", "1000.01", 2034),
        ]
    )
    db_session.commit()

    credentials = {"email": "price-searcher@example.com", "password": "StrongPass123!"}
    registered = client.post("/api/auth/register", json=credentials)
    assert registered.status_code == 201
    login = client.post("/api/auth/login", json=credentials)
    assert login.status_code == 200
    token = login.json()["access_token"]

    response = client.get(
        "/api/events/search",
        params={"min_price": "100", "max_price": "1000"},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert [event["code"] for event in response.json()] == [
        "PRICE-MAX",
        "PRICE-MIN",
        "PRICE-MID",
    ]

def test_search_events_combines_filters_with_and(client, db_session):
    now = datetime.now(timezone.utc)

    def make_event(code, category, price, starts_at):
        return Event(
            code=code,
            name=f"Event {code}",
            venue="City Hall",
            category=category,
            starts_at=starts_at,
            ticket_price=Decimal(price),
            seats_available=100,
        )

    db_session.add_all(
        [
            make_event("MATCH-LATER", "concert", "1000.00", now + timedelta(days=30)),
            make_event("THEATRE-OK-PRICE", "theatre", "500.00", now + timedelta(days=3)),
            make_event("CONCERT-PAST", "concert", "500.00", now - timedelta(days=1)),
            make_event("MATCH-SOONER", "concert", "100.00", now + timedelta(days=10)),
            make_event("CONCERT-PRICEY", "concert", "1000.01", now + timedelta(days=5)),
        ]
    )
    db_session.commit()

    credentials = {"email": "combiner@example.com", "password": "StrongPass123!"}
    registered = client.post("/api/auth/register", json=credentials)
    assert registered.status_code == 201
    login = client.post("/api/auth/login", json=credentials)
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    response = client.get(
        "/api/events/search",
        params={"category": "concert", "min_price": 100, "max_price": 1000},
        headers=headers,
    )

    assert response.status_code == 200
    assert [event["code"] for event in response.json()] == [
        "MATCH-SOONER",
        "MATCH-LATER",
    ]

def test_search_with_min_price_above_max_price_returns_422(client):
    credentials = {"email": "pricer@example.com", "password": "StrongPass123!"}
    registered = client.post("/api/auth/register", json=credentials)
    assert registered.status_code == 201
    login = client.post("/api/auth/login", json=credentials)
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    response = client.get(
        "/api/events/search",
        params={"min_price": 500, "max_price": 100},
        headers=headers,
    )

    assert response.status_code == 422
    assert "min_price" in str(response.json()["detail"])


def test_search_with_date_from_after_date_to_returns_422(client):
    credentials = {"email": "bad-dates@example.com", "password": "StrongPass123!"}
    registered = client.post("/api/auth/register", json=credentials)
    assert registered.status_code == 201
    login = client.post("/api/auth/login", json=credentials)
    assert login.status_code == 200
    token = login.json()["access_token"]

    response = client.get(
        "/api/events/search",
        params={"date_from": "2030-06-30", "date_to": "2030-06-01"},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 422
    assert "date_from" in response.json()["detail"]

def test_admin_can_update_event(client, db_session, admin_headers):
    event = Event(
        code="UPD-001",
        name="Old Name",
        venue="City Hall",
        category="concert",
        starts_at=datetime(2030, 1, 15, 18, 30, tzinfo=timezone.utc),
        ticket_price=Decimal("500.00"),
        seats_available=100,
    )
    db_session.add(event)
    db_session.commit()

    payload = {
        "code": "UPD-001",
        "name": "New Name",
        "venue": "Town Square",
        "category": "theatre",
        "starts_at": "2031-02-20T19:00:00+00:00",
        "ticket_price": "750.00",
        "seats_available": 80,
    }

    response = client.put(
        f"/api/events/{event.id}", json=payload, headers=admin_headers
    )

    assert response.status_code == 200
    body = response.json()
    assert body["id"] == event.id
    assert body["code"] == "UPD-001"
    assert body["name"] == "New Name"
    assert body["venue"] == "Town Square"
    assert body["category"] == "theatre"
    assert body["seats_available"] == 80
    assert Decimal(str(body["ticket_price"])) == Decimal("750.00")
    assert datetime.fromisoformat(body["starts_at"]) == datetime(
        2031, 2, 20, 19, 0, tzinfo=timezone.utc
    )

    db_session.refresh(event)
    assert event.name == "New Name"
    assert event.venue == "Town Square"
    assert event.category == "theatre"
    assert event.ticket_price == Decimal("750.00")
    assert event.seats_available == 80
    assert event.starts_at == datetime(2031, 2, 20, 19, 0, tzinfo=timezone.utc)


def test_update_event_with_code_of_another_event_returns_409(
    client, db_session, admin_headers
):
    def make_event(code, name):
        return Event(
            code=code,
            name=name,
            venue="City Hall",
            category="concert",
            starts_at=datetime(2030, 1, 15, 18, 30, tzinfo=timezone.utc),
            ticket_price=Decimal("500.00"),
            seats_available=100,
        )

    first = make_event("A-001", "Event A")
    second = make_event("B-001", "Event B")
    db_session.add_all([first, second])
    db_session.commit()

    payload = {
        "code": "A-001",
        "name": "Renamed B",
        "venue": "Town Square",
        "category": "theatre",
        "starts_at": "2031-02-20T19:00:00+00:00",
        "ticket_price": "750.00",
        "seats_available": 80,
    }

    response = client.put(
        f"/api/events/{second.id}", json=payload, headers=admin_headers
    )

    assert response.status_code == 409
    assert "already" in response.json()["detail"].lower()

    db_session.refresh(second)
    assert second.code == "B-001"
    assert second.name == "Event B"

def test_update_missing_event_returns_404(client, db_session, admin_headers):
    payload = {
        "code": "GHOST-001",
        "name": "Ghost Event",
        "venue": "City Hall",
        "category": "concert",
        "starts_at": "2030-01-15T18:30:00+00:00",
        "ticket_price": "500.00",
        "seats_available": 100,
    }

    response = client.put("/api/events/999999", json=payload, headers=admin_headers)

    assert response.status_code == 404
    assert db_session.query(Event).count() == 0

def test_admin_can_delete_event(client, db_session, admin_headers):
    event = Event(
        code="DEL-001",
        name="Doomed Event",
        venue="City Hall",
        category="concert",
        starts_at=datetime(2030, 1, 15, 18, 30, tzinfo=timezone.utc),
        ticket_price=Decimal("500.00"),
        seats_available=100,
    )
    db_session.add(event)
    db_session.commit()
    event_id = event.id

    response = client.delete(f"/api/events/{event_id}", headers=admin_headers)

    assert response.status_code == 204
    assert response.content == b""
    assert db_session.get(Event, event_id) is None
    assert db_session.query(Event).count() == 0


def test_delete_event_with_bookings_returns_409(client, db_session, admin_headers):
    user = User(email="booker@example.com", hashed_password="hash")
    event = Event(
        code="DEL-002",
        name="Booked Event",
        venue="City Hall",
        category="concert",
        starts_at=datetime(2030, 1, 15, 18, 30, tzinfo=timezone.utc),
        ticket_price=Decimal("500.00"),
        seats_available=98,
    )
    booking = Booking(
        user=user,
        event=event,
        tickets=2,
        total_price=Decimal("1000.00"),
    )
    db_session.add_all([user, event, booking])
    db_session.commit()
    event_id = event.id

    response = client.delete(f"/api/events/{event_id}", headers=admin_headers)

    assert response.status_code == 409
    assert "bookings" in response.json()["detail"].lower()
    assert db_session.get(Event, event_id) is not None
    assert db_session.query(Booking).count() == 1

def test_admin_can_add_seats_to_event(client, db_session, admin_headers):
    event = Event(
        code="SEATS-001",
        name="Growing Event",
        venue="City Hall",
        category="concert",
        starts_at=datetime(2030, 1, 15, 18, 30, tzinfo=timezone.utc),
        ticket_price=Decimal("500.00"),
        seats_available=100,
    )
    db_session.add(event)
    db_session.commit()
    event_id = event.id

    response = client.post(
        f"/api/events/{event_id}/add-seats",
        json={"seats": 50},
        headers=admin_headers,
    )

    assert response.status_code == 200
    body = response.json()
    assert body["id"] == event_id
    assert body["code"] == "SEATS-001"
    assert body["seats_available"] == 150

    db_session.refresh(event)
    assert event.seats_available == 150

@pytest.mark.parametrize("seats", [0, -5])
def test_add_seats_with_non_positive_number_returns_422(
    client, db_session, admin_headers, seats
):
    event = Event(
        code=f"SEATS-BAD-{seats}",
        name="Fixed Event",
        venue="City Hall",
        category="concert",
        starts_at=datetime(2030, 1, 15, 18, 30, tzinfo=timezone.utc),
        ticket_price=Decimal("500.00"),
        seats_available=100,
    )
    db_session.add(event)
    db_session.commit()
    event_id = event.id

    response = client.post(
        f"/api/events/{event_id}/add-seats",
        json={"seats": seats},
        headers=admin_headers,
    )

    assert response.status_code == 422

    db_session.refresh(event)
    assert event.seats_available == 100

def test_delete_missing_event_returns_404(client, admin_headers):
    response = client.delete("/api/events/999999", headers=admin_headers)

    assert response.status_code == 404
    assert response.json()["detail"] == "Event not found"

def test_add_seats_to_missing_event_returns_404(client, admin_headers):
    response = client.post(
        "/api/events/999999/add-seats",
        json={"seats": 10},
        headers=admin_headers,
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Event not found"

def test_regular_user_cannot_update_event(client, db_session):
    event = Event(
        code="LOCK-001",
        name="Locked Event",
        venue="City Hall",
        category="concert",
        starts_at=datetime(2030, 1, 15, 18, 30, tzinfo=timezone.utc),
        ticket_price=Decimal("500.00"),
        seats_available=100,
    )
    db_session.add(event)
    db_session.commit()
    event_id = event.id

    credentials = {"email": "regular@example.com", "password": "StrongPass123!"}
    registered = client.post("/api/auth/register", json=credentials)
    assert registered.status_code == 201
    login = client.post("/api/auth/login", json=credentials)
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    payload = {
        "code": "LOCK-001",
        "name": "Hacked Name",
        "venue": "Town Square",
        "category": "theatre",
        "starts_at": "2031-02-20T19:00:00+00:00",
        "ticket_price": "1.00",
        "seats_available": 1,
    }
    response = client.put(f"/api/events/{event_id}", json=payload, headers=headers)

    assert response.status_code == 403
    db_session.refresh(event)
    assert event.name == "Locked Event"
    assert event.venue == "City Hall"
    assert event.seats_available == 100

def test_regular_user_cannot_delete_event(client, db_session):
    event = Event(
        code="LOCK-002",
        name="Locked Event",
        venue="City Hall",
        category="concert",
        starts_at=datetime(2030, 1, 15, 18, 30, tzinfo=timezone.utc),
        ticket_price=Decimal("500.00"),
        seats_available=100,
    )
    db_session.add(event)
    db_session.commit()
    event_id = event.id

    credentials = {"email": "regular@example.com", "password": "StrongPass123!"}
    registered = client.post("/api/auth/register", json=credentials)
    assert registered.status_code == 201
    login = client.post("/api/auth/login", json=credentials)
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    response = client.delete(f"/api/events/{event_id}", headers=headers)

    assert response.status_code == 403
    assert db_session.get(Event, event_id) is not None

def test_regular_user_cannot_add_seats(client, db_session):
    event = Event(
        code="LOCK-003",
        name="Locked Event",
        venue="City Hall",
        category="concert",
        starts_at=datetime(2030, 1, 15, 18, 30, tzinfo=timezone.utc),
        ticket_price=Decimal("500.00"),
        seats_available=100,
    )
    db_session.add(event)
    db_session.commit()
    event_id = event.id

    credentials = {"email": "regular@example.com", "password": "StrongPass123!"}
    registered = client.post("/api/auth/register", json=credentials)
    assert registered.status_code == 201
    login = client.post("/api/auth/login", json=credentials)
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    response = client.post(
        f"/api/events/{event_id}/add-seats",
        json={"seats": 10},
        headers=headers,
    )

    assert response.status_code == 403
    db_session.refresh(event)
    assert event.seats_available == 100

@pytest.mark.parametrize(
    "method, suffix, body",
    [
        (
            "PUT",
            "",
            {
                "code": "NOAUTH-001",
                "name": "Hacked Name",
                "venue": "Town Square",
                "category": "theatre",
                "starts_at": "2031-02-20T19:00:00+00:00",
                "ticket_price": "1.00",
                "seats_available": 1,
            },
        ),
        ("DELETE", "", None),
        ("POST", "/add-seats", {"seats": 10}),
    ],
)
def test_event_changes_without_token_return_401(
    client, db_session, method, suffix, body
):
    event = Event(
        code="NOAUTH-001",
        name="Locked Event",
        venue="City Hall",
        category="concert",
        starts_at=datetime(2030, 1, 15, 18, 30, tzinfo=timezone.utc),
        ticket_price=Decimal("500.00"),
        seats_available=100,
    )
    db_session.add(event)
    db_session.commit()
    event_id = event.id

    response = client.request(method, f"/api/events/{event_id}{suffix}", json=body)

    assert response.status_code == 401
    db_session.refresh(event)  # raises an error if the event was deleted
    assert event.name == "Locked Event"
    assert event.seats_available == 100

def test_add_seats_with_fractional_number_returns_422(
    client, db_session, admin_headers
):
    event = Event(
        code="FRAC-001",
        name="Fixed Event",
        venue="City Hall",
        category="concert",
        starts_at=datetime(2030, 1, 15, 18, 30, tzinfo=timezone.utc),
        ticket_price=Decimal("500.00"),
        seats_available=100,
    )
    db_session.add(event)
    db_session.commit()
    event_id = event.id

    response = client.post(
        f"/api/events/{event_id}/add-seats",
        json={"seats": 1.5},
        headers=admin_headers,
    )

    assert response.status_code == 422
    db_session.refresh(event)
    assert event.seats_available == 100

@pytest.mark.parametrize("path", ["/api/events", "/api/events/search"])
def test_listing_and_search_without_token_return_401(client, path):
    response = client.get(path)

    assert response.status_code == 401


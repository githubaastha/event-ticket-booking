from datetime import datetime, timedelta, timezone
from decimal import Decimal

from app.models import Event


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
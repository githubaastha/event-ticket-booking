from datetime import datetime, timezone
from decimal import Decimal

from app.models import Event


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
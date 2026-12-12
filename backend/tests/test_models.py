from app.models import User, UserRole
import pytest
from sqlalchemy.exc import IntegrityError
from sqlalchemy import delete
from datetime import datetime, timezone
from decimal import Decimal
from app.models import Booking, BookingStatus, Event, User, UserRole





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

def test_event_can_be_saved_and_read_back(db_session):
    starts_at = datetime(2030, 1, 15, 18, 30, tzinfo=timezone.utc)
    event = Event(
        code="CONCERT-001",
        name="Winter Concert",
        venue="City Hall",
        category="concert",
        starts_at=starts_at,
        ticket_price=Decimal("1500.00"),
        seats_available=100,
    )
    db_session.add(event)
    db_session.commit()

    saved = db_session.query(Event).filter_by(code="CONCERT-001").one()

    assert saved.id is not None
    assert saved.name == "Winter Concert"
    assert saved.venue == "City Hall"
    assert saved.category == "concert"
    assert saved.starts_at == starts_at
    assert saved.starts_at.tzinfo is not None
    assert saved.ticket_price == Decimal("1500.00")
    assert saved.seats_available == 100

def test_duplicate_event_code_is_rejected(db_session):
    starts_at = datetime(2030, 1, 15, 18, 30, tzinfo=timezone.utc)

    db_session.add(
        Event(
            code="CONCERT-001",
            name="Winter Concert",
            venue="City Hall",
            category="concert",
            starts_at=starts_at,
            ticket_price=Decimal("1500.00"),
            seats_available=100,
        )
    )
    db_session.commit()

    db_session.add(
        Event(
            code="CONCERT-001",
            name="Another Concert",
            venue="Town Square",
            category="concert",
            starts_at=starts_at,
            ticket_price=Decimal("900.00"),
            seats_available=50,
        )
    )
    with pytest.raises(IntegrityError):
        db_session.commit()

    db_session.rollback()

    assert db_session.query(Event).count() == 1

def test_event_with_negative_seats_is_rejected(db_session):
    db_session.add(
        Event(
            code="CONCERT-001",
            name="Winter Concert",
            venue="City Hall",
            category="concert",
            starts_at=datetime(2030, 1, 15, 18, 30, tzinfo=timezone.utc),
            ticket_price=Decimal("1500.00"),
            seats_available=-1,
        )
    )
    with pytest.raises(IntegrityError):
        db_session.commit()

    db_session.rollback()

    assert db_session.query(Event).count() == 0

def test_booking_can_be_saved_with_default_status_and_booked_at(db_session):
    user = User(email="buyer@example.com", hashed_password="hashed-value")
    event = Event(
        code="CONCERT-001",
        name="Winter Concert",
        venue="City Hall",
        category="concert",
        starts_at=datetime(2030, 1, 15, 18, 30, tzinfo=timezone.utc),
        ticket_price=Decimal("1500.00"),
        seats_available=100,
    )
    db_session.add_all([user, event])
    db_session.commit()

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=2,
        total_price=Decimal("3000.00"),
    )
    db_session.add(booking)
    db_session.commit()

    saved = db_session.query(Booking).one()

    assert saved.id is not None
    assert saved.user_id == user.id
    assert saved.event_id == event.id
    assert saved.tickets == 2
    assert saved.total_price == Decimal("3000.00")
    assert saved.status == BookingStatus.CONFIRMED
    assert saved.booked_at is not None
    assert saved.booked_at.tzinfo is not None

def test_booking_with_zero_tickets_is_rejected(db_session):
    user = User(email="buyer@example.com", hashed_password="hashed-value")
    event = Event(
        code="CONCERT-001",
        name="Winter Concert",
        venue="City Hall",
        category="concert",
        starts_at=datetime(2030, 1, 15, 18, 30, tzinfo=timezone.utc),
        ticket_price=Decimal("1500.00"),
        seats_available=100,
    )
    db_session.add_all([user, event])
    db_session.commit()

    db_session.add(
        Booking(
            user_id=user.id,
            event_id=event.id,
            tickets=0,
            total_price=Decimal("0.00"),
        )
    )
    with pytest.raises(IntegrityError):
        db_session.commit()

    db_session.rollback()

    assert db_session.query(Booking).count() == 0

def test_booking_links_to_user_and_event_both_ways(db_session):
    user = User(email="booker@example.com", hashed_password="hash")
    event = Event(
        code="CONCERT-003",
        name="Summer Concert",
        venue="City Hall",
        category="concert",
        starts_at=datetime(2030, 6, 1, 18, 0, tzinfo=timezone.utc),
        ticket_price=Decimal("500.00"),
        seats_available=100,
    )
    booking = Booking(
        user=user,
        event=event,
        tickets=2,
        total_price=Decimal("1000.00"),
    )
    db_session.add_all([user, event, booking])
    db_session.commit()

    assert booking.user == user
    assert booking.event == event
    assert user.bookings == [booking]
    assert event.bookings == [booking]

def test_event_with_bookings_cannot_be_deleted(db_session):
    user = User(email="booker@example.com", hashed_password="hash")
    event = Event(
        code="CONCERT-004",
        name="Autumn Concert",
        venue="City Hall",
        category="concert",
        starts_at=datetime(2030, 9, 1, 18, 0, tzinfo=timezone.utc),
        ticket_price=Decimal("500.00"),
        seats_available=100,
    )
    booking = Booking(
        user=user,
        event=event,
        tickets=2,
        total_price=Decimal("1000.00"),
    )
    db_session.add_all([user, event, booking])
    db_session.commit()

    with pytest.raises(IntegrityError):
        db_session.execute(delete(Event).where(Event.id == event.id))

    db_session.rollback()

    assert db_session.query(Event).count() == 1
    assert db_session.query(Booking).count() == 1
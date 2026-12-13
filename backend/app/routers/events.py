from datetime import date, datetime, time, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user, require_admin
from app.models import Event
from app.schemas import EventCreate, EventResponse,AddSeatsRequest
from decimal import Decimal

router = APIRouter(prefix="/api/events", tags=["events"])


@router.post(
    "",
    status_code=201,
    response_model=EventResponse,
    dependencies=[Depends(require_admin)],
)
def create_event(payload: EventCreate, db: Session = Depends(get_db)):
    """Create an event. Admin only."""
    event = Event(**payload.model_dump())
    db.add(event)
    try:
        db.commit()
    except IntegrityError:
        # The database's unique rule on the event code caught a duplicate.
        db.rollback()
        raise HTTPException(status_code=409, detail="Event code already exists")
    db.refresh(event)
    return event


@router.get(
    "",
    response_model=list[EventResponse],
    dependencies=[Depends(get_current_user)],
)
def list_upcoming_events(db: Session = Depends(get_db)):
    """List events that have not started yet, soonest first. Needs a logged-in user."""
    now = datetime.now(timezone.utc)
    return (
        db.query(Event)
        .filter(Event.starts_at > now)
        .order_by(Event.starts_at.asc())
        .all()
    )


# Keep /search above any route with a path parameter such as /{event_id}.
@router.get(
    "/search",
    response_model=list[EventResponse],
    dependencies=[Depends(get_current_user)],
)
def search_events(
    category: str | None = None,
    name: str | None = None,
    venue: str | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
    min_price: Decimal | None = None,
    max_price: Decimal | None = None,
    db: Session = Depends(get_db),
):
    """Search upcoming events. Filters are optional and added one at a time."""
    now = datetime.now(timezone.utc)
    if min_price is not None and max_price is not None and min_price > max_price:
        raise HTTPException(
            status_code=422,
            detail="min_price cannot be greater than max_price",
        )
    if date_from is not None and date_to is not None and date_from > date_to:
        raise HTTPException(
            status_code=422,
            detail="date_from cannot be after date_to",
        )
    query = db.query(Event).filter(Event.starts_at > now)

    if category is not None:
        # Compare lowercase to lowercase so "%" and "_" stay plain characters.
        query = query.filter(func.lower(Event.category) == category.lower())

    if name is not None:
        # autoescape makes "%" and "_" in the search text plain characters.
        query = query.filter(func.lower(Event.name).contains(name.lower(), autoescape=True))

    if venue is not None:
        query = query.filter(func.lower(Event.venue).contains(venue.lower(), autoescape=True))

    if date_from is not None:
        # From the very start of that day, in UTC.
        start = datetime.combine(date_from, time.min, tzinfo=timezone.utc)
        query = query.filter(Event.starts_at >= start)

    if date_to is not None:
        # Up to the end of that day: stop before midnight of the next day.
        end = datetime.combine(date_to + timedelta(days=1), time.min, tzinfo=timezone.utc)
        query = query.filter(Event.starts_at < end)

    if min_price is not None:
        query = query.filter(Event.ticket_price >= min_price)

    if max_price is not None:
        query = query.filter(Event.ticket_price <= max_price)

    return query.order_by(Event.starts_at.asc()).all()

@router.put(
    "/{event_id}",
    response_model=EventResponse,
    dependencies=[Depends(require_admin)],
)
def update_event(event_id: int, payload: EventCreate, db: Session = Depends(get_db)):
    """Replace all fields of an event. Admin only."""
    event = db.get(Event, event_id)
    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")

    for field, value in payload.model_dump().items():
        setattr(event, field, value)

    try:
        db.commit()
    except IntegrityError:
        # The database's unique rule on the event code caught a duplicate.
        db.rollback()
        raise HTTPException(status_code=409, detail="Event code already exists")
    db.refresh(event)
    return event


@router.delete(
    "/{event_id}",
    status_code=204,
    dependencies=[Depends(require_admin)],
)
def delete_event(event_id: int, db: Session = Depends(get_db)):
    """Delete an event. Admin only. Events that have bookings cannot be deleted."""
    event = db.get(Event, event_id)
    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")

    db.delete(event)
    try:
        db.commit()
    except IntegrityError:
        # Booking history is protected by the database (RESTRICT decision).
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Event has bookings and cannot be deleted",
        )


@router.post(
    "/{event_id}/add-seats",
    response_model=EventResponse,
    dependencies=[Depends(require_admin)],
)
def add_seats(event_id: int, payload: AddSeatsRequest, db: Session = Depends(get_db)):
    """Increase an event's available seats. Admin only."""
    event = db.get(Event, event_id)
    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")

    event.seats_available += payload.seats
    db.commit()
    db.refresh(event)
    return event
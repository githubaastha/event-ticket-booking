from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import update
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import Booking, Event, User
from app.schemas import BookingResponse, BookRequest

router = APIRouter(prefix="/api/events", tags=["bookings"])


@router.post(
    "/{event_id}/book",
    status_code=201,
    response_model=BookingResponse,
)
def book_tickets(
    event_id: int,
    payload: BookRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Reserve tickets: lower the seats in one atomic UPDATE and save the booking."""
    event = db.get(Event, event_id)
    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")

    # An event that has already started cannot be booked.
    if event.starts_at <= datetime.now(timezone.utc):
        raise HTTPException(status_code=409, detail="Event has already started")

    # The price is read now, so later price changes never alter this booking.
    total_price = event.ticket_price * payload.tickets

    result = db.execute(
        update(Event)
        .where(Event.id == event_id, Event.seats_available >= payload.tickets)
        .values(seats_available=Event.seats_available - payload.tickets)
    )

    if result.rowcount == 0:
        # The WHERE check failed: not enough seats, so nothing was changed.
        db.rollback()
        raise HTTPException(status_code=409, detail="Not enough seats available")

    db.add(
        Booking(
            user_id=current_user.id,
            event_id=event_id,
            tickets=payload.tickets,
            total_price=total_price,
        )
    )
    db.commit()
    return {"event_id": event_id, "tickets": payload.tickets}
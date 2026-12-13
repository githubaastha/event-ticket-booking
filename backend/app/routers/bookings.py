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

    # The price is read now, so later price changes never alter this booking.
    total_price = event.ticket_price * payload.tickets

    db.execute(
        update(Event)
        .where(Event.id == event_id, Event.seats_available >= payload.tickets)
        .values(seats_available=Event.seats_available - payload.tickets)
    )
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
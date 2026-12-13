from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import update
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import Event
from app.schemas import BookingResponse, BookRequest

router = APIRouter(prefix="/api/events", tags=["bookings"])


@router.post(
    "/{event_id}/book",
    status_code=201,
    response_model=BookingResponse,
    dependencies=[Depends(get_current_user)],
)
def book_tickets(event_id: int, payload: BookRequest, db: Session = Depends(get_db)):
    """Reserve tickets by lowering the seats in one atomic UPDATE."""
    if db.get(Event, event_id) is None:
        raise HTTPException(status_code=404, detail="Event not found")

    db.execute(
        update(Event)
        .where(Event.id == event_id, Event.seats_available >= payload.tickets)
        .values(seats_available=Event.seats_available - payload.tickets)
    )
    db.commit()
    return {"event_id": event_id, "tickets": payload.tickets}
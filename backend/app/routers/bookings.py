from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import update
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.dependencies import get_current_user
from app.models import Booking, BookingStatus, Event, User
from app.schemas import BookingResponse, BookRequest, CancelResponse, MyBookingResponse

router = APIRouter(prefix="/api/events", tags=["bookings"])
me_router = APIRouter(prefix="/api/bookings", tags=["bookings"])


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


@me_router.get("/me", response_model=list[MyBookingResponse])
def my_bookings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List the logged-in user's own bookings, newest first."""
    bookings = (
        db.query(Booking)
        .options(joinedload(Booking.event))
        .filter(Booking.user_id == current_user.id)
        .order_by(Booking.booked_at.desc(), Booking.id.desc())
        .all()
    )
    return [
        {
            "id": booking.id,
            "event_id": booking.event_id,
            "event_name": booking.event.name,
            "event_starts_at": booking.event.starts_at,
            "tickets": booking.tickets,
            "total_price": booking.total_price,
            "booked_at": booking.booked_at,
            "status": booking.status,
        }
        for booking in bookings
    ]


@me_router.post("/{booking_id}/cancel", response_model=CancelResponse)
def cancel_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Cancel a booking and give its tickets back to the event."""
    booking = db.get(Booking, booking_id)
    if booking is None:
        raise HTTPException(status_code=404, detail="Booking not found")

    # Only the user who made the booking may cancel it.
    if booking.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only cancel your own bookings")

    # Cancelling is only allowed before the event starts.
    event = db.get(Event, booking.event_id)
    if event.starts_at <= datetime.now(timezone.utc):
        raise HTTPException(status_code=409, detail="Event has already started")

    # Flip confirmed -> cancelled in one atomic UPDATE. If no row changes, it was
    # already cancelled, so the seats are not returned a second time.
    result = db.execute(
        update(Booking)
        .where(Booking.id == booking_id, Booking.status == BookingStatus.CONFIRMED)
        .values(status=BookingStatus.CANCELLED)
    )
    if result.rowcount == 0:
        db.rollback()
        raise HTTPException(status_code=409, detail="Booking is already cancelled")

    db.execute(
        update(Event)
        .where(Event.id == booking.event_id)
        .values(seats_available=Event.seats_available + booking.tickets)
    )
    db.commit()
    return {"id": booking_id, "status": BookingStatus.CANCELLED}
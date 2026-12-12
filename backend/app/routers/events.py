from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_admin  
from app.models import Event
from app.schemas import EventCreate, EventResponse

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
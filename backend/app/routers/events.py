from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_admin  # use the module where your require_admin lives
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
    db.commit()
    db.refresh(event)
    return event


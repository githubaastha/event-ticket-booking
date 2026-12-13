from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models import BookingStatus


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class EventCreate(BaseModel):
    code: str
    name: str
    venue: str
    category: str
    starts_at: datetime
    ticket_price: Decimal = Field(ge=0)
    seats_available: int = Field(ge=0)


class EventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    name: str
    venue: str
    category: str
    starts_at: datetime
    ticket_price: Decimal 
    seats_available: int


class AddSeatsRequest(BaseModel):
    seats: int = Field(gt=0)

class BookRequest(BaseModel):
    tickets: int = Field(ge=1)


class BookingResponse(BaseModel):
    event_id: int
    tickets: int

class MyBookingResponse(BaseModel):
    id: int
    event_id: int
    event_name: str
    event_starts_at: datetime
    tickets: int
    total_price: Decimal
    booked_at: datetime
    status: BookingStatus

class CancelResponse(BaseModel):
    id: int
    status: BookingStatus
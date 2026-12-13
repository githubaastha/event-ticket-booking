import re
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.models import BookingStatus

PASSWORD_MIN_LENGTH = 8
PASSWORD_MAX_BYTES = 72  # bcrypt cannot hash more than 72 bytes


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str

    @field_validator("password")
    @classmethod
    def password_is_strong(cls, value: str) -> str:
        """Require 8+ characters with a lowercase, a capital, a number and a symbol."""
        if len(value) < PASSWORD_MIN_LENGTH:
            raise ValueError("Password must be at least 8 characters long")
        if len(value.encode()) > PASSWORD_MAX_BYTES:
            raise ValueError("Password must be at most 72 bytes long")
        if not re.search(r"[a-z]", value):
            raise ValueError("Password must contain a lowercase letter")
        if not re.search(r"[A-Z]", value):
            raise ValueError("Password must contain a capital letter")
        if not re.search(r"\d", value):
            raise ValueError("Password must contain a number")
        if not re.search(r"[^A-Za-z0-9\s]", value):
            raise ValueError("Password must contain a symbol")
        return value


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
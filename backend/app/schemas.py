
from pydantic import BaseModel, EmailStr


class RegisterRequest(BaseModel):
    email: str
    password: str

from pydantic import BaseModel, EmailStr


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
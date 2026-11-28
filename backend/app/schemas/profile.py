import re
import uuid
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

ALLOWED_BLOOD_GROUPS = {"A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"}
PHONE_PATTERN = re.compile(r"^\+?[0-9\s\-()]{7,20}$")


def _clean_optional_text(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    cleaned = " ".join(value.split())
    return cleaned or None


def _validate_phone(value: Optional[str], label: str) -> Optional[str]:
    cleaned = _clean_optional_text(value)
    if cleaned is None:
        return None
    if not PHONE_PATTERN.match(cleaned):
        raise ValueError(f"{label} must be a valid phone number.")
    digit_count = sum(ch.isdigit() for ch in cleaned)
    if digit_count < 7 or digit_count > 15:
        raise ValueError(f"{label} must contain between 7 and 15 digits.")
    return cleaned


class PatientProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    full_name: str
    email: EmailStr
    date_of_birth: Optional[date] = None
    phone_number: Optional[str] = None
    blood_group: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class PatientProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    date_of_birth: Optional[date] = None
    phone_number: Optional[str] = Field(default=None, max_length=20)
    blood_group: Optional[str] = Field(default=None, max_length=10)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=120)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)

    @field_validator("full_name")
    @classmethod
    def validate_full_name(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = " ".join(value.split())
        if len(cleaned) < 2:
            raise ValueError("Full name must be at least 2 characters long.")
        return cleaned

    @field_validator("date_of_birth")
    @classmethod
    def validate_date_of_birth(cls, value: Optional[date]) -> Optional[date]:
        if value is None:
            return None
        today = date.today()
        if value > today:
            raise ValueError("Date of birth cannot be in the future.")
        if value < date(1900, 1, 1):
            raise ValueError("Date of birth must be on or after 1900-01-01.")
        return value

    @field_validator("phone_number")
    @classmethod
    def validate_phone_number(cls, value: Optional[str]) -> Optional[str]:
        return _validate_phone(value, "Phone number")

    @field_validator("emergency_contact_phone")
    @classmethod
    def validate_emergency_contact_phone(cls, value: Optional[str]) -> Optional[str]:
        return _validate_phone(value, "Emergency contact phone")

    @field_validator("blood_group")
    @classmethod
    def validate_blood_group(cls, value: Optional[str]) -> Optional[str]:
        cleaned = _clean_optional_text(value)
        if cleaned is None:
            return None
        normalized = cleaned.upper()
        if normalized not in ALLOWED_BLOOD_GROUPS:
            raise ValueError(
                "Blood group must be one of: A+, A-, B+, B-, AB+, AB-, O+, O-."
            )
        return normalized

    @field_validator("emergency_contact_name")
    @classmethod
    def validate_emergency_contact_name(cls, value: Optional[str]) -> Optional[str]:
        cleaned = _clean_optional_text(value)
        if cleaned is not None and len(cleaned) < 2:
            raise ValueError("Emergency contact name must be at least 2 characters.")
        return cleaned

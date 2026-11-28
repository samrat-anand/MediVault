import uuid
from datetime import date, datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.medical_document import DOCUMENT_CATEGORIES

ALLOWED_CATEGORIES_SET = frozenset(DOCUMENT_CATEGORIES)


def validate_document_category(value: str) -> str:
    cleaned = " ".join(value.split())
    if cleaned not in ALLOWED_CATEGORIES_SET:
        raise ValueError(
            "Invalid document category. Choose one of: "
            + ", ".join(DOCUMENT_CATEGORIES)
        )
    return cleaned


def validate_report_date_value(value: Optional[date]) -> Optional[date]:
    if value is None:
        return None
    if value > date.today():
        raise ValueError("Report date cannot be in the future.")
    if value < date(1900, 1, 1):
        raise ValueError("Report date must be on or after 1900-01-01.")
    return value


def clean_optional_description(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    cleaned = value.strip()
    if len(cleaned) > 2000:
        raise ValueError("Description must not exceed 2000 characters.")
    return cleaned or None


def clean_document_title(value: str) -> str:
    cleaned = " ".join(value.split())
    if len(cleaned) < 2:
        raise ValueError("Document title must be at least 2 characters long.")
    if len(cleaned) > 200:
        raise ValueError("Document title must not exceed 200 characters.")
    return cleaned


class MedicalDocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    title: str
    original_filename: str
    category: str
    mime_type: str
    file_size: int
    report_date: Optional[date] = None
    description: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DocumentSummary(BaseModel):
    total_documents: int
    categories_used: int
    recent_documents_count: int


class DocumentListResponse(BaseModel):
    items: list[MedicalDocumentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
    summary: DocumentSummary


class DocumentUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=200)
    category: Optional[str] = Field(default=None, max_length=80)
    report_date: Optional[date] = None
    description: Optional[str] = Field(default=None, max_length=2000)

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        return clean_document_title(value)

    @field_validator("category")
    @classmethod
    def validate_category(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        return validate_document_category(value)

    @field_validator("report_date")
    @classmethod
    def validate_report_date(cls, value: Optional[date]) -> Optional[date]:
        return validate_report_date_value(value)

    @field_validator("description")
    @classmethod
    def validate_description(cls, value: Optional[str]) -> Optional[str]:
        return clean_optional_description(value)


DocumentSortField = Literal["created_at", "report_date"]
DocumentSortOrder = Literal["desc", "asc"]

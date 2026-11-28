import uuid
from datetime import date, datetime
from typing import TYPE_CHECKING, Optional

from sqlalchemy import (
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    Uuid,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.user import User

DOCUMENT_CATEGORIES: tuple[str, ...] = (
    "Blood Test Reports",
    "Prescriptions",
    "X-Rays & Scans",
    "Discharge Summaries",
    "Consultation Reports",
    "Vaccination Records",
    "Other Medical Documents",
)


class MedicalDocument(Base):
    """Metadata for a patient's privately stored medical document."""

    __tablename__ = "medical_documents"
    __table_args__ = (
        CheckConstraint("file_size > 0", name="ck_medical_documents_file_size_positive"),
        Index("ix_medical_documents_user_created", "user_id", "created_at"),
        Index("ix_medical_documents_user_category", "user_id", "category"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    stored_filename: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        nullable=False,
    )
    category: Mapped[str] = mapped_column(String(80), index=True, nullable=False)
    mime_type: Mapped[str] = mapped_column(String(100), nullable=False)
    file_size: Mapped[int] = mapped_column(Integer, nullable=False)
    report_date: Mapped[Optional[date]] = mapped_column(
        Date,
        index=True,
        nullable=True,
    )
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        index=True,
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    user: Mapped["User"] = relationship(back_populates="documents")

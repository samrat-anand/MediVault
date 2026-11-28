import math
import uuid
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Optional

from fastapi import HTTPException, UploadFile, status
from sqlalchemy import asc, desc, func, or_, select
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.file_validation import (
    FileValidationError,
    derive_default_title,
    validate_file_metadata,
)
from app.core.logging import get_logger
from app.models.medical_document import MedicalDocument
from app.models.user import User
from app.schemas.document import (
    DocumentListResponse,
    DocumentSortField,
    DocumentSortOrder,
    DocumentSummary,
    DocumentUpdateRequest,
    MedicalDocumentResponse,
    clean_document_title,
    clean_optional_description,
    validate_document_category,
    validate_report_date_value,
)
from app.services.storage_service import DocumentStorageBackend

logger = get_logger("medivault.documents")


def _get_owned_document(
    db: Session,
    document_id: uuid.UUID,
    user_id: uuid.UUID,
) -> MedicalDocument:
    document = db.scalar(
        select(MedicalDocument).where(
            MedicalDocument.id == document_id,
            MedicalDocument.user_id == user_id,
        )
    )
    if document is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Medical document not found.",
        )
    return document


async def upload_medical_document(
    db: Session,
    user: User,
    upload_file: UploadFile,
    category: str,
    title: Optional[str],
    report_date: Optional[date],
    description: Optional[str],
    settings: Settings,
    storage: DocumentStorageBackend,
) -> MedicalDocumentResponse:
    """Validate, store privately, and persist metadata for an uploaded medical document."""
    try:
        validated_category = validate_document_category(category)
        validated_report_date = validate_report_date_value(report_date)
        validated_description = clean_optional_description(description)
        file_info = validate_file_metadata(
            upload_file.filename,
            upload_file.content_type,
        )
        if title is not None and title.strip():
            resolved_title = clean_document_title(title)
        else:
            resolved_title = derive_default_title(file_info.original_filename)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        ) from exc
    except FileValidationError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc

    try:
        stored_obj = await storage.save_upload(
            user_id=user.id,
            upload_file=upload_file,
            extension=file_info.extension,
            max_bytes=settings.MAX_DOCUMENT_UPLOAD_BYTES,
        )
    except FileValidationError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
    finally:
        await upload_file.close()

    document = MedicalDocument(
        user_id=user.id,
        title=resolved_title,
        original_filename=file_info.original_filename,
        stored_filename=stored_obj.stored_filename,
        category=validated_category,
        mime_type=file_info.canonical_mime_type,
        file_size=stored_obj.file_size,
        report_date=validated_report_date,
        description=validated_description,
    )

    try:
        db.add(document)
        db.commit()
        db.refresh(document)
    except Exception:
        db.rollback()
        try:
            storage.delete_file(user.id, stored_obj.stored_filename)
        except Exception:
            logger.exception(
                "Failed to clean up orphaned stored file after database error",
                extra={"extra_data": {"user_id": str(user.id)}},
            )
        raise

    logger.info(
        "Medical document uploaded",
        extra={
            "extra_data": {
                "user_id": str(user.id),
                "document_id": str(document.id),
                "category": document.category,
                "file_size": document.file_size,
            }
        },
    )
    return MedicalDocumentResponse.model_validate(document)


def list_user_documents(
    db: Session,
    user: User,
    page: int = 1,
    page_size: int = 12,
    category: Optional[str] = None,
    search: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    sort_by: DocumentSortField = "created_at",
    sort_order: DocumentSortOrder = "desc",
) -> DocumentListResponse:
    """List paginated medical documents and summary stats strictly for the authenticated user."""
    if category is not None and category.strip():
        try:
            category = validate_document_category(category)
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=str(exc),
            ) from exc
    else:
        category = None

    base_filter = [MedicalDocument.user_id == user.id]

    if category:
        base_filter.append(MedicalDocument.category == category)

    if search and search.strip():
        term = f"%{search.strip()}%"
        base_filter.append(
            or_(
                MedicalDocument.title.ilike(term),
                MedicalDocument.original_filename.ilike(term),
            )
        )

    if date_from is not None:
        base_filter.append(MedicalDocument.report_date >= date_from)

    if date_to is not None:
        base_filter.append(MedicalDocument.report_date <= date_to)

    total = db.scalar(select(func.count(MedicalDocument.id)).where(*base_filter)) or 0
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1

    sort_column = (
        MedicalDocument.report_date
        if sort_by == "report_date"
        else MedicalDocument.created_at
    )
    order_clause = (
        desc(sort_column) if sort_order == "desc" else asc(sort_column)
    )

    stmt = (
        select(MedicalDocument)
        .where(*base_filter)
        .order_by(order_clause, desc(MedicalDocument.created_at))
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    rows = db.scalars(stmt).all()

    # Summary reflects the user's actual vault across all categories
    recent_cutoff = datetime.now(timezone.utc) - timedelta(days=7)
    total_documents = (
        db.scalar(
            select(func.count(MedicalDocument.id)).where(
                MedicalDocument.user_id == user.id
            )
        )
        or 0
    )
    categories_used = (
        db.scalar(
            select(func.count(func.distinct(MedicalDocument.category))).where(
                MedicalDocument.user_id == user.id
            )
        )
        or 0
    )
    recent_documents_count = (
        db.scalar(
            select(func.count(MedicalDocument.id)).where(
                MedicalDocument.user_id == user.id,
                MedicalDocument.created_at >= recent_cutoff,
            )
        )
        or 0
    )

    return DocumentListResponse(
        items=[MedicalDocumentResponse.model_validate(item) for item in rows],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
        summary=DocumentSummary(
            total_documents=total_documents,
            categories_used=categories_used,
            recent_documents_count=recent_documents_count,
        ),
    )


def get_user_document(
    db: Session,
    user: User,
    document_id: uuid.UUID,
) -> MedicalDocumentResponse:
    """Return metadata for a single document owned by the authenticated user."""
    document = _get_owned_document(db, document_id, user.id)
    return MedicalDocumentResponse.model_validate(document)


def resolve_user_document_file(
    db: Session,
    user: User,
    document_id: uuid.UUID,
    storage: DocumentStorageBackend,
) -> tuple[MedicalDocument, Path]:
    """Verify ownership and resolve the stored file path for download or preview."""
    document = _get_owned_document(db, document_id, user.id)
    try:
        file_path = storage.resolve_existing_file(user.id, document.stored_filename)
    except (FileNotFoundError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Stored document file is unavailable.",
        ) from exc

    return document, file_path


def update_user_document(
    db: Session,
    user: User,
    document_id: uuid.UUID,
    payload: DocumentUpdateRequest,
) -> MedicalDocumentResponse:
    """Partially update editable metadata for an owned medical document."""
    document = _get_owned_document(db, document_id, user.id)
    updates = payload.model_dump(exclude_unset=True)

    if "title" in updates:
        if updates["title"] is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="Document title cannot be empty.",
            )
        document.title = updates["title"]

    if "category" in updates:
        if updates["category"] is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="Document category cannot be empty.",
            )
        document.category = updates["category"]

    if "report_date" in updates:
        document.report_date = updates["report_date"]

    if "description" in updates:
        document.description = updates["description"]

    db.commit()
    db.refresh(document)

    logger.info(
        "Medical document metadata updated",
        extra={
            "extra_data": {
                "user_id": str(user.id),
                "document_id": str(document.id),
            }
        },
    )
    return MedicalDocumentResponse.model_validate(document)


def delete_user_document(
    db: Session,
    user: User,
    document_id: uuid.UUID,
    storage: DocumentStorageBackend,
) -> None:
    """Delete document metadata and remove the underlying stored file safely."""
    document = _get_owned_document(db, document_id, user.id)
    stored_filename = document.stored_filename

    # Delete DB record inside transaction first; if storage removal fails unexpectedly,
    # rollback keeps metadata consistent. Missing files on disk are tolerated safely.
    db.delete(document)
    db.flush()

    try:
        removed_file = storage.delete_file(user.id, stored_filename)
        if not removed_file:
            logger.warning(
                "Stored file already missing during document deletion",
                extra={
                    "extra_data": {
                        "user_id": str(user.id),
                        "document_id": str(document_id),
                    }
                },
            )
    except Exception as exc:
        db.rollback()
        logger.exception(
            "Failed to delete stored document file",
            extra={
                "extra_data": {
                    "user_id": str(user.id),
                    "document_id": str(document_id),
                }
            },
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to delete stored document file.",
        ) from exc

    db.commit()
    logger.info(
        "Medical document deleted",
        extra={
            "extra_data": {
                "user_id": str(user.id),
                "document_id": str(document_id),
            }
        },
    )

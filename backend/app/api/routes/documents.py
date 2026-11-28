import re
import uuid
from datetime import date
from typing import Optional
from urllib.parse import quote

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, require_csrf
from app.core.config import Settings, get_settings
from app.core.file_validation import PREVIEWABLE_MIME_TYPES
from app.db.session import get_db
from app.models.user import User
from app.schemas.auth import MessageResponse
from app.schemas.document import (
    DocumentListResponse,
    DocumentSortField,
    DocumentSortOrder,
    DocumentUpdateRequest,
    MedicalDocumentResponse,
)
from app.services.document_service import (
    delete_user_document,
    get_user_document,
    list_user_documents,
    resolve_user_document_file,
    update_user_document,
    upload_medical_document,
)
from app.services.storage_service import get_document_storage

router = APIRouter(prefix="/documents", tags=["Medical Documents"])


def _safe_content_disposition(disposition: str, filename: str) -> str:
    ascii_fallback = re.sub(r'[^A-Za-z0-9._ -]', "_", filename).strip() or "document"
    encoded = quote(filename, safe="")
    return f"{disposition}; filename=\"{ascii_fallback}\"; filename*=UTF-8''{encoded}"


@router.post(
    "/upload",
    response_model=MedicalDocumentResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_csrf)],
)
async def upload_document(
    file: UploadFile = File(...),
    category: str = Form(...),
    title: Optional[str] = Form(default=None),
    report_date: Optional[date] = Form(default=None),
    description: Optional[str] = Form(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> MedicalDocumentResponse:
    """Upload a medical report (PDF, JPG, JPEG, PNG) to private user storage."""
    storage = get_document_storage(settings)
    return await upload_medical_document(
        db=db,
        user=current_user,
        upload_file=file,
        category=category,
        title=title,
        report_date=report_date,
        description=description,
        settings=settings,
        storage=storage,
    )


@router.get("", response_model=DocumentListResponse)
def list_documents(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    category: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=120),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: DocumentSortField = Query(default="created_at"),
    sort_order: DocumentSortOrder = Query(default="desc"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DocumentListResponse:
    """List the authenticated user's medical documents with filters and pagination."""
    return list_user_documents(
        db=db,
        user=current_user,
        page=page,
        page_size=page_size,
        category=category,
        search=search,
        date_from=date_from,
        date_to=date_to,
        sort_by=sort_by,
        sort_order=sort_order,
    )


@router.get("/{document_id}", response_model=MedicalDocumentResponse)
def read_document(
    document_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MedicalDocumentResponse:
    """Return metadata for a single owned medical document."""
    return get_user_document(db, current_user, document_id)


@router.get("/{document_id}/download")
def download_document(
    document_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> FileResponse:
    """Download the original medical document with safe attachment headers."""
    storage = get_document_storage(settings)
    document, file_path = resolve_user_document_file(
        db, current_user, document_id, storage
    )
    headers = {
        "Content-Disposition": _safe_content_disposition(
            "attachment", document.original_filename
        ),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
    }
    return FileResponse(
        path=file_path,
        media_type=document.mime_type,
        headers=headers,
    )


@router.get("/{document_id}/preview")
def preview_document(
    document_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> FileResponse:
    """Safely serve supported PDF and image documents for inline viewing."""
    storage = get_document_storage(settings)
    document, file_path = resolve_user_document_file(
        db, current_user, document_id, storage
    )
    if document.mime_type not in PREVIEWABLE_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Inline preview is not supported for this document type.",
        )

    headers = {
        "Content-Disposition": _safe_content_disposition(
            "inline", document.original_filename
        ),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
    }
    return FileResponse(
        path=file_path,
        media_type=document.mime_type,
        headers=headers,
    )


@router.patch(
    "/{document_id}",
    response_model=MedicalDocumentResponse,
    dependencies=[Depends(require_csrf)],
)
def patch_document(
    document_id: uuid.UUID,
    payload: DocumentUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MedicalDocumentResponse:
    """Update editable metadata for an owned medical document."""
    return update_user_document(db, current_user, document_id, payload)


@router.delete(
    "/{document_id}",
    response_model=MessageResponse,
    dependencies=[Depends(require_csrf)],
)
def delete_document(
    document_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> MessageResponse:
    """Delete an owned medical document and its stored file."""
    storage = get_document_storage(settings)
    delete_user_document(db, current_user, document_id, storage)
    return MessageResponse(message="Medical document deleted successfully.")

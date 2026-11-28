import re
import uuid
from dataclasses import dataclass
from pathlib import Path
from typing import Protocol

from fastapi import UploadFile

from app.core.config import Settings
from app.core.file_validation import FileValidationError, validate_magic_signature

UPLOAD_CHUNK_SIZE = 64 * 1024  # 64 KB
STORED_FILENAME_PATTERN = re.compile(r"^[a-f0-9]{32}\.(pdf|jpg|jpeg|png)$")


@dataclass(frozen=True)
class StoredObjectInfo:
    stored_filename: str
    file_size: int


class DocumentStorageBackend(Protocol):
    """Storage abstraction enabling future migration to private object storage."""

    async def save_upload(
        self,
        user_id: uuid.UUID,
        upload_file: UploadFile,
        extension: str,
        max_bytes: int,
    ) -> StoredObjectInfo: ...

    def resolve_existing_file(
        self,
        user_id: uuid.UUID,
        stored_filename: str,
    ) -> Path: ...

    def delete_file(
        self,
        user_id: uuid.UUID,
        stored_filename: str,
    ) -> bool: ...


class LocalPrivateStorageService:
    """Private local filesystem storage scoped per user directory."""

    def __init__(self, base_dir: Path) -> None:
        self.base_dir = base_dir.resolve()

    def _user_directory(self, user_id: uuid.UUID) -> Path:
        user_dir = (self.base_dir / str(user_id)).resolve()
        if not user_dir.is_relative_to(self.base_dir):
            raise ValueError("Invalid storage user directory.")
        return user_dir

    def _safe_target_path(self, user_id: uuid.UUID, stored_filename: str) -> Path:
        if not STORED_FILENAME_PATTERN.match(stored_filename):
            raise ValueError("Invalid stored document identifier.")
        user_dir = self._user_directory(user_id)
        target = (user_dir / stored_filename).resolve()
        if not target.is_relative_to(user_dir):
            raise ValueError("Resolved path escapes user storage directory.")
        return target

    async def save_upload(
        self,
        user_id: uuid.UUID,
        upload_file: UploadFile,
        extension: str,
        max_bytes: int,
    ) -> StoredObjectInfo:
        first_chunk = await upload_file.read(UPLOAD_CHUNK_SIZE)
        if not first_chunk:
            raise FileValidationError("Uploaded file is empty.", status_code=400)

        validate_magic_signature(first_chunk[:16], extension)

        total_bytes = len(first_chunk)
        if total_bytes > max_bytes:
            raise FileValidationError(
                f"File exceeds maximum allowed size of {max_bytes // (1024 * 1024)} MB.",
                status_code=413,
            )

        user_dir = self._user_directory(user_id)
        user_dir.mkdir(parents=True, exist_ok=True)

        stored_filename = f"{uuid.uuid4().hex}{extension.lower()}"
        final_path = self._safe_target_path(user_id, stored_filename)
        temp_path = (user_dir / f".tmp_{uuid.uuid4().hex}").resolve()

        try:
            with temp_path.open("wb") as out_file:
                out_file.write(first_chunk)
                while True:
                    chunk = await upload_file.read(UPLOAD_CHUNK_SIZE)
                    if not chunk:
                        break
                    total_bytes += len(chunk)
                    if total_bytes > max_bytes:
                        raise FileValidationError(
                            f"File exceeds maximum allowed size of {max_bytes // (1024 * 1024)} MB.",
                            status_code=413,
                        )
                    out_file.write(chunk)

            temp_path.replace(final_path)
        except Exception:
            temp_path.unlink(missing_ok=True)
            final_path.unlink(missing_ok=True)
            raise

        return StoredObjectInfo(
            stored_filename=stored_filename,
            file_size=total_bytes,
        )

    def resolve_existing_file(
        self,
        user_id: uuid.UUID,
        stored_filename: str,
    ) -> Path:
        target = self._safe_target_path(user_id, stored_filename)
        if not target.is_file():
            raise FileNotFoundError("Stored medical document file could not be found.")
        return target

    def delete_file(
        self,
        user_id: uuid.UUID,
        stored_filename: str,
    ) -> bool:
        target = self._safe_target_path(user_id, stored_filename)
        if not target.exists():
            return False
        target.unlink()
        return True


def get_document_storage(settings: Settings) -> DocumentStorageBackend:
    """Construct the configured document storage backend."""
    return LocalPrivateStorageService(settings.document_storage_path)

import re
from dataclasses import dataclass
from pathlib import Path
from typing import Optional

ALLOWED_EXTENSION_TO_MIME: dict[str, str] = {
    ".pdf": "application/pdf",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
}

ALLOWED_DECLARED_MIMES: dict[str, set[str]] = {
    ".pdf": {"application/pdf"},
    ".jpg": {"image/jpeg", "image/jpg"},
    ".jpeg": {"image/jpeg", "image/jpg"},
    ".png": {"image/png"},
}

PREVIEWABLE_MIME_TYPES = frozenset({"application/pdf", "image/jpeg", "image/png"})


class FileValidationError(Exception):
    """Base error for rejected uploaded medical files."""

    def __init__(self, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.status_code = status_code


@dataclass(frozen=True)
class ValidatedFileInfo:
    original_filename: str
    extension: str
    canonical_mime_type: str


def sanitize_filename(raw_filename: Optional[str]) -> str:
    """Extract a safe single-segment filename without path components or control chars."""
    if not raw_filename:
        raise FileValidationError("A filename is required.", status_code=400)

    # Handle both POSIX and Windows separators regardless of host OS
    normalized = raw_filename.replace("\\", "/")
    base_name = Path(normalized).name
    cleaned = re.sub(r"[\x00-\x1f\x7f]", "", base_name).strip()
    cleaned = re.sub(r"\s+", " ", cleaned)

    if not cleaned or cleaned in {".", ".."}:
        raise FileValidationError("Invalid filename.", status_code=400)

    if len(cleaned) > 255:
        stem = Path(cleaned).stem[:240]
        suffix = Path(cleaned).suffix[:15]
        cleaned = f"{stem}{suffix}"

    return cleaned


def derive_default_title(sanitized_filename: str) -> str:
    """Derive a clean human-readable document title from a sanitized filename."""
    stem = Path(sanitized_filename).stem
    readable = re.sub(r"[_]+", " ", stem)
    readable = re.sub(r"\s+", " ", readable).strip(" -.")
    if len(readable) < 2:
        return "Medical Document"
    return readable[:200]


def validate_file_metadata(
    raw_filename: Optional[str],
    declared_content_type: Optional[str],
) -> ValidatedFileInfo:
    """Validate file extension and declared MIME type before reading file body."""
    safe_name = sanitize_filename(raw_filename)
    ext = Path(safe_name).suffix.lower()

    if ext not in ALLOWED_EXTENSION_TO_MIME:
        raise FileValidationError(
            "Unsupported file type. Allowed formats: PDF, JPG, JPEG, PNG.",
            status_code=415,
        )

    if declared_content_type:
        normalized_mime = declared_content_type.split(";")[0].strip().lower()
        # Reject generic octet-stream/HTML/script declarations when client declares a wrong type
        if (
            normalized_mime
            and normalized_mime != "application/octet-stream"
            and normalized_mime not in ALLOWED_DECLARED_MIMES[ext]
        ):
            raise FileValidationError(
                "Uploaded file MIME type does not match its file extension.",
                status_code=415,
            )

    return ValidatedFileInfo(
        original_filename=safe_name,
        extension=ext,
        canonical_mime_type=ALLOWED_EXTENSION_TO_MIME[ext],
    )


def validate_magic_signature(header: bytes, extension: str) -> None:
    """Verify actual file signature magic bytes match the expected document format."""
    if not header:
        raise FileValidationError("Uploaded file is empty.", status_code=400)

    ext = extension.lower()
    if ext == ".pdf":
        if not header.startswith(b"%PDF-"):
            raise FileValidationError(
                "File content does not match a valid PDF signature.",
                status_code=400,
            )
        return

    if ext in {".jpg", ".jpeg"}:
        if not header.startswith(b"\xff\xd8\xff"):
            raise FileValidationError(
                "File content does not match a valid JPEG signature.",
                status_code=400,
            )
        return

    if ext == ".png":
        if not header.startswith(b"\x89PNG\r\n\x1a\n"):
            raise FileValidationError(
                "File content does not match a valid PNG signature.",
                status_code=400,
            )
        return

    raise FileValidationError("Unsupported file format.", status_code=415)

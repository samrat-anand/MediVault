from functools import lru_cache
from pathlib import Path
from typing import Literal, Optional

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# Resolve project root .env so backend works whether launched from root or backend/
PROJECT_ROOT_ENV = Path(__file__).resolve().parents[3] / ".env"


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    APP_NAME: str = "MediVault AI"
    APP_ENV: str = "development"
    APP_VERSION: str = "0.1.0"
    API_V1_PREFIX: str = "/api/v1"
    LOG_LEVEL: str = "INFO"

    SECRET_KEY: Optional[str] = None
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    AUTH_COOKIE_NAME: str = "medivault_access_token"
    CSRF_COOKIE_NAME: str = "medivault_csrf_token"
    COOKIE_SECURE: Optional[bool] = None
    COOKIE_SAMESITE: Literal["lax", "strict", "none"] = "lax"

    DATABASE_URL: Optional[str] = None
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    DOCUMENT_STORAGE_DIR: str = "storage/medical_documents"
    MAX_DOCUMENT_UPLOAD_BYTES: int = 10 * 1024 * 1024

    model_config = SettingsConfigDict(
        env_file=str(PROJECT_ROOT_ENV) if PROJECT_ROOT_ENV.exists() else ".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    @field_validator("LOG_LEVEL")
    @classmethod
    def normalize_log_level(cls, value: str) -> str:
        return value.upper().strip()

    @field_validator("API_V1_PREFIX")
    @classmethod
    def normalize_api_prefix(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned.startswith("/"):
            cleaned = f"/{cleaned}"
        return cleaned.rstrip("/") or "/api/v1"

    @field_validator("ACCESS_TOKEN_EXPIRE_MINUTES")
    @classmethod
    def validate_token_expiry(cls, value: int) -> int:
        if value < 1 or value > 1440:
            raise ValueError("ACCESS_TOKEN_EXPIRE_MINUTES must be between 1 and 1440.")
        return value

    @field_validator("MAX_DOCUMENT_UPLOAD_BYTES")
    @classmethod
    def validate_max_upload_bytes(cls, value: int) -> int:
        if value < 1024 or value > 100 * 1024 * 1024:
            raise ValueError(
                "MAX_DOCUMENT_UPLOAD_BYTES must be between 1 KB and 100 MB."
            )
        return value

    @property
    def document_storage_path(self) -> Path:
        raw_path = Path(self.DOCUMENT_STORAGE_DIR)
        if raw_path.is_absolute():
            return raw_path.resolve()
        backend_root = Path(__file__).resolve().parents[2]
        return (backend_root / raw_path).resolve()

    @property
    def cors_origins_list(self) -> list[str]:
        origins = [
            origin.strip()
            for origin in self.CORS_ORIGINS.split(",")
            if origin.strip()
        ]
        # Never allow wildcard origins when credentialed cookies are enabled
        return [origin for origin in origins if origin != "*"]

    @property
    def is_production(self) -> bool:
        return self.APP_ENV.lower().strip() == "production"

    @property
    def cookie_secure(self) -> bool:
        if self.COOKIE_SECURE is not None:
            return self.COOKIE_SECURE
        return self.is_production


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()

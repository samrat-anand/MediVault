from fastapi import FastAPI
from fastapi.testclient import TestClient
import pytest

from app.core.config import Settings, get_settings
from app.core.exceptions import register_exception_handlers
from app.db.base import Base
from app.db.session import get_db, get_engine


def test_settings_parsing_and_defaults(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("CORS_ORIGINS", "http://localhost:5173, https://app.example.com")
    monkeypatch.setenv("API_V1_PREFIX", "api/v1/")
    monkeypatch.setenv("LOG_LEVEL", "debug")

    settings = Settings(_env_file=None)

    assert settings.cors_origins_list == [
        "http://localhost:5173",
        "https://app.example.com",
    ]
    assert settings.API_V1_PREFIX == "/api/v1"
    assert settings.LOG_LEVEL == "DEBUG"


def test_database_not_configured_without_url() -> None:
    get_settings.cache_clear()
    assert get_engine() is None

    db_gen = get_db()
    with pytest.raises(RuntimeError, match="Database is not configured"):
        next(db_gen)


def test_sqlalchemy_base_metadata_initialized() -> None:
    assert hasattr(Base, "metadata")
    assert {
        "users",
        "patient_profiles",
        "revoked_tokens",
        "medical_documents",
    }.issubset(Base.metadata.tables.keys())


def test_unhandled_exception_returns_safe_json() -> None:
    app = FastAPI()
    register_exception_handlers(app)

    @app.get("/boom")
    def boom() -> None:
        raise ValueError("Simulated unexpected error")

    with TestClient(app, raise_server_exceptions=False) as client:
        response = client.get("/boom")

    assert response.status_code == 500
    assert response.json() == {
        "error": "internal_server_error",
        "message": "An unexpected internal error occurred.",
    }

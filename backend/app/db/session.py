from collections.abc import Generator
from typing import Optional

from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings

_engine: Optional[Engine] = None
_session_factory: Optional[sessionmaker[Session]] = None


def get_engine() -> Optional[Engine]:
    """Create or return the cached SQLAlchemy engine when DATABASE_URL is configured."""
    global _engine
    if _engine is not None:
        return _engine

    settings = get_settings()
    if not settings.DATABASE_URL:
        return None

    _engine = create_engine(
        settings.DATABASE_URL,
        pool_pre_ping=True,
        future=True,
    )
    return _engine


def get_session_factory() -> Optional[sessionmaker[Session]]:
    """Return the configured sessionmaker if a database engine is available."""
    global _session_factory
    if _session_factory is not None:
        return _session_factory

    engine = get_engine()
    if engine is None:
        return None

    _session_factory = sessionmaker(
        bind=engine,
        autocommit=False,
        autoflush=False,
        expire_on_commit=False,
    )
    return _session_factory


def reset_db_state() -> None:
    """Dispose cached engine/sessionmaker (primarily useful for testing)."""
    global _engine, _session_factory
    if _engine is not None:
        _engine.dispose()
    _engine = None
    _session_factory = None


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency providing a scoped SQLAlchemy database session."""
    session_factory = get_session_factory()
    if session_factory is None:
        raise RuntimeError(
            "Database is not configured. Set DATABASE_URL in your environment."
        )

    db = session_factory()
    try:
        yield db
    finally:
        db.close()

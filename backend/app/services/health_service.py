from app.core.config import Settings
from app.schemas.health import (
    ApiHealthResponse,
    DatabaseStatus,
    HealthResponse,
    RootResponse,
)
from app.utils.time import utc_now_iso


def get_root_info(settings: Settings) -> RootResponse:
    """Build application identification payload for the root endpoint."""
    return RootResponse(
        name=settings.APP_NAME,
        version=settings.APP_VERSION,
        environment=settings.APP_ENV,
        status="running",
        docs_url="/docs",
    )


def get_app_health(settings: Settings) -> HealthResponse:
    """Build top-level application health payload."""
    return HealthResponse(
        status="ok",
        service=settings.APP_NAME,
        environment=settings.APP_ENV,
        timestamp=utc_now_iso(),
    )


def get_api_v1_health(settings: Settings) -> ApiHealthResponse:
    """Build versioned /api/v1 health payload."""
    return ApiHealthResponse(
        status="ok",
        service=settings.APP_NAME,
        api_version="v1",
        environment=settings.APP_ENV,
        timestamp=utc_now_iso(),
        database=DatabaseStatus(configured=bool(settings.DATABASE_URL)),
    )

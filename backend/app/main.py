from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.router import api_v1_router
from app.core.config import Settings, get_settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import configure_logging, get_logger
from app.db.session import reset_db_state
from app.schemas.health import HealthResponse, RootResponse
from app.services.health_service import get_app_health, get_root_info


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Initialize structured logging on startup and clean up resources on shutdown."""
    settings = get_settings()
    configure_logging(settings.LOG_LEVEL)
    logger = get_logger("medivault.app")
    logger.info(
        "Starting MediVault AI backend",
        extra={
            "extra_data": {
                "environment": settings.APP_ENV,
                "version": settings.APP_VERSION,
                "database_configured": bool(settings.DATABASE_URL),
            }
        },
    )
    yield
    reset_db_state()
    logger.info("Shutting down MediVault AI backend")


def create_app() -> FastAPI:
    """Create and configure the FastAPI application instance."""
    settings = get_settings()
    configure_logging(settings.LOG_LEVEL)

    application = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        description="MediVault AI — Digital Patient Medical Report Organizer & Reminder System API",
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["X-CSRF-Token"],
    )

    register_exception_handlers(application)

    @application.get("/", response_model=RootResponse, tags=["Root"])
    def read_root(
        current_settings: Settings = Depends(get_settings),
    ) -> RootResponse:
        """Application identification endpoint."""
        return get_root_info(current_settings)

    @application.get("/health", response_model=HealthResponse, tags=["Health"])
    def read_health(
        current_settings: Settings = Depends(get_settings),
    ) -> HealthResponse:
        """Top-level application health-check endpoint."""
        return get_app_health(current_settings)

    application.include_router(api_v1_router, prefix=settings.API_V1_PREFIX)

    return application


app = create_app()

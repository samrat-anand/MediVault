from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.schemas.health import ApiHealthResponse
from app.services.health_service import get_api_v1_health

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=ApiHealthResponse)
def read_api_health(
    settings: Settings = Depends(get_settings),
) -> ApiHealthResponse:
    """Versioned API health-check endpoint."""
    return get_api_v1_health(settings)

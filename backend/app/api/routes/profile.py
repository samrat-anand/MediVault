from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, require_csrf
from app.db.session import get_db
from app.models.user import User
from app.schemas.profile import PatientProfileResponse, PatientProfileUpdateRequest
from app.services.profile_service import get_or_create_profile, update_profile

router = APIRouter(prefix="/profile", tags=["Patient Profile"])


@router.get("", response_model=PatientProfileResponse)
def read_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PatientProfileResponse:
    """Return the authenticated user's patient profile."""
    return get_or_create_profile(db, current_user)


@router.patch(
    "",
    response_model=PatientProfileResponse,
    dependencies=[Depends(require_csrf)],
)
def patch_profile(
    payload: PatientProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PatientProfileResponse:
    """Update the authenticated user's patient profile partially."""
    return update_profile(db, current_user, payload)

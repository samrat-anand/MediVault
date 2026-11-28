from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.patient_profile import PatientProfile
from app.models.user import User
from app.schemas.profile import PatientProfileResponse, PatientProfileUpdateRequest


def _to_profile_response(user: User, profile: PatientProfile) -> PatientProfileResponse:
    return PatientProfileResponse(
        id=profile.id,
        user_id=user.id,
        full_name=user.full_name,
        email=user.email,
        date_of_birth=profile.date_of_birth,
        phone_number=profile.phone_number,
        blood_group=profile.blood_group,
        emergency_contact_name=profile.emergency_contact_name,
        emergency_contact_phone=profile.emergency_contact_phone,
        created_at=profile.created_at,
        updated_at=profile.updated_at,
    )


def get_or_create_profile(db: Session, user: User) -> PatientProfileResponse:
    """Fetch the authenticated user's patient profile."""
    profile = db.scalar(
        select(PatientProfile).where(PatientProfile.user_id == user.id)
    )
    if profile is None:
        profile = PatientProfile(user_id=user.id)
        db.add(profile)
        db.commit()
        db.refresh(profile)

    return _to_profile_response(user, profile)


def update_profile(
    db: Session,
    user: User,
    payload: PatientProfileUpdateRequest,
) -> PatientProfileResponse:
    """Apply partial profile updates strictly for the authenticated user."""
    profile = db.scalar(
        select(PatientProfile).where(PatientProfile.user_id == user.id)
    )
    if profile is None:
        profile = PatientProfile(user_id=user.id)
        db.add(profile)
        db.flush()

    updates = payload.model_dump(exclude_unset=True)

    if "full_name" in updates:
        if updates["full_name"] is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="Full name cannot be empty.",
            )
        user.full_name = updates["full_name"]

    profile_fields = (
        "date_of_birth",
        "phone_number",
        "blood_group",
        "emergency_contact_name",
        "emergency_contact_phone",
    )
    for field_name in profile_fields:
        if field_name in updates:
            setattr(profile, field_name, updates[field_name])

    db.commit()
    db.refresh(user)
    db.refresh(profile)

    return _to_profile_response(user, profile)

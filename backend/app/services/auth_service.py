from datetime import datetime, timezone

from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import (
    hash_password,
    verify_dummy_password,
    verify_password,
)
from app.models.patient_profile import PatientProfile
from app.models.revoked_token import RevokedToken
from app.models.user import User
from app.schemas.auth import LoginRequest, RegisterRequest


class EmailAlreadyRegisteredError(Exception):
    """Raised when attempting to register with an already registered email."""


class InvalidCredentialsError(Exception):
    """Raised when login credentials are invalid or the account is inactive."""


def register_user(db: Session, payload: RegisterRequest) -> User:
    """Create a new user and an associated empty patient profile."""
    existing = db.scalar(select(User).where(User.email == payload.email))
    if existing is not None:
        raise EmailAlreadyRegisteredError("An account with this email already exists.")

    user = User(
        full_name=payload.full_name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        is_active=True,
    )

    try:
        db.add(user)
        db.flush()

        profile = PatientProfile(user_id=user.id)
        db.add(profile)
        db.commit()
        db.refresh(user)
    except IntegrityError as exc:
        db.rollback()
        raise EmailAlreadyRegisteredError(
            "An account with this email already exists."
        ) from exc

    return user


def authenticate_user(db: Session, payload: LoginRequest) -> User:
    """Validate user credentials and return the authenticated active user."""
    user = db.scalar(select(User).where(User.email == payload.email))
    if user is None:
        verify_dummy_password(payload.password)
        raise InvalidCredentialsError("Invalid email or password.")

    if not verify_password(payload.password, user.password_hash) or not user.is_active:
        raise InvalidCredentialsError("Invalid email or password.")

    return user


def revoke_token(db: Session, jti: str, expires_at: datetime) -> None:
    """Persist a revoked token identifier until its natural expiration."""
    now = datetime.now(timezone.utc)
    # Prune expired revocations opportunistically to keep the table compact
    db.execute(delete(RevokedToken).where(RevokedToken.expires_at < now))

    existing = db.get(RevokedToken, jti)
    if existing is None:
        db.add(RevokedToken(jti=jti, expires_at=expires_at))
    db.commit()


def is_token_revoked(db: Session, jti: str) -> bool:
    """Check whether a JWT ID has been explicitly revoked."""
    revoked_jti = db.scalar(
        select(RevokedToken.jti).where(RevokedToken.jti == jti)
    )
    return revoked_jti is not None

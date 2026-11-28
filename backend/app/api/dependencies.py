import uuid
from dataclasses import dataclass
from datetime import datetime, timezone

from fastapi import Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.security import (
    TokenValidationError,
    decode_access_token,
    verify_csrf_tokens,
)
from app.db.session import get_db
from app.models.user import User
from app.services.auth_service import is_token_revoked


@dataclass(frozen=True)
class AuthenticatedSession:
    user: User
    jti: str
    expires_at: datetime


def get_authenticated_session(
    request: Request,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AuthenticatedSession:
    """Validate the HttpOnly JWT cookie and return the active authenticated session."""
    token = request.cookies.get(settings.AUTH_COOKIE_NAME)
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )

    try:
        payload = decode_access_token(token, settings)
        user_id = uuid.UUID(str(payload["sub"]))
        jti = str(payload["jti"])
        exp_ts = int(payload["exp"])
    except (TokenValidationError, ValueError, KeyError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication session.",
        )

    if is_token_revoked(db, jti):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session has been invalidated. Please log in again.",
        )

    user = db.get(User, user_id)
    if user is None or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication session is no longer valid.",
        )

    expires_at = datetime.fromtimestamp(exp_ts, tz=timezone.utc)
    return AuthenticatedSession(user=user, jti=jti, expires_at=expires_at)


def get_current_user(
    session: AuthenticatedSession = Depends(get_authenticated_session),
) -> User:
    """Reusable dependency returning the currently authenticated User."""
    return session.user


def require_csrf(
    request: Request,
    settings: Settings = Depends(get_settings),
) -> None:
    """Enforce double-submit CSRF verification on state-changing cookie requests."""
    cookie_token = request.cookies.get(settings.CSRF_COOKIE_NAME)
    header_token = request.headers.get("X-CSRF-Token")
    if not verify_csrf_tokens(cookie_token, header_token):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="CSRF verification failed.",
        )

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session

from app.api.dependencies import (
    AuthenticatedSession,
    get_authenticated_session,
    get_current_user,
    require_csrf,
)
from app.core.config import Settings, get_settings
from app.core.logging import get_logger
from app.core.security import create_access_token, generate_csrf_token
from app.db.session import get_db
from app.models.user import User
from app.schemas.auth import (
    AuthSessionResponse,
    LoginRequest,
    MessageResponse,
    RegisterRequest,
    UserResponse,
)
from app.services.auth_service import (
    EmailAlreadyRegisteredError,
    InvalidCredentialsError,
    authenticate_user,
    register_user,
    revoke_token,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])
logger = get_logger("medivault.auth")


def _set_auth_cookies(
    response: Response,
    access_token: str,
    csrf_token: str,
    settings: Settings,
    remember_me: bool,
) -> None:
    max_age = settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60 if remember_me else None

    response.set_cookie(
        key=settings.AUTH_COOKIE_NAME,
        value=access_token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.COOKIE_SAMESITE,
        path="/",
        max_age=max_age,
    )
    response.set_cookie(
        key=settings.CSRF_COOKIE_NAME,
        value=csrf_token,
        httponly=False,
        secure=settings.cookie_secure,
        samesite=settings.COOKIE_SAMESITE,
        path="/",
        max_age=max_age,
    )
    response.headers["X-CSRF-Token"] = csrf_token


def _clear_auth_cookies(response: Response, settings: Settings) -> None:
    response.delete_cookie(
        key=settings.AUTH_COOKIE_NAME,
        path="/",
        secure=settings.cookie_secure,
        samesite=settings.COOKIE_SAMESITE,
    )
    response.delete_cookie(
        key=settings.CSRF_COOKIE_NAME,
        path="/",
        secure=settings.cookie_secure,
        samesite=settings.COOKIE_SAMESITE,
    )


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(
    payload: RegisterRequest,
    db: Session = Depends(get_db),
) -> UserResponse:
    """Register a new patient account and initialize its patient profile."""
    try:
        user = register_user(db, payload)
    except EmailAlreadyRegisteredError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc

    logger.info(
        "New patient account registered",
        extra={"extra_data": {"user_id": str(user.id)}},
    )
    return UserResponse.model_validate(user)


@router.post("/login", response_model=AuthSessionResponse)
def login(
    payload: LoginRequest,
    response: Response,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AuthSessionResponse:
    """Authenticate a user and establish an HttpOnly JWT cookie session."""
    try:
        user = authenticate_user(db, payload)
    except InvalidCredentialsError as exc:
        logger.warning("Failed login attempt")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(exc),
        ) from exc

    access_token, _, _ = create_access_token(user.id, settings)
    csrf_token = generate_csrf_token()
    _set_auth_cookies(
        response=response,
        access_token=access_token,
        csrf_token=csrf_token,
        settings=settings,
        remember_me=payload.remember_me,
    )

    logger.info(
        "User authenticated successfully",
        extra={"extra_data": {"user_id": str(user.id)}},
    )
    return AuthSessionResponse(
        user=UserResponse.model_validate(user),
        csrf_token=csrf_token,
        message="Login successful.",
    )


@router.get("/me", response_model=UserResponse)
def read_current_user(
    request: Request,
    response: Response,
    current_user: User = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> UserResponse:
    """Return the currently authenticated user's safe account details."""
    csrf_token = request.cookies.get(settings.CSRF_COOKIE_NAME)
    if not csrf_token:
        csrf_token = generate_csrf_token()
        response.set_cookie(
            key=settings.CSRF_COOKIE_NAME,
            value=csrf_token,
            httponly=False,
            secure=settings.cookie_secure,
            samesite=settings.COOKIE_SAMESITE,
            path="/",
        )
    response.headers["X-CSRF-Token"] = csrf_token
    return UserResponse.model_validate(current_user)


@router.post(
    "/logout",
    response_model=MessageResponse,
    dependencies=[Depends(require_csrf)],
)
def logout(
    response: Response,
    session: AuthenticatedSession = Depends(get_authenticated_session),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> MessageResponse:
    """Invalidate the current session token and clear authentication cookies."""
    revoke_token(db, session.jti, session.expires_at)
    _clear_auth_cookies(response, settings)

    logger.info(
        "User logged out",
        extra={"extra_data": {"user_id": str(session.user.id)}},
    )
    return MessageResponse(message="Logged out successfully.")

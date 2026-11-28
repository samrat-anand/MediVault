import hmac
import re
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerifyMismatchError, VerificationError

from app.core.config import Settings

JWT_ALGORITHM = "HS256"

# Argon2id is the default algorithm in argon2-cffi
_password_hasher = PasswordHasher()
# Precomputed dummy hash to equalize verification timing when email is unknown
_DUMMY_PASSWORD_HASH = _password_hasher.hash("MediVault-Dummy-Password-99!")


class TokenValidationError(Exception):
    """Raised when an access token is missing, malformed, or expired."""


def normalize_email(email: str) -> str:
    """Normalize email addresses consistently before storage or lookup."""
    return email.strip().lower()


def validate_password_strength(password: str) -> str:
    """Validate password length and baseline complexity rules."""
    if len(password) < 8:
        raise ValueError("Password must be at least 8 characters long.")
    if len(password) > 128:
        raise ValueError("Password must not exceed 128 characters.")
    if not re.search(r"[A-Z]", password):
        raise ValueError("Password must contain at least one uppercase letter.")
    if not re.search(r"[a-z]", password):
        raise ValueError("Password must contain at least one lowercase letter.")
    if not re.search(r"\d", password):
        raise ValueError("Password must contain at least one digit.")
    return password


def hash_password(password: str) -> str:
    """Hash a plaintext password using Argon2id."""
    return _password_hasher.hash(password)


def verify_password(plain_password: str, password_hash: str) -> bool:
    """Verify a plaintext password against a stored Argon2id hash."""
    try:
        return _password_hasher.verify(password_hash, plain_password)
    except (VerifyMismatchError, VerificationError, InvalidHashError):
        return False


def verify_dummy_password(plain_password: str) -> None:
    """Perform dummy hash verification to avoid timing-based email enumeration."""
    verify_password(plain_password, _DUMMY_PASSWORD_HASH)


def _require_secret_key(settings: Settings) -> str:
    if not settings.SECRET_KEY or not settings.SECRET_KEY.strip():
        raise RuntimeError(
            "SECRET_KEY is not configured. Set SECRET_KEY in your environment."
        )
    return settings.SECRET_KEY


def create_access_token(
    user_id: uuid.UUID,
    settings: Settings,
) -> tuple[str, str, datetime]:
    """Create a short-lived signed JWT access token along with its jti and expiry."""
    secret_key = _require_secret_key(settings)
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    jti = uuid.uuid4().hex

    payload: dict[str, Any] = {
        "sub": str(user_id),
        "jti": jti,
        "type": "access",
        "iat": int(now.timestamp()),
        "exp": int(expires_at.timestamp()),
    }
    token = jwt.encode(payload, secret_key, algorithm=JWT_ALGORITHM)
    return token, jti, expires_at


def decode_access_token(token: str, settings: Settings) -> dict[str, Any]:
    """Decode and validate a JWT access token."""
    secret_key = _require_secret_key(settings)
    try:
        payload = jwt.decode(
            token,
            secret_key,
            algorithms=[JWT_ALGORITHM],
            options={"require": ["sub", "jti", "exp", "iat", "type"]},
        )
    except jwt.PyJWTError as exc:
        raise TokenValidationError("Invalid or expired authentication token.") from exc

    if payload.get("type") != "access":
        raise TokenValidationError("Unsupported token type.")

    return payload


def generate_csrf_token() -> str:
    """Generate a cryptographically random CSRF token."""
    return secrets.token_urlsafe(32)


def verify_csrf_tokens(cookie_token: str | None, header_token: str | None) -> bool:
    """Verify double-submit CSRF tokens in constant time."""
    if not cookie_token or not header_token:
        return False
    return hmac.compare_digest(cookie_token, header_token)

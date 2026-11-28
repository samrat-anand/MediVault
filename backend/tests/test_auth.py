from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import verify_password
from app.models.patient_profile import PatientProfile
from app.models.user import User


VALID_PASSWORD = "Password123"


def register_and_login(
    client: TestClient,
    full_name: str = "Alex Morgan",
    email: str = "alex@example.com",
    password: str = VALID_PASSWORD,
) -> tuple[dict, str]:
    reg_res = client.post(
        "/api/v1/auth/register",
        json={"full_name": full_name, "email": email, "password": password},
    )
    assert reg_res.status_code == 201

    login_res = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )
    assert login_res.status_code == 200
    csrf_token = login_res.json()["csrf_token"]
    return login_res.json()["user"], csrf_token


def test_register_success_creates_user_and_profile(
    client: TestClient,
    db_session: Session,
) -> None:
    response = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "  Alice   Smith ",
            "email": "  Alice.Smith@Example.COM ",
            "password": VALID_PASSWORD,
        },
    )

    assert response.status_code == 201
    data = response.json()
    assert data["full_name"] == "Alice Smith"
    assert data["email"] == "alice.smith@example.com"
    assert data["is_active"] is True
    assert "password_hash" not in data
    assert "password" not in data

    user = db_session.scalar(
        select(User).where(User.email == "alice.smith@example.com")
    )
    assert user is not None
    assert user.password_hash != VALID_PASSWORD
    assert user.password_hash.startswith("$argon2id$")
    assert verify_password(VALID_PASSWORD, user.password_hash)

    profile = db_session.scalar(
        select(PatientProfile).where(PatientProfile.user_id == user.id)
    )
    assert profile is not None


def test_register_duplicate_email_rejected(client: TestClient) -> None:
    first = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "User One",
            "email": "duplicate@example.com",
            "password": VALID_PASSWORD,
        },
    )
    assert first.status_code == 201

    second = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "User Two",
            "email": "DUPLICATE@example.com",
            "password": VALID_PASSWORD,
        },
    )
    assert second.status_code == 409


def test_register_invalid_email_and_weak_password_rejected(
    client: TestClient,
) -> None:
    bad_email = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Valid Name",
            "email": "not-an-email",
            "password": VALID_PASSWORD,
        },
    )
    assert bad_email.status_code == 422

    weak_pw = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Valid Name",
            "email": "valid@example.com",
            "password": "short",
        },
    )
    assert weak_pw.status_code == 422


def test_login_success_and_cookies(client: TestClient) -> None:
    client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Alex Morgan",
            "email": "alex@example.com",
            "password": VALID_PASSWORD,
        },
    )

    login_res = client.post(
        "/api/v1/auth/login",
        json={
            "email": "ALEX@example.com",
            "password": VALID_PASSWORD,
            "remember_me": True,
        },
    )

    assert login_res.status_code == 200
    body = login_res.json()
    assert body["user"]["email"] == "alex@example.com"
    assert "password_hash" not in body["user"]
    assert isinstance(body["csrf_token"], str) and len(body["csrf_token"]) > 10

    set_cookie_headers = login_res.headers.get_list("set-cookie")
    joined_cookies = "\n".join(set_cookie_headers).lower()
    assert "medivault_access_token=" in joined_cookies
    assert "httponly" in joined_cookies
    assert "medivault_csrf_token=" in joined_cookies


def test_login_rejects_wrong_password_and_unknown_email_identically(
    client: TestClient,
) -> None:
    client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Alex Morgan",
            "email": "alex@example.com",
            "password": VALID_PASSWORD,
        },
    )

    wrong_pw = client.post(
        "/api/v1/auth/login",
        json={"email": "alex@example.com", "password": "WrongPassword1"},
    )
    unknown_email = client.post(
        "/api/v1/auth/login",
        json={"email": "nobody@example.com", "password": VALID_PASSWORD},
    )

    assert wrong_pw.status_code == 401
    assert unknown_email.status_code == 401
    assert wrong_pw.json()["message"] == unknown_email.json()["message"]


def test_auth_me_requires_authentication(client: TestClient) -> None:
    unauthenticated = client.get("/api/v1/auth/me")
    assert unauthenticated.status_code == 401

    user, _ = register_and_login(client)
    authenticated = client.get("/api/v1/auth/me")
    assert authenticated.status_code == 200
    assert authenticated.json()["id"] == user["id"]
    assert authenticated.json()["email"] == user["email"]


def test_logout_invalidates_session_and_blocks_token_replay(
    client: TestClient,
) -> None:
    _, csrf_token = register_and_login(client)
    captured_access_cookie = client.cookies.get("medivault_access_token")
    assert captured_access_cookie is not None

    # Logout without CSRF should fail
    no_csrf = client.post("/api/v1/auth/logout")
    assert no_csrf.status_code == 403

    # Logout with valid CSRF succeeds
    logout_res = client.post(
        "/api/v1/auth/logout",
        headers={"X-CSRF-Token": csrf_token},
    )
    assert logout_res.status_code == 200

    # Session is rejected after logout
    after_logout = client.get("/api/v1/auth/me")
    assert after_logout.status_code == 401

    # Replaying the pre-logout JWT cookie is also rejected
    client.cookies.set("medivault_access_token", captured_access_cookie)
    replay_res = client.get("/api/v1/auth/me")
    assert replay_res.status_code == 401

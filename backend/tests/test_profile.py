from fastapi.testclient import TestClient

from tests.test_auth import register_and_login


def test_get_own_profile(client: TestClient) -> None:
    user, _ = register_and_login(
        client,
        full_name="Jordan Lee",
        email="jordan@example.com",
    )

    response = client.get("/api/v1/profile")
    assert response.status_code == 200
    data = response.json()
    assert data["user_id"] == user["id"]
    assert data["full_name"] == "Jordan Lee"
    assert data["email"] == "jordan@example.com"
    assert data["date_of_birth"] is None
    assert data["blood_group"] is None


def test_update_own_profile_partial_and_clear(client: TestClient) -> None:
    _, csrf_token = register_and_login(
        client,
        full_name="Jordan Lee",
        email="jordan@example.com",
    )

    patch_res = client.patch(
        "/api/v1/profile",
        headers={"X-CSRF-Token": csrf_token},
        json={
            "full_name": "Jordan M. Lee",
            "date_of_birth": "1994-05-14",
            "phone_number": "+1 555 234 5678",
            "blood_group": "o+",
            "emergency_contact_name": "Taylor Lee",
            "emergency_contact_phone": "+1 555 876 5432",
        },
    )
    assert patch_res.status_code == 200
    updated = patch_res.json()
    assert updated["full_name"] == "Jordan M. Lee"
    assert updated["date_of_birth"] == "1994-05-14"
    assert updated["phone_number"] == "+1 555 234 5678"
    assert updated["blood_group"] == "O+"
    assert updated["emergency_contact_name"] == "Taylor Lee"
    assert updated["emergency_contact_phone"] == "+1 555 876 5432"

    # Partial update clears only phone_number without modifying blood_group
    partial_res = client.patch(
        "/api/v1/profile",
        headers={"X-CSRF-Token": csrf_token},
        json={"phone_number": None},
    )
    assert partial_res.status_code == 200
    assert partial_res.json()["phone_number"] is None
    assert partial_res.json()["blood_group"] == "O+"

    fetched = client.get("/api/v1/profile")
    assert fetched.status_code == 200
    assert fetched.json()["full_name"] == "Jordan M. Lee"
    assert fetched.json()["phone_number"] is None


def test_profile_validation_rejects_invalid_values(client: TestClient) -> None:
    _, csrf_token = register_and_login(client)

    bad_dob = client.patch(
        "/api/v1/profile",
        headers={"X-CSRF-Token": csrf_token},
        json={"date_of_birth": "2999-01-01"},
    )
    assert bad_dob.status_code == 422

    bad_blood = client.patch(
        "/api/v1/profile",
        headers={"X-CSRF-Token": csrf_token},
        json={"blood_group": "Z+"},
    )
    assert bad_blood.status_code == 422

    bad_phone = client.patch(
        "/api/v1/profile",
        headers={"X-CSRF-Token": csrf_token},
        json={"phone_number": "12"},
    )
    assert bad_phone.status_code == 422


def test_profile_rejects_unauthenticated_and_missing_csrf(
    client: TestClient,
) -> None:
    assert client.get("/api/v1/profile").status_code == 401
    assert client.patch("/api/v1/profile", json={"blood_group": "A+"}).status_code == 403

    _, _ = register_and_login(client)
    missing_csrf = client.patch("/api/v1/profile", json={"blood_group": "A+"})
    assert missing_csrf.status_code == 403


def test_two_users_cannot_access_or_modify_each_others_profiles(
    client: TestClient,
) -> None:
    user_a, csrf_a = register_and_login(
        client,
        full_name="Patient Alpha",
        email="alpha@example.com",
    )
    client.patch(
        "/api/v1/profile",
        headers={"X-CSRF-Token": csrf_a},
        json={"blood_group": "A+", "emergency_contact_name": "Alpha Contact"},
    )
    client.post("/api/v1/auth/logout", headers={"X-CSRF-Token": csrf_a})

    user_b, csrf_b = register_and_login(
        client,
        full_name="Patient Beta",
        email="beta@example.com",
    )

    profile_b = client.get("/api/v1/profile")
    assert profile_b.status_code == 200
    assert profile_b.json()["user_id"] == user_b["id"]
    assert profile_b.json()["user_id"] != user_a["id"]
    assert profile_b.json()["blood_group"] is None
    assert profile_b.json()["emergency_contact_name"] is None

    # Even attempting to pass user_id in body only affects authenticated User B
    patch_b = client.patch(
        "/api/v1/profile",
        headers={"X-CSRF-Token": csrf_b},
        json={"user_id": user_a["id"], "blood_group": "B-"},
    )
    assert patch_b.status_code == 200
    assert patch_b.json()["user_id"] == user_b["id"]

    # Log back in as User A and confirm User A's profile was untouched
    client.post("/api/v1/auth/logout", headers={"X-CSRF-Token": csrf_b})
    login_a = client.post(
        "/api/v1/auth/login",
        json={"email": "alpha@example.com", "password": "Password123"},
    )
    assert login_a.status_code == 200
    profile_a = client.get("/api/v1/profile")
    assert profile_a.status_code == 200
    assert profile_a.json()["user_id"] == user_a["id"]
    assert profile_a.json()["blood_group"] == "A+"
    assert profile_a.json()["emergency_contact_name"] == "Alpha Contact"

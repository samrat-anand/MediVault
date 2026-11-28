from fastapi.testclient import TestClient


def test_root_endpoint(client: TestClient) -> None:
    response = client.get("/")

    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "MediVault AI"
    assert data["version"] == "0.1.0"
    assert data["environment"] == "test"
    assert data["status"] == "running"
    assert data["docs_url"] == "/docs"


def test_health_endpoint(client: TestClient) -> None:
    response = client.get("/health")

    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["service"] == "MediVault AI"
    assert data["environment"] == "test"
    assert isinstance(data["timestamp"], str) and len(data["timestamp"]) > 0


def test_api_v1_health_endpoint(client: TestClient) -> None:
    response = client.get("/api/v1/health")

    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["service"] == "MediVault AI"
    assert data["api_version"] == "v1"
    assert data["environment"] == "test"
    assert data["database"] == {"configured": False}
    assert isinstance(data["timestamp"], str) and len(data["timestamp"]) > 0


def test_cors_headers_for_configured_origin(client: TestClient) -> None:
    response = client.get(
        "/api/v1/health",
        headers={"Origin": "http://localhost:5173"},
    )

    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"

import uuid

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.medical_document import MedicalDocument
from tests.test_auth import register_and_login

PDF_BYTES = b"%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n"
JPEG_BYTES = b"\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x00\x00\x01\x00\x01\x00\x00\xff\xd9"
PNG_BYTES = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde\x00\x00\x00\x00IEND\xaeB`\x82"


def _upload_sample(
    client: TestClient,
    csrf_token: str,
    *,
    filename: str = "cbc_report.pdf",
    content: bytes = PDF_BYTES,
    mime_type: str = "application/pdf",
    category: str = "Blood Test Reports",
    title: str | None = "Complete Blood Count",
    report_date: str | None = "2026-10-15",
    description: str | None = "Annual fasting panel",
):
    data: dict[str, str] = {"category": category}
    if title is not None:
        data["title"] = title
    if report_date is not None:
        data["report_date"] = report_date
    if description is not None:
        data["description"] = description

    return client.post(
        "/api/v1/documents/upload",
        headers={"X-CSRF-Token": csrf_token},
        data=data,
        files={"file": (filename, content, mime_type)},
    )


def test_upload_pdf_and_images_success(
    client: TestClient,
    db_session: Session,
) -> None:
    user, csrf = register_and_login(client)

    pdf_res = _upload_sample(
        client,
        csrf,
        filename="../nested/blood_panel_2026.pdf",
        content=PDF_BYTES,
        mime_type="application/pdf",
        title=None,
    )
    assert pdf_res.status_code == 201
    pdf_doc = pdf_res.json()
    assert pdf_doc["user_id"] == user["id"]
    assert pdf_doc["original_filename"] == "blood_panel_2026.pdf"
    assert pdf_doc["title"] == "blood panel 2026"
    assert pdf_doc["category"] == "Blood Test Reports"
    assert pdf_doc["mime_type"] == "application/pdf"
    assert pdf_doc["file_size"] == len(PDF_BYTES)
    assert "stored_filename" not in pdf_doc

    jpg_res = _upload_sample(
        client,
        csrf,
        filename="chest_xray.jpg",
        content=JPEG_BYTES,
        mime_type="image/jpeg",
        category="X-Rays & Scans",
        title="Chest X-Ray",
    )
    assert jpg_res.status_code == 201
    assert jpg_res.json()["mime_type"] == "image/jpeg"

    png_res = _upload_sample(
        client,
        csrf,
        filename="vaccine_card.png",
        content=PNG_BYTES,
        mime_type="image/png",
        category="Vaccination Records",
        title="Immunization Card",
    )
    assert png_res.status_code == 201
    assert png_res.json()["mime_type"] == "image/png"

    stored = db_session.scalar(
        select(MedicalDocument).where(
            MedicalDocument.id == uuid.UUID(pdf_doc["id"])
        )
    )
    assert stored is not None
    stored_path = (
        get_settings().document_storage_path
        / str(stored.user_id)
        / stored.stored_filename
    )
    assert stored_path.is_file()


def test_upload_rejects_invalid_files_and_unauthenticated(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    # Unauthenticated upload fails
    unauth = client.post(
        "/api/v1/documents/upload",
        data={"category": "Blood Test Reports"},
        files={"file": ("report.pdf", PDF_BYTES, "application/pdf")},
    )
    assert unauth.status_code == 403

    user, csrf = register_and_login(client)

    # Unsupported file extension
    exe_res = _upload_sample(
        client,
        csrf,
        filename="payload.exe",
        content=b"MZ\x90\x00",
        mime_type="application/octet-stream",
    )
    assert exe_res.status_code == 415

    html_res = _upload_sample(
        client,
        csrf,
        filename="script.html",
        content=b"<html><script>alert(1)</script></html>",
        mime_type="text/html",
    )
    assert html_res.status_code == 415

    # Empty file
    empty_res = _upload_sample(
        client,
        csrf,
        filename="empty.pdf",
        content=b"",
        mime_type="application/pdf",
    )
    assert empty_res.status_code == 400

    # Spoofed extension with invalid magic signature
    spoof_res = _upload_sample(
        client,
        csrf,
        filename="fake.pdf",
        content=b"MZ\x90\x00not-really-a-pdf",
        mime_type="application/pdf",
    )
    assert spoof_res.status_code == 400

    # Oversized upload
    monkeypatch.setenv("MAX_DOCUMENT_UPLOAD_BYTES", "1024")
    get_settings.cache_clear()
    oversized_content = PDF_BYTES + (b"A" * 2048)
    big_res = _upload_sample(
        client,
        csrf,
        filename="huge.pdf",
        content=oversized_content,
        mime_type="application/pdf",
    )
    assert big_res.status_code == 413

    # Verify no rejected files remain in user storage directory
    user_dir = get_settings().document_storage_path / user["id"]
    if user_dir.exists():
        assert list(user_dir.iterdir()) == []


def test_list_pagination_filtering_search_and_user_isolation(
    client: TestClient,
) -> None:
    _, csrf_a = register_and_login(client, full_name="Alice", email="alice@example.com")

    _upload_sample(
        client,
        csrf_a,
        filename="lipid_panel.pdf",
        category="Blood Test Reports",
        title="Lipid Profile",
        report_date="2026-08-01",
    )
    _upload_sample(
        client,
        csrf_a,
        filename="rx_antibiotic.pdf",
        category="Prescriptions",
        title="Amoxicillin Prescription",
        report_date="2026-09-10",
    )
    _upload_sample(
        client,
        csrf_a,
        filename="glucose_test.pdf",
        category="Blood Test Reports",
        title="Fasting Glucose",
        report_date="2026-10-05",
    )

    # Pagination
    page1 = client.get("/api/v1/documents?page=1&page_size=2")
    assert page1.status_code == 200
    body1 = page1.json()
    assert body1["total"] == 3
    assert body1["total_pages"] == 2
    assert len(body1["items"]) == 2
    assert body1["summary"] == {
        "total_documents": 3,
        "categories_used": 2,
        "recent_documents_count": 3,
    }

    # Category filter
    blood_only = client.get("/api/v1/documents?category=Blood+Test+Reports")
    assert blood_only.status_code == 200
    assert blood_only.json()["total"] == 2

    # Search by title or filename
    search_res = client.get("/api/v1/documents?search=amoxicillin")
    assert search_res.status_code == 200
    assert search_res.json()["total"] == 1
    assert search_res.json()["items"][0]["title"] == "Amoxicillin Prescription"

    # Second user sees zero documents from Alice
    client.post("/api/v1/auth/logout", headers={"X-CSRF-Token": csrf_a})
    register_and_login(client, full_name="Bob", email="bob@example.com")
    bob_list = client.get("/api/v1/documents")
    assert bob_list.status_code == 200
    assert bob_list.json()["total"] == 0
    assert bob_list.json()["items"] == []


def test_access_download_preview_and_cross_user_rejection(
    client: TestClient,
) -> None:
    # Unauthenticated access rejected
    random_id = uuid.uuid4()
    assert client.get("/api/v1/documents").status_code == 401
    assert client.get(f"/api/v1/documents/{random_id}").status_code == 401
    assert client.get(f"/api/v1/documents/{random_id}/download").status_code == 401
    assert client.get(f"/api/v1/documents/{random_id}/preview").status_code == 401

    _, csrf_a = register_and_login(client, full_name="Alice", email="alice@example.com")
    upload_res = _upload_sample(
        client,
        csrf_a,
        filename="discharge.pdf",
        content=PDF_BYTES,
        category="Discharge Summaries",
        title="Hospital Discharge Summary",
    )
    doc_id = upload_res.json()["id"]

    meta_res = client.get(f"/api/v1/documents/{doc_id}")
    assert meta_res.status_code == 200
    assert meta_res.json()["title"] == "Hospital Discharge Summary"

    dl_res = client.get(f"/api/v1/documents/{doc_id}/download")
    assert dl_res.status_code == 200
    assert dl_res.content == PDF_BYTES
    assert "attachment" in dl_res.headers["content-disposition"]
    assert dl_res.headers["x-content-type-options"] == "nosniff"

    prev_res = client.get(f"/api/v1/documents/{doc_id}/preview")
    assert prev_res.status_code == 200
    assert prev_res.content == PDF_BYTES
    assert "inline" in prev_res.headers["content-disposition"]
    assert prev_res.headers["x-content-type-options"] == "nosniff"

    # Cross-user access blocked
    client.post("/api/v1/auth/logout", headers={"X-CSRF-Token": csrf_a})
    register_and_login(client, full_name="Bob", email="bob@example.com")

    assert client.get(f"/api/v1/documents/{doc_id}").status_code == 404
    assert client.get(f"/api/v1/documents/{doc_id}/download").status_code == 404
    assert client.get(f"/api/v1/documents/{doc_id}/preview").status_code == 404


def test_edit_metadata_and_cross_user_protection(client: TestClient) -> None:
    _, csrf_a = register_and_login(client, full_name="Alice", email="alice@example.com")
    doc = _upload_sample(
        client,
        csrf_a,
        title="Original Title",
        category="Blood Test Reports",
        report_date="2026-09-01",
        description="Initial note",
    ).json()
    doc_id = doc["id"]

    # Partial update modifies only title and description
    patch_res = client.patch(
        f"/api/v1/documents/{doc_id}",
        headers={"X-CSRF-Token": csrf_a},
        json={"title": "Updated CBC Title", "description": "Reviewed by Dr. Patel"},
    )
    assert patch_res.status_code == 200
    updated = patch_res.json()
    assert updated["title"] == "Updated CBC Title"
    assert updated["description"] == "Reviewed by Dr. Patel"
    assert updated["category"] == "Blood Test Reports"
    assert updated["report_date"] == "2026-09-01"

    # Reject invalid category
    bad_cat = client.patch(
        f"/api/v1/documents/{doc_id}",
        headers={"X-CSRF-Token": csrf_a},
        json={"category": "Unsupported Category"},
    )
    assert bad_cat.status_code == 422

    # Cross-user edit blocked
    client.post("/api/v1/auth/logout", headers={"X-CSRF-Token": csrf_a})
    _, csrf_b = register_and_login(client, full_name="Bob", email="bob@example.com")
    cross_patch = client.patch(
        f"/api/v1/documents/{doc_id}",
        headers={"X-CSRF-Token": csrf_b},
        json={"title": "Tampered"},
    )
    assert cross_patch.status_code == 404


def test_delete_document_cleans_file_and_handles_missing(
    client: TestClient,
    db_session: Session,
) -> None:
    _, csrf_a = register_and_login(client, full_name="Alice", email="alice@example.com")
    doc = _upload_sample(client, csrf_a, filename="to_delete.pdf").json()
    doc_id = doc["id"]

    db_doc = db_session.scalar(
        select(MedicalDocument).where(MedicalDocument.id == uuid.UUID(doc_id))
    )
    assert db_doc is not None
    stored_path = (
        get_settings().document_storage_path
        / str(db_doc.user_id)
        / db_doc.stored_filename
    )
    assert stored_path.is_file()

    # Bob cannot delete Alice's document
    client.post("/api/v1/auth/logout", headers={"X-CSRF-Token": csrf_a})
    _, csrf_b = register_and_login(client, full_name="Bob", email="bob@example.com")
    cross_del = client.delete(
        f"/api/v1/documents/{doc_id}",
        headers={"X-CSRF-Token": csrf_b},
    )
    assert cross_del.status_code == 404
    assert stored_path.is_file()

    # Log back in as Alice and delete
    client.post("/api/v1/auth/logout", headers={"X-CSRF-Token": csrf_b})
    login_a = client.post(
        "/api/v1/auth/login",
        json={"email": "alice@example.com", "password": "Password123"},
    )
    csrf_a2 = login_a.json()["csrf_token"]

    del_res = client.delete(
        f"/api/v1/documents/{doc_id}",
        headers={"X-CSRF-Token": csrf_a2},
    )
    assert del_res.status_code == 200
    assert not stored_path.exists()
    assert client.get(f"/api/v1/documents/{doc_id}").status_code == 404

    # Deleting a missing document returns 404
    missing_del = client.delete(
        f"/api/v1/documents/{doc_id}",
        headers={"X-CSRF-Token": csrf_a2},
    )
    assert missing_del.status_code == 404

    # Deleting a document whose underlying file was already removed succeeds cleanly
    doc2 = _upload_sample(client, csrf_a2, filename="orphan_meta.pdf").json()
    db_doc2 = db_session.scalar(
        select(MedicalDocument).where(MedicalDocument.id == uuid.UUID(doc2["id"]))
    )
    assert db_doc2 is not None
    stored_path2 = (
        get_settings().document_storage_path
        / str(db_doc2.user_id)
        / db_doc2.stored_filename
    )
    stored_path2.unlink()
    del_missing_file = client.delete(
        f"/api/v1/documents/{doc2['id']}",
        headers={"X-CSRF-Token": csrf_a2},
    )
    assert del_missing_file.status_code == 200

# MediVault AI

**MediVault AI** is a Digital Patient Medical Report Organizer & Reminder System designed to help patients securely store, organize, search, and understand their medical records, build a chronological health timeline, and manage appointments and reminders.

---

## Problem MediVault AI Aims to Solve

Patients frequently receive lab reports, prescriptions, imaging summaries, and discharge documents across disparate clinics in unorganized PDFs or photos. Over time, tracking test trends, preparing for specialist visits, and remembering medication or follow-up schedules becomes error-prone and stressful.

MediVault AI aims to unify these records into a single patient-centered digital vault that extracts key clinical data, builds an organized chronological history, and surfaces timely reminders.

---

## Current Implementation Status (Stage 3)

This repository is currently at **Stage 3: Medical Document Vault**.

### Implemented in Stages 1–3
- Modular monorepo structure separating `frontend/` and `backend/`.
- React + Vite + TypeScript + Tailwind CSS v4 frontend with a healthcare SaaS design system and responsive navigation shell.
- Cookie-based JWT authentication (`HttpOnly` access token cookie + double-submit CSRF protection) with Argon2id password hashing and server-side token revocation on logout.
- SQLAlchemy models (`User`, `PatientProfile`, `RevokedToken`, `MedicalDocument`) and Alembic migrations (`20261128_0001`, `20261128_0002`).
- Authentication and profile API endpoints (`POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`, `POST /api/v1/auth/logout`, `GET /api/v1/profile`, `PATCH /api/v1/profile`).
- Private Medical Document Vault endpoints:
  - `POST /api/v1/documents/upload` — multipart upload with filename sanitization, extension/MIME checks, magic-byte signature validation, and 10 MB size limit.
  - `GET /api/v1/documents` — paginated listing with category filter, title/filename search, report date filter, sorting, and real vault summary counts.
  - `GET /api/v1/documents/{document_id}` — metadata lookup.
  - `GET /api/v1/documents/{document_id}/download` — ownership-checked attachment download.
  - `GET /api/v1/documents/{document_id}/preview` — ownership-checked inline preview for PDF, JPG, JPEG, and PNG.
  - `PATCH /api/v1/documents/{document_id}` — partial metadata editing (`title`, `category`, `report_date`, `description`).
  - `DELETE /api/v1/documents/{document_id}` — confirmation-gated metadata and private file cleanup.
- Full Medical Records UI (`/records`) with drag-and-drop upload progress, search/filtering, PDF & image preview modal, metadata editor, and delete confirmation dialog.
- Placeholder shells preserved for Health Timeline (`/timeline`), Appointments (`/appointments`), Reminders (`/reminders`), and Settings (`/settings`).
- Pytest suite covering health, config, auth, profiles, and document vault operations.

### Document Vault Configuration & Security
- **Supported Categories**: Blood Test Reports, Prescriptions, X-Rays & Scans, Discharge Summaries, Consultation Reports, Vaccination Records, Other Medical Documents.
- **Supported Formats**: PDF (`%PDF-`), JPG/JPEG (`\xff\xd8\xff`), PNG (`\x89PNG\r\n\x1a\n`).
- **Max Upload Size**: 10 MB default (`MAX_DOCUMENT_UPLOAD_BYTES=10485760`).
- **Private Storage**: Files are saved outside the frontend directory under `DOCUMENT_STORAGE_DIR` (default `backend/storage/medical_documents/<user_id>/<uuid>.<ext>`), never exposed as a static directory, and served only after session and ownership checks with `X-Content-Type-Options: nosniff` and `Cache-Control: private, no-store`.

### Planned for Future Stages (Not Yet Implemented)
- OCR and Gemini AI clinical data extraction
- Chronological health timeline data model and UI
- Appointment scheduling and medication/follow-up reminder workflows

---

## Technology Stack

### Frontend
- **React 19** & **TypeScript**
- **Vite**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **React Router**
- **Lucide React** icons

### Backend
- **Python** (3.11+ recommended)
- **FastAPI**
- **Pydantic** & **Pydantic Settings**
- **SQLAlchemy 2.x**
- **Alembic**
- **Uvicorn**

### Database & Tooling
- **PostgreSQL** (`psycopg` driver)
- **Pytest** & **HTTPX**
- **Git** & environment variables via `.env`

---

## Project Folder Structure

```text
MediVault/
├── .env.example
├── .gitignore
├── README.md
├── frontend/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── types/
│   │   ├── utils/
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── main.tsx
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── tsconfig.app.json
│   ├── tsconfig.node.json
│   └── vite.config.ts
└── backend/
    ├── alembic/
    │   ├── versions/
    │   ├── env.py
    │   └── script.py.mako
    ├── app/
    │   ├── api/
    │   │   ├── routes/
    │   │   │   └── health.py
    │   │   └── router.py
    │   ├── core/
    │   │   ├── config.py
    │   │   ├── exceptions.py
    │   │   └── logging.py
    │   ├── db/
    │   │   ├── base.py
    │   │   └── session.py
    │   ├── models/
    │   ├── schemas/
    │   │   └── health.py
    │   ├── services/
    │   │   └── health_service.py
    │   ├── utils/
    │   │   └── time.py
    │   └── main.py
    ├── tests/
    │   ├── conftest.py
    │   ├── test_config.py
    │   └── test_health.py
    ├── alembic.ini
    ├── pytest.ini
    └── requirements.txt
```

---

## Prerequisites

- **Node.js** (v20+ recommended) and **npm**
- **Python** (3.11+ recommended)
- **PostgreSQL** (14+ recommended, for database connectivity and Stage 2+ migrations)
- **Git**

---

## Environment Variable Configuration

1. Copy the template file at the repository root:
   ```bash
   cp .env.example .env
   ```
   *(On Windows PowerShell: `Copy-Item .env.example .env`)*

2. Update `.env` with your local values:
   - `APP_NAME`: Application display name (default `MediVault AI`)
   - `APP_ENV`: Environment name (`development`, `test`, `production`)
   - `APP_VERSION`: Application semantic version (`0.1.0`)
   - `API_V1_PREFIX`: Versioned API route prefix (default `/api/v1`)
   - `LOG_LEVEL`: Logging verbosity (`INFO`, `DEBUG`, `WARNING`)
   - `SECRET_KEY`: Random secret string (generate your own; never commit real keys)
   - `ACCESS_TOKEN_EXPIRE_MINUTES`: Short-lived JWT access token lifetime in minutes (default `30`)
   - `DATABASE_URL`: PostgreSQL connection string using the `postgresql+psycopg://` dialect
   - `CORS_ORIGINS`: Comma-separated list of explicit allowed frontend origins (e.g. `http://localhost:5173,http://127.0.0.1:5173`; never `*`)
   - `VITE_API_BASE_URL`: Backend URL used by the Vite frontend (default `http://localhost:8000`)
   - `DOCUMENT_STORAGE_DIR`: Private local directory for uploaded medical documents (default `storage/medical_documents`)
   - `MAX_DOCUMENT_UPLOAD_BYTES`: Maximum file upload size in bytes (default `10485760` / 10 MB)

> **Note:** `frontend/vite.config.ts` is configured with `envDir` pointing to the repository root, and `backend/app/core/config.py` resolves the root `.env` automatically. Never commit `.env` to Git.

---

## PostgreSQL Setup Requirements

1. Ensure PostgreSQL is installed and running locally.
2. Create a database for MediVault AI (for example `medivault_db`):
   ```sql
   CREATE DATABASE medivault_db;
   ```
3. Set `DATABASE_URL` in `.env`:
   ```env
   DATABASE_URL=postgresql+psycopg://<user>:<password>@localhost:5432/medivault_db
   ```
4. Run Alembic migrations from `backend/` to create the `users`, `patient_profiles`, `revoked_tokens`, and `medical_documents` tables:
   ```bash
   alembic upgrade head
   ```

---

## Installation Instructions

### Frontend Installation
```bash
cd frontend
npm install
```

### Backend Installation
```bash
cd backend
python -m venv .venv
```

Activate the virtual environment:
- **Windows (PowerShell):**
  ```powershell
  .\.venv\Scripts\Activate.ps1
  ```
- **macOS / Linux:**
  ```bash
  source .venv/bin/activate
  ```

Install Python dependencies:
```bash
pip install -r requirements.txt
```

---

## Running the Project Locally

Start the backend and frontend in two separate terminals from the project root.

### 1. Run the Backend (FastAPI)
```bash
cd backend
# Ensure your virtual environment is activated
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```
- API root: `http://localhost:8000/`
- Health check: `http://localhost:8000/health`
- Versioned health check: `http://localhost:8000/api/v1/health`
- Interactive Swagger docs: `http://localhost:8000/docs`

### 2. Run the Frontend (Vite)
```bash
cd frontend
npm run dev
```
- Application UI: `http://localhost:5173`

### 3. Build the Frontend for Production
```bash
cd frontend
npm run build
```

---

## Running Backend Tests

From the `backend/` directory (with the virtual environment active):
```bash
pytest -v
```
Tests isolate configuration and do not require live PostgreSQL or production credentials.

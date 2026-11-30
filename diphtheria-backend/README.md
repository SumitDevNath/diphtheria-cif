# Diphtheria CIF — Local FastAPI, PostgreSQL and React Integration

Updated for **26 November 2026 revised Diphtheria CIF requirements** using the uploaded
`DiphtheriaDemoPageBackend(1).tsx` as the frontend contract. This is a local,
synthetic-data demonstration intended to be integrated into NDSS later.

## What's included

- **FastAPI**, Pydantic v2, async SQLAlchemy 2.x, Psycopg 3, Alembic, PostgreSQL only.
- POST, GET and PUT investigation endpoints with optimistic concurrency (`If-Match`).
- Main `diphtheria_investigations` table, `diphtheria_contacts` one-to-many table,
  and `diphtheria_antibiotic_therapies` one-to-many table.
- Structured JSONB for DAT, clinical selections, AVPU and opaque external travel data.
- Separate **opt-in loopback-only local mode** for testing without unrelated application tokens.
- Production DGHS GET/Bearer verification remains available when local mode is disabled.
- No DELETE endpoint.

## 1 — Requirements

Windows 11, Python 3.11+, local PostgreSQL, Node.js and the existing React 19/MUI v9 Vite project.
Run the backend from its **existing** `diphtheria-backend` folder; do not make a nested Git repository.

```bash
cd "$HOME/VS Code/diphtheria-cif/diphtheria-backend"
python -m venv .venv
source .venv/Scripts/activate
python -m pip install -r requirements.txt
python -m pip check
```

## 2 — Prepare a local PostgreSQL database

You can use an already-created database if you know its credentials.
For a fresh development database, log in as your own local PostgreSQL administrator:

```bash
psql -h 127.0.0.1 -p 5432 -U postgres -d postgres -W
```

Then, if these objects do not already exist, create a dedicated role/database (change the password):

```sql
CREATE ROLE diphtheria_cif_app LOGIN PASSWORD 'REPLACE_WITH_RANDOM_LOCAL_PASSWORD';
CREATE DATABASE diphtheria_cif_dev OWNER diphtheria_cif_app;
```

Do not delete existing databases, reuse production credentials or enter real patient records for this demo.
Exit psql using `\q`.

## 3 — Configure backend `.env`

In the backend directory, if `.env` does **not** exist:

```bash
cp .env.example .env
code .env
```

**Do not overwrite** an existing `.env`. Update only necessary values.

```dotenv
DB_HOST=127.0.0.1
DB_PORT=5432
DB_NAME=diphtheria_cif_dev
DB_USER=diphtheria_cif_app
DB_PASSWORD=YOUR_LOCAL_DATABASE_PASSWORD

CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
MAX_REQUEST_BODY_BYTES=2097152

# This is for LOCAL TESTING ONLY; disable for NDSS deployment.
DIPH_LOCAL_API_ENABLED=true
DIPH_LOCAL_FACILITY_ID=local-demo-facility

# Real DGHS integration remains configured but is not called in local mode.
DGHS_AUTH_VALIDATE_URL=https://dev.surveillance.dghs.gov.bd/api/auth/api/v1/auth/validate
```

**Local security:** the `X-Diphtheria-Local-Dev: true` header is a development signal,
NOT an authentication credential. The local mode is intentionally restricted to the
loopback client and explicit backend opt-in. Other local processes can use it.
Keep Uvicorn bound to **127.0.0.1**, never `0.0.0.0`; disable this mode outside local development.
Never use it with PHI or deploy it to NDSS.

## 4 — Apply database migrations

First verify you are pointing at the **development** database:

```bash
python -c "from app.core.config import get_settings; s=get_settings(); print('Target:',s.db_name,'on',s.db_host)"
python -m alembic heads
python -m alembic current --verbose
python -m alembic upgrade head
python -m alembic current --verbose
python -m alembic check
```

Expected latest Alembic revision: `20261129_04`. Migration #4 *adds* contacts, DAT,
Not measured flags and hospital availability; it converts old AVPU strings into JSON arrays,
and lifts the old ethnicity enumeration/check constraint. It does not wipe existing records.
Historical records without trusted facility ownership stay inaccessible through the API.
Migration downgrade is potentially destructive; do not run it on populated databases.

## 5 — Start the local backend

```bash
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --loop app.loop:new_event_loop --reload --no-access-log
```

- Health: <http://127.0.0.1:8000/health>
- Swagger: <http://127.0.0.1:8000/docs>
- Investigation API: `/api/v1/diphtheria/investigations`

If a request returns `401`, confirm local mode is enabled and the local header is present; restart Uvicorn after editing `.env`.
If it returns `503`, verify PostgreSQL settings/migrations. If `422`, correct the returned
`errors` mapping, rather than disabling validation.

## 6 — Connect the React single-file frontend

Copy the adjacent `DiphtheriaDemoPageLocalBackend.tsx` into your existing frontend:

```text
src/pages/DiphtheriaDemoPageLocalBackend.tsx
```

Change your existing `src/App.tsx` import (or the matching existing router entry) to:

```tsx
import DiphtheriaDemoPageBackend from "./pages/DiphtheriaDemoPageLocalBackend";
export default function App() {
  return <DiphtheriaDemoPageBackend />;
}
```

Create (or update without overwriting unrelated entries) the frontend project-root `.env.local`:

```dotenv
VITE_DIPH_API_BASE_URL=http://127.0.0.1:8000
```

Restart Vite:

```bash
npm install
npm run dev
```

Use **synthetic test values**. The existing UI still performs submit-only validation. The
modified page sends POST, stores the returned UUID/ETag, loads it via GET and later sends PUT
with `If-Match`. It displays backend validation errors and retains the JSON preview.
Click **New Investigation** to create another record. No authentication login or token is needed
for this explicitly local mode.

## 7 — Synthetic end-to-end smoke test

With FastAPI running on port 8000, from the backend folder:

```bash
python -m scripts.local_smoke
```

This creates a **synthetic** investigation in your local PostgreSQL, fetches it, updates it,
then fetches it again. It prints the newly created UUID. Do not run it against real NDSS databases.

Verify SQL in pgAdmin or psql:

```sql
SELECT id, facility_id, vitals_avpu, treatment_dat, created_at
FROM diphtheria_investigations ORDER BY created_at DESC LIMIT 5;

SELECT investigation_id, id, position, name, age FROM diphtheria_contacts;
SELECT investigation_id, id, position, medication FROM diphtheria_antibiotic_therapies;
```

## 8 — Automated verification

```bash
python -m compileall -q app alembic tests
python -m pytest -q
```

`tests/test_investigation_postgres.py` is **opt-in**. If you want a real DB integration test,
create a separate *empty* PostgreSQL database whose name ends with `_test`, migrate it
using the same Alembic migrations with a temporary `DB_*` environment override, then
provide its connection values in `.env.test`. Never point it at `diphtheria_cif_dev`.

## NDSS deployment boundary

When embedding the form in NDSS, disable `DIPH_LOCAL_API_ENABLED` and remove the local-only header adapter.
The normal FastAPI dependency validates the NDSS-approved Bearer credential against DGHS
`GET /api/auth/api/v1/auth/validate`; returned `role=facility` and `facility_id` determine
access. The frontend's **local** X-Diphtheria header is not a production credential.

Date of Birth/Sex, Vaccination History and Travel History belong to existing shared NDSS
modules. This local standalone backend does not invent or duplicate them. Incorporate the
approved shared-module validation and patient linkage before NDSS production deployment.

## Git — existing repository only

From the **parent** `diphtheria-cif` repository after local tests succeed:

```bash
cd ..
git status
git add diphtheria-backend src/pages/DiphtheriaDemoPageLocalBackend.tsx src/App.tsx
git diff --cached --check
git commit -m "feat(diphtheria): align backend and local CIF PostgreSQL integration"
git push origin main
```

Your `.env`, `.env.local` and `.env.test` **must not be committed**.


## 2026-11-29 current-fields-only contract (revision 20261129_05)

The local-only cleanup removes obsolete/shared form keys from Pydantic input/output and ORM mapping.
Migration 20261129_05 permanently drops eight obsolete columns; **back up with pg_dump before running `alembic upgrade head`**.
See `README_FIRST.md` at the archive root for the exact field list and frontend mapper setup.

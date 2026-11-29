"""Synthetic POST -> GET -> PUT -> GET smoke test against local FastAPI.

Writes a synthetic investigation to the configured development PostgreSQL DB.
Run only with DIPH_LOCAL_API_ENABLED=true and uvicorn bound to 127.0.0.1.
No real patient details, DGHS tokens, or login credentials are used.
"""
import asyncio
from copy import deepcopy
from uuid import UUID

import httpx
from app.core.config import get_security_settings
from tests.fixtures_diphtheria import complete_form

BASE = "http://127.0.0.1:8000/api/v1/diphtheria/investigations"

async def run() -> None:
    config = get_security_settings()
    if not config.diph_local_api_enabled:
        raise SystemExit("Set DIPH_LOCAL_API_ENABLED=true in backend .env first.")
    headers = {"X-Diphtheria-Local-Dev": "true"}
    async with httpx.AsyncClient(timeout=20, trust_env=False, headers=headers) as client:
        payload = complete_form()
        created = await client.post(BASE, json=payload)
        print("POST:", created.status_code)
        if created.status_code != 201:
            print("Error keys:", list(created.json().get("errors", {})))
            print("Detail:", created.json().get("detail", ""))
            raise SystemExit(1)
        uid = created.json()["id"]
        UUID(uid)
        assert created.json()["form"] == payload
        print("Investigation ID:", uid)
        path = f"{BASE}/{uid}"
        got = await client.get(path)
        print("GET:", got.status_code)
        assert got.status_code == 200
        assert got.json()["form"] == payload
        changed = deepcopy(payload)
        changed["vitals"]["temperature"] = "99.2"
        updated = await client.put(path, json=changed,
                                   headers={"If-Match": got.headers["ETag"]})
        print("PUT:", updated.status_code)
        if updated.status_code != 200:
            print("PUT failed. Check Uvicorn terminal for the traceback.")
            try:
                result = updated.json()
            except ValueError:
                print("Server returned a non-JSON error response (body withheld).")
            else:
                if isinstance(result, dict):
                    print("Error keys:", list(result.get("errors", {})))
                    detail = result.get("detail", "")
                    if isinstance(detail, str):
                        print("Detail:", detail)
            raise SystemExit(1)
        assert updated.json()["form"] == changed
        refreshed = await client.get(path)
        assert refreshed.json()["form"] == changed
        print("RESULT: POST, GET and PUT round-trip succeeded in local PostgreSQL.")
        print("This record remains in the development DB for inspection. No DELETE API exists.")

if __name__ == "__main__":
    asyncio.run(run())

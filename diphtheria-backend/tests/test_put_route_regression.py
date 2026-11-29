"""Regression: authenticated PUT must construct SubmissionContext without NameError.

Run from the backend project root:
    python -m pytest -q tests/test_put_route_regression.py
"""

import asyncio
from uuid import uuid4

import httpx

from app.api.dependencies import require_ndss_access
from app.api.routes import diphtheria
from app.core.dghs_auth import FacilityPrincipal
from app.db.session import get_db
from app.main import app
from app.services.diphtheria import InvestigationNotFound
from app.validation.diphtheria import SubmissionContext
from tests.fixtures_diphtheria import complete_form


def test_put_uses_trusted_context_and_facility(monkeypatch):
    """No DB writes or DGHS calls; fail immediately if `context` is undefined."""
    principal = FacilityPrincipal(
        id=1,
        role="facility",
        facility_id="local-demo-facility",
        is_active=True,
        status="active",
    )
    app.dependency_overrides[require_ndss_access] = lambda: principal
    app.dependency_overrides[get_db] = lambda: object()
    checked = []

    async def fake_replace(session, investigation_id, form, context, facility_id, if_match):
        assert isinstance(context, SubmissionContext)
        assert facility_id == "local-demo-facility"
        checked.append(True)
        raise InvestigationNotFound()

    monkeypatch.setattr(diphtheria, "replace_investigation", fake_replace)

    async def execute():
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app),
            base_url="http://testserver",
        ) as client:
            return await client.put(
                f"/api/v1/diphtheria/investigations/{uuid4()}",
                json=complete_form(),
                headers={"If-Match": '"synthetic-etag"'},
            )

    try:
        result = asyncio.run(execute())
        assert result.status_code == 404, result.text
        assert checked == [True]
    finally:
        app.dependency_overrides.clear()

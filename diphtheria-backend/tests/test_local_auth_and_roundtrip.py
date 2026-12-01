"""Local mode is opt-in; loopback and explicit header bypass DGHS for testing."""
import asyncio
from datetime import datetime, timezone
from uuid import uuid4

import httpx
from app.api import dependencies
from app.api.routes import diphtheria
from app.core.config import SecuritySettings
from app.main import app
from app.models.diphtheria import DiphtheriaInvestigation
from app.schemas.diphtheria import DiphtheriaSubmitRequest
from app.services.diphtheria import (
    database_values, make_antibiotic_rows, make_contact_rows, to_form,
    InvestigationNotFound,
)
from tests.fixtures_diphtheria import complete_form

BASE = "/api/v1/diphtheria/investigations"


def local_settings():
    return SecuritySettings(
        _env_file=None,
        diph_local_api_enabled=True,
        diph_local_facility_id="local-demo-facility",
        cors_allowed_origins="http://localhost:5173",
    )


def call(method, path, *, client_host="127.0.0.1", **kwargs):
    async def send():
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app, client=(client_host, 1234)),
            base_url="http://127.0.0.1",
        ) as client:
            return await client.request(method, path, **kwargs)
    return asyncio.run(send())


def test_local_mode_wrong_header_denied(monkeypatch):
    monkeypatch.setattr(dependencies, "get_security_settings", local_settings)
    response = call("GET", f"{BASE}/{uuid4()}", headers={"X-Diphtheria-Local-Dev": "bad"})
    assert response.status_code == 401


def test_local_mode_rejects_nonloopback_clients(monkeypatch):
    monkeypatch.setattr(dependencies, "get_security_settings", local_settings)
    response = call("GET", f"{BASE}/{uuid4()}", client_host="192.0.2.9",
                    headers={"X-Diphtheria-Local-Dev": "true"})
    assert response.status_code == 403


def test_local_mode_uses_scoped_facility(monkeypatch):
    monkeypatch.setattr(dependencies, "get_security_settings", local_settings)
    found = []
    async def fake_get(session, record_id, facility_id):
        found.append(facility_id)
        raise InvestigationNotFound()
    monkeypatch.setattr(diphtheria, "retrieve_investigation", fake_get)
    from app.db.session import get_db
    app.dependency_overrides[get_db] = lambda: object()
    try:
        response = call("GET", f"{BASE}/{uuid4()}", headers={"X-Diphtheria-Local-Dev": "true"})
        assert response.status_code == 404
        assert found == ["local-demo-facility"]
    finally:
        app.dependency_overrides.clear()


def test_full_orm_json_roundtrip_with_dat_contacts_and_avpu():
    data=complete_form()
    data['background'].update({'contactKnownCase':'yes','householdSize':'0', 'livesAlone':True,
                               'caregiversTreated':'3+'})
    data['background']['contacts'][0].update({'name':'Synthetic','age':'0','contactNumber':'demo'})
    data['clinical'].update({'hospitalVisitAvailable':True,
                            'hospital':{'id':'test-id','name':'Synthetic hospital'},
                            'visitDate':'25-11-2026'})
    data['treatment']['dat'].update({'given':'yes','sensitivityTestDone':True,
                                    'testResult':'hypersensitive','preTreatmentGiven':True,
                                    'preTreatments':['other'], 'otherPreTreatment':'Example',
                                    'sideEffectsOccurred':True,'sideEffects':['febrile_reaction'],
                                    'administrationDate':'26/11/26','doseUnits':'1.5'})
    model=DiphtheriaSubmitRequest.model_validate(data)
    record=DiphtheriaInvestigation(id=uuid4(), facility_id='local-demo-facility',
        created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc),
        **database_values(model), antibiotic_rows=make_antibiotic_rows(model),
        contact_rows=make_contact_rows(model))
    assert to_form(record).model_dump(mode='json') == data
    assert 'facility_id' not in to_form(record).model_dump(mode='json')

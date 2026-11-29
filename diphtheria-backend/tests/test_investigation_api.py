"""Route contract and safe input errors, without real DGHS or PostgreSQL."""
import asyncio
from uuid import uuid4
from datetime import datetime,timezone
import httpx
from app.main import app
from app.api.dependencies import require_ndss_access
from app.db.session import get_db
from app.core.dghs_auth import FacilityPrincipal
from app.api.routes import diphtheria
from app.services.diphtheria import InvestigationNotFound
from tests.fixtures_diphtheria import complete_form

BASE='/api/v1/diphtheria/investigations'
PRINCIPAL=FacilityPrincipal(id=1,role='facility',facility_id='local-demo-facility',is_active=True,status='active')

def request(method,path,**kwargs):
    async def send():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app),
                                      base_url='http://127.0.0.1') as client:
            return await client.request(method,path,**kwargs)
    return asyncio.run(send())

def test_without_credentials_cannot_access_patient_records():
    assert request('GET',BASE+'/'+str(uuid4())).status_code==401
    assert request('POST',BASE,json=complete_form()).status_code==401

def test_no_delete_endpoint():
    assert request('DELETE',BASE+'/'+str(uuid4())).status_code==405

def test_public_health_and_openapi():
    assert request('GET','/health').json()=={'status':'ok'}
    assert BASE in request('GET','/openapi.json').json()['paths']

def test_valid_principal_get_scopes_db_query(monkeypatch):
    seen=[]
    app.dependency_overrides[require_ndss_access]=lambda: PRINCIPAL
    app.dependency_overrides[get_db]=lambda: object()
    async def fake(session,identifier,facility):
        seen.append(facility);raise InvestigationNotFound()
    monkeypatch.setattr(diphtheria,'retrieve_investigation',fake)
    try:
        r=request('GET',BASE+'/'+str(uuid4()))
        assert r.status_code==404
        assert seen==['local-demo-facility']
    finally:app.dependency_overrides.clear()

def test_bad_type_returns_422_without_reflecting_input():
    app.dependency_overrides[require_ndss_access]=lambda: PRINCIPAL
    app.dependency_overrides[get_db]=lambda: object()
    try:
        form=complete_form();form['vitals']['heartRate']=12
        r=request('POST',BASE,json=form)
        assert r.status_code==422
        assert 'vitals-heartRate' in r.json()['errors']
        assert 'user' not in r.text
    finally: app.dependency_overrides.clear()

"""Opt-in true PostgreSQL integration test. Requires migrated empty *_test DB.

Create .env.test with DB_ values pointing to an isolated PostgreSQL database.
This test NEVER touches the development database and cleans up its synthetic row.
"""
import asyncio
from pathlib import Path
from datetime import date
from uuid import UUID
import sys
import pytest
import httpx
from sqlalchemy import delete,select,func
from sqlalchemy.ext.asyncio import create_async_engine,async_sessionmaker
from app.core.config import Settings,get_settings
from app.db.session import build_database_url,get_db
from app.api.dependencies import require_ndss_access
from app.core.dghs_auth import FacilityPrincipal
from app.main import app
from app.models.diphtheria import DiphtheriaInvestigation
from tests.fixtures_diphtheria import complete_form

ROOT=Path(__file__).resolve().parents[1]
BASE='/api/v1/diphtheria/investigations'

def principal(fid):return FacilityPrincipal(id=1,role='facility',facility_id=fid,is_active=True,status='active')

def test_full_roundtrip_and_cross_facility_ownership():
    path=ROOT/'.env.test'
    if not path.is_file():pytest.skip('No isolated .env.test (create a *_test database).')
    config=Settings(_env_file=path)
    assert config.db_name.endswith('_test')
    assert config.db_name!=get_settings().db_name
    async def scenario():
        engine=create_async_engine(build_database_url(config))
        factory=async_sessionmaker(engine,expire_on_commit=False)
        created_id=None
        async def db():
            async with factory() as session:yield session
        app.dependency_overrides[get_db]=db
        app.dependency_overrides[require_ndss_access]=lambda:principal('A')
        try:
            async with factory() as session:
                assert (await session.scalar(select(func.count()).select_from(DiphtheriaInvestigation)))==0, 'Test DB must start empty'
            async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app),base_url='http://127.0.0.1') as client:
                original=complete_form()
                result=await client.post(BASE,json=original)
                assert result.status_code==201, result.text
                created_id=UUID(result.json()['id'])
                assert result.json()['form']==original
                etag=result.headers['etag']
                async with factory() as session:
                    saved=await session.get(DiphtheriaInvestigation,created_id)
                    assert saved.facility_id=='A'
                app.dependency_overrides[require_ndss_access]=lambda:principal('B')
                assert (await client.get(f'{BASE}/{created_id}')).status_code==404
                assert (await client.put(f'{BASE}/{created_id}',json=original,headers={'If-Match':etag})).status_code==404
                app.dependency_overrides[require_ndss_access]=lambda:principal('A')
                modified=complete_form();modified['vitals']['temperature']='100.0'
                # Preserve UI identifiers across complete PUT roundtrip.
                modified['treatment']['antibioticRows']=original['treatment']['antibioticRows']
                modified['background']['contacts']=original['background']['contacts']
                changed=await client.put(f'{BASE}/{created_id}',json=modified,headers={'If-Match':etag})
                assert changed.status_code==200,changed.text
                assert changed.json()['form']==modified
                assert changed.headers['etag']!=etag
                assert (await client.put(f'{BASE}/{created_id}',json=modified,headers={'If-Match':etag})).status_code==412
                assert (await client.get(f'{BASE}/{created_id}')).json()['form']==modified
                assert (await client.delete(f'{BASE}/{created_id}')).status_code==405
        finally:
            try:
                if created_id:
                    async with factory() as session:
                        await session.execute(delete(DiphtheriaInvestigation).where(DiphtheriaInvestigation.id==created_id))
                        await session.commit()
            finally:
                app.dependency_overrides.clear()
                await engine.dispose()
    if sys.platform=='win32':
        with asyncio.Runner(loop_factory=asyncio.SelectorEventLoop) as runner:runner.run(scenario())
    else: asyncio.run(scenario())

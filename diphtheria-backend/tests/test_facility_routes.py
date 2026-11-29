"""Facility isolation checks with synthetic records and no database writes."""
import asyncio
from uuid import uuid4
import pytest
from app.services.diphtheria import _fetch,InvestigationNotFound

def test_facility_filter_even_for_locked_update():
    class FakeResult:
        def one_or_none(self): return None
    class FakeSession:
        def __init__(self): self.query=None
        async def scalars(self,query): self.query=query;return FakeResult()
    async def scenario():
        session=FakeSession()
        with pytest.raises(InvestigationNotFound):
            await _fetch(session,uuid4(),'local-demo-facility',lock=True)
        sql=str(session.query)
        assert 'diphtheria_investigations.facility_id' in sql
        assert 'diphtheria_investigations.id' in sql
    asyncio.run(scenario())

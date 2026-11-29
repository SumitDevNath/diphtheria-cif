"""ORM and migration smoke checks, without requiring a running database."""
from pathlib import Path
from sqlalchemy import select
from sqlalchemy.dialects import postgresql
from app.models.diphtheria import DiphtheriaInvestigation, DiphtheriaContactRow, AntibioticTherapy

def test_tables_and_relationships():
    assert DiphtheriaInvestigation.__tablename__ == 'diphtheria_investigations'
    assert DiphtheriaContactRow.__tablename__ == 'diphtheria_contacts'
    assert AntibioticTherapy.__tablename__ == 'diphtheria_antibiotic_therapies'
    assert DiphtheriaInvestigation.__table__.columns['treatment_dat'].type.__class__.__name__ == 'JSONB'
    assert DiphtheriaInvestigation.__table__.columns['vitals_avpu'].type.__class__.__name__ == 'JSONB'

def test_facility_filter_compiles_to_sql():
    from uuid import uuid4
    q=select(DiphtheriaInvestigation).where(DiphtheriaInvestigation.id==uuid4(),
          DiphtheriaInvestigation.facility_id=='local-demo-facility')
    sql=str(q.compile(dialect=postgresql.dialect()))
    assert 'diphtheria_investigations.facility_id' in sql

def test_latest_migration_file_present():
    root=Path(__file__).resolve().parents[1]
    assert (root/'alembic/versions/20261129_04_revised_form_fields.py').is_file()

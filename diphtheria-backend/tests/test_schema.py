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


def test_retired_columns_removed_from_current_model():
    retired = {
        "identification_mother_name", "identification_examination_date",
        "vitals_temperature_unit", "background_contact_details",
        "vaccination_available", "vaccination_source", "vaccination_doses",
        "vaccination_last_vaccination_date",
    }
    actual = set(DiphtheriaInvestigation.__table__.columns.keys())
    assert actual.isdisjoint(retired)


def test_retired_fields_absent_from_wire_contract():
    from app.schemas.diphtheria import DiphtheriaSubmitRequest
    assert "vaccination" not in DiphtheriaSubmitRequest.model_fields
    identification_fields = DiphtheriaSubmitRequest.model_fields["identification"].annotation.model_fields
    assert set(identification_fields) == {"occupation", "ethnicity", "schoolName"}
    assert "contactDetails" not in DiphtheriaSubmitRequest.model_fields["background"].annotation.model_fields
    assert "temperatureUnit" not in DiphtheriaSubmitRequest.model_fields["vitals"].annotation.model_fields


def test_retirement_migration_file_present():
    root = Path(__file__).resolve().parents[1]
    assert (root/'alembic/versions/20261129_05_remove_retired_cif_fields.py').is_file()

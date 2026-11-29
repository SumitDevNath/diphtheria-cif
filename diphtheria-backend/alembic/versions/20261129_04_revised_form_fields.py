"""Bring PostgreSQL columns into alignment with 2026-11-26 Diphtheria CIF.

Revision ID: 20261129_04
Revises: 20261109_03
Existing records are preserved; new fields are given safe structural defaults.
"""
from alembic import op
import json
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "20261129_04"
down_revision = "20261109_03"
branch_labels = None
depends_on = None

DEFAULT_DAT_FOR_LEGACY = {
    "informationAvailable": False,
    "given": None, "notGivenReason": None, "sensitivityTestDone": False,
    "testResult": None, "preTreatmentGiven": False, "preTreatments": [],
    "otherPreTreatment": "", "manufacturer": "", "batchLot": "",
    "administrationDate": "", "administrationMode": None,
    "doseUnits": "", "sideEffectsOccurred": False,
    "sideEffects": [], "otherSideEffect": "", "infusionContinued": None,
}

def upgrade() -> None:
    op.drop_constraint("ck_diph_ethnicity", "diphtheria_investigations", type_="check")
    op.alter_column("diphtheria_investigations", "identification_ethnicity",
                    existing_type=sa.String(24), type_=sa.Text(), existing_nullable=True)
    op.alter_column("diphtheria_investigations", "vitals_temperature_unit",
                    existing_type=sa.String(1), existing_nullable=False,
                    server_default=sa.text("'F'"))
    op.drop_constraint("ck_diph_avpu", "diphtheria_investigations", type_="check")
    # Translate any historical single-choice AVPU record into a one-element JSON array.
    op.execute("""ALTER TABLE diphtheria_investigations
        ALTER COLUMN vitals_avpu TYPE jsonb
        USING CASE WHEN vitals_avpu IS NULL THEN '[]'::jsonb
                   ELSE to_jsonb(ARRAY[vitals_avpu]) END""")
    op.alter_column("diphtheria_investigations", "vitals_avpu",
                    existing_type=postgresql.JSONB(), nullable=False)
    op.create_check_constraint("ck_diph_vitals_avpu_array", "diphtheria_investigations",
                               "jsonb_typeof(vitals_avpu) = 'array'")
    for field in ("temperature", "blood_pressure", "oxygen_saturation"):
        op.add_column("diphtheria_investigations", sa.Column(
            f"vitals_{field}_not_measured", sa.Boolean(), nullable=False,
            server_default=sa.text("false")))
    op.add_column("diphtheria_investigations", sa.Column(
        "clinical_hospital_visit_available", sa.Boolean(), nullable=False,
        server_default=sa.text("false")))
    op.execute("""UPDATE diphtheria_investigations
        SET clinical_hospital_visit_available = TRUE
        WHERE clinical_hospital_id IS NOT NULL OR clinical_visit_date IS NOT NULL""")
    op.add_column("diphtheria_investigations", sa.Column(
        "treatment_dat", postgresql.JSONB(), nullable=False,
        server_default=sa.text("'" + json.dumps(DEFAULT_DAT_FOR_LEGACY) + "'::jsonb")))
    op.create_check_constraint("ck_diph_dat_object", "diphtheria_investigations",
                               "jsonb_typeof(treatment_dat) = 'object'")
    op.create_table(
        "diphtheria_contacts",
        sa.Column("investigation_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.Column("name", sa.Text(), nullable=False),
        sa.Column("age", sa.Text(), nullable=False),
        sa.Column("address", sa.Text(), nullable=False),
        sa.Column("contact_number", sa.Text(), nullable=False),
        sa.PrimaryKeyConstraint("investigation_id", "id"),
        sa.UniqueConstraint("investigation_id", "position", name="uq_diph_contact_position"),
        sa.ForeignKeyConstraint(["investigation_id"], ["diphtheria_investigations.id"], ondelete="CASCADE"),
        sa.CheckConstraint("position >= 0", name="ck_diph_contact_position"),
    )

def downgrade() -> None:
    # Historical warning: reverting collapses multi-select AVPU and drops DAT/contacts.
    # Only use on a disposable development database.
    op.drop_table("diphtheria_contacts")
    op.drop_constraint("ck_diph_dat_object", "diphtheria_investigations", type_="check")
    op.drop_column("diphtheria_investigations", "treatment_dat")
    op.drop_column("diphtheria_investigations", "clinical_hospital_visit_available")
    for field in ("temperature", "blood_pressure", "oxygen_saturation"):
        op.drop_column("diphtheria_investigations", f"vitals_{field}_not_measured")
    op.drop_constraint("ck_diph_vitals_avpu_array", "diphtheria_investigations", type_="check")
    op.execute("""ALTER TABLE diphtheria_investigations
        ALTER COLUMN vitals_avpu TYPE varchar(16)
        USING CASE WHEN jsonb_array_length(vitals_avpu) = 0 THEN NULL
                   ELSE vitals_avpu->>0 END""")
    op.alter_column("diphtheria_investigations", "vitals_avpu", nullable=True)
    op.create_check_constraint("ck_diph_avpu", "diphtheria_investigations",
        "vitals_avpu IS NULL OR vitals_avpu IN ('alert','voice','pain','unresponsive')")
    op.alter_column("diphtheria_investigations", "vitals_temperature_unit",
                    server_default=sa.text("'C'"))
    op.alter_column("diphtheria_investigations", "identification_ethnicity",
                    existing_type=sa.Text(), type_=sa.String(24), existing_nullable=True)
    op.create_check_constraint("ck_diph_ethnicity", "diphtheria_investigations",
        "identification_ethnicity IS NULL OR identification_ethnicity IN ('bengali','tribal-national','non-national')")

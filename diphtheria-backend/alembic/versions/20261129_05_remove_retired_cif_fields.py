"""Remove obsolete Diphtheria-only columns (shared NDSS ownership / retired UI).

Revision ID: 20261129_05
Revises: 20261129_04

WARNING: upgrade permanently discards any data still stored in the eight
retired columns. Back up the local database with pg_dump first. Do not apply
against production NDSS without a formally approved data-retention plan.
"""
from alembic import op
import sqlalchemy as sa

revision = "20261129_05"
down_revision = "20261129_04"
branch_labels = None
depends_on = None

TABLE = "diphtheria_investigations"


def upgrade() -> None:
    op.drop_constraint("ck_diph_temperature_unit", TABLE, type_="check")
    op.drop_constraint("ck_diph_vaccination_source", TABLE, type_="check")
    op.drop_constraint("ck_diph_vaccination_doses", TABLE, type_="check")

    for column in (
        "identification_mother_name",
        "identification_examination_date",
        "vitals_temperature_unit",
        "background_contact_details",
        "vaccination_available",
        "vaccination_source",
        "vaccination_doses",
        "vaccination_last_vaccination_date",
    ):
        op.drop_column(TABLE, column)


def downgrade() -> None:
    # Restores column definitions ONLY. Deleted values cannot be recovered
    # without restoring the pre-migration pg_dump backup.
    op.add_column(TABLE, sa.Column(
        "identification_mother_name", sa.Text(), nullable=False,
        server_default=sa.text("''"),
    ))
    op.add_column(TABLE, sa.Column(
        "identification_examination_date", sa.Date(), nullable=True,
    ))
    op.add_column(TABLE, sa.Column(
        "vitals_temperature_unit", sa.String(1), nullable=False,
        server_default=sa.text("'F'"),
    ))
    op.add_column(TABLE, sa.Column(
        "background_contact_details", sa.Text(), nullable=False,
        server_default=sa.text("''"),
    ))
    op.add_column(TABLE, sa.Column(
        "vaccination_available", sa.Boolean(), nullable=False,
        server_default=sa.text("false"),
    ))
    op.add_column(TABLE, sa.Column(
        "vaccination_source", sa.String(16), nullable=True,
    ))
    op.add_column(TABLE, sa.Column(
        "vaccination_doses", sa.Integer(), nullable=True,
    ))
    op.add_column(TABLE, sa.Column(
        "vaccination_last_vaccination_date", sa.Date(), nullable=True,
    ))
    op.create_check_constraint("ck_diph_temperature_unit", TABLE,
        "vitals_temperature_unit IN ('C', 'F')")
    op.create_check_constraint("ck_diph_vaccination_source", TABLE,
        "vaccination_source IS NULL OR vaccination_source IN ('card', 'history')")
    op.create_check_constraint("ck_diph_vaccination_doses", TABLE,
        "vaccination_doses IS NULL OR vaccination_doses >= 0")

"""Retire Diphtheria-only pregnancy status (owned by common NDSS demographics).

Revision ID: 20261130_06
Revises: 20261129_05

WARNING: Dropping the column deletes any local values. Back up your database
before upgrading; do not run on NDSS production without migration approval.
"""
from alembic import op
import sqlalchemy as sa

revision = "20261130_06"
down_revision = "20261129_05"
branch_labels = None
depends_on = None

TABLE = "diphtheria_investigations"

def upgrade() -> None:
    op.drop_constraint("ck_diph_pregnancy_status", TABLE, type_="check")
    op.drop_column(TABLE, "identification_pregnancy_status")

def downgrade() -> None:
    # Recreates the structure only. Lost historical values are not restored.
    op.add_column(TABLE, sa.Column("identification_pregnancy_status", sa.String(16), nullable=True))
    op.create_check_constraint(
        "ck_diph_pregnancy_status", TABLE,
        "identification_pregnancy_status IS NULL OR "
        "identification_pregnancy_status IN ('pregnant', 'non-pregnant')",
    )

"""Add explicit Lives alone state to Diphtheria residence question.

Revision ID: 20261201_07
Revises: 20261130_06
"""
from alembic import op
import sqlalchemy as sa

revision = "20261201_07"
down_revision = "20261130_06"
branch_labels = None
depends_on = None

TABLE = "diphtheria_investigations"

def upgrade() -> None:
    op.add_column(TABLE, sa.Column("background_lives_alone", sa.Boolean(), nullable=False,
                                   server_default=sa.text("false")))
    # Existing recorded zero residents carries the same clinical meaning.
    op.execute("""UPDATE diphtheria_investigations
               SET background_lives_alone = true
               WHERE background_contact_known_case = 'yes'
                 AND btrim(background_household_size) = '0'""")
    # Remove the retired switch from existing DAT JSONB records.
    op.execute("""UPDATE diphtheria_investigations
               SET treatment_dat = treatment_dat - 'informationAvailable'
               WHERE treatment_dat ? 'informationAvailable'""")

def downgrade() -> None:
    op.drop_column(TABLE, "background_lives_alone")

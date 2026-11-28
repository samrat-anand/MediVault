"""Create medical_documents table

Revision ID: 20261128_0002
Revises: 20261128_0001
Create Date: 2026-11-28 18:20:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "20261128_0002"
down_revision: Union[str, Sequence[str], None] = "20261128_0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create medical_documents table and supporting indexes."""
    op.create_table(
        "medical_documents",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("original_filename", sa.String(length=255), nullable=False),
        sa.Column("stored_filename", sa.String(length=255), nullable=False),
        sa.Column("category", sa.String(length=80), nullable=False),
        sa.Column("mime_type", sa.String(length=100), nullable=False),
        sa.Column("file_size", sa.Integer(), nullable=False),
        sa.Column("report_date", sa.Date(), nullable=True),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "file_size > 0",
            name="ck_medical_documents_file_size_positive",
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("stored_filename"),
    )
    op.create_index(
        op.f("ix_medical_documents_category"),
        "medical_documents",
        ["category"],
        unique=False,
    )
    op.create_index(
        op.f("ix_medical_documents_created_at"),
        "medical_documents",
        ["created_at"],
        unique=False,
    )
    op.create_index(
        op.f("ix_medical_documents_report_date"),
        "medical_documents",
        ["report_date"],
        unique=False,
    )
    op.create_index(
        "ix_medical_documents_user_category",
        "medical_documents",
        ["user_id", "category"],
        unique=False,
    )
    op.create_index(
        "ix_medical_documents_user_created",
        "medical_documents",
        ["user_id", "created_at"],
        unique=False,
    )
    op.create_index(
        op.f("ix_medical_documents_user_id"),
        "medical_documents",
        ["user_id"],
        unique=False,
    )


def downgrade() -> None:
    """Drop medical_documents table and indexes."""
    op.drop_index(op.f("ix_medical_documents_user_id"), table_name="medical_documents")
    op.drop_index("ix_medical_documents_user_created", table_name="medical_documents")
    op.drop_index("ix_medical_documents_user_category", table_name="medical_documents")
    op.drop_index(
        op.f("ix_medical_documents_report_date"), table_name="medical_documents"
    )
    op.drop_index(
        op.f("ix_medical_documents_created_at"), table_name="medical_documents"
    )
    op.drop_index(op.f("ix_medical_documents_category"), table_name="medical_documents")
    op.drop_table("medical_documents")

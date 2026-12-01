
"""update database schema after review

Revision ID: 3206793b3c3d
Revises: adad350203f8
Create Date: 2026-11-15 18:31:48.337968
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "3206793b3c3d"
down_revision: Union[str, Sequence[str], None] = "adad350203f8"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:

    # 1. Examination organizers
    op.create_table(
        "examination_organizers",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("examination_id", sa.Integer(), nullable=False),
        sa.Column("teacher_id", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(
            ["examination_id"],
            ["examinations.id"],
            ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["teacher_id"],
            ["teachers.id"],
            ondelete="RESTRICT"
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "examination_id",
            "teacher_id",
            name="uq_examination_organizer"
        )
    )

    # 2. Examination targets
    op.add_column(
        "examination_targets",
        sa.Column("specialization_id", sa.Integer(), nullable=True)
    )

    op.create_index(
        "uq_target_component_cohort",
        "examination_targets",
        ["component_id", "academic_cohort_id"],
        unique=True,
        postgresql_where=sa.text(
            "academic_cohort_id IS NOT NULL"
        )
    )

    op.create_index(
        "uq_target_component_group",
        "examination_targets",
        ["component_id", "teaching_group_id"],
        unique=True,
        postgresql_where=sa.text(
            "teaching_group_id IS NOT NULL"
        )
    )

    op.create_index(
        "uq_target_component_specialization",
        "examination_targets",
        ["component_id", "specialization_id"],
        unique=True,
        postgresql_where=sa.text(
            "specialization_id IS NOT NULL"
        )
    )

    op.create_index(
        "uq_target_component_student",
        "examination_targets",
        ["component_id", "student_id"],
        unique=True,
        postgresql_where=sa.text(
            "student_id IS NOT NULL"
        )
    )

    op.drop_constraint(
        op.f("examination_targets_academic_cohort_id_fkey"),
        "examination_targets",
        type_="foreignkey"
    )

    op.drop_constraint(
        op.f("examination_targets_teaching_group_id_fkey"),
        "examination_targets",
        type_="foreignkey"
    )

    op.drop_constraint(
        op.f("examination_targets_student_id_fkey"),
        "examination_targets",
        type_="foreignkey"
    )

    op.create_foreign_key(
        "fk_examination_targets_cohort",
        "examination_targets",
        "academic_cohorts",
        ["academic_cohort_id"],
        ["id"],
        ondelete="CASCADE"
    )

    op.create_foreign_key(
        "fk_examination_targets_group",
        "examination_targets",
        "teaching_groups",
        ["teaching_group_id"],
        ["id"],
        ondelete="CASCADE"
    )

    op.create_foreign_key(
        "fk_examination_targets_student",
        "examination_targets",
        "students",
        ["student_id"],
        ["id"],
        ondelete="CASCADE"
    )

    op.create_foreign_key(
        "fk_examination_targets_specialization",
        "examination_targets",
        "specializations",
        ["specialization_id"],
        ["id"],
        ondelete="CASCADE"
    )

    # 3. Replace responsible_teacher_id with examination_organizers
    op.drop_constraint(
        op.f("examinations_responsible_teacher_id_fkey"),
        "examinations",
        type_="foreignkey"
    )

    op.drop_column(
        "examinations",
        "responsible_teacher_id"
    )

    # 4. Group memberships: composite relationships
    op.add_column(
        "group_memberships",
        sa.Column("academic_cohort_id", sa.Integer(), nullable=False)
    )

    op.drop_constraint(
        op.f("group_memberships_teaching_group_id_fkey"),
        "group_memberships",
        type_="foreignkey"
    )

    op.drop_constraint(
        op.f("group_memberships_student_enrollment_id_fkey"),
        "group_memberships",
        type_="foreignkey"
    )

    # Create referenced unique constraints first
    op.create_unique_constraint(
        "uq_enrollment_id_cohort",
        "student_enrollments",
        ["id", "academic_cohort_id"]
    )

    op.create_unique_constraint(
        "uq_group_id_cohort",
        "teaching_groups",
        ["id", "academic_cohort_id"]
    )

    # Create composite foreign keys
    op.create_foreign_key(
        "fk_group_memberships_enrollment_cohort",
        "group_memberships",
        "student_enrollments",
        ["student_enrollment_id", "academic_cohort_id"],
        ["id", "academic_cohort_id"],
        ondelete="CASCADE"
    )

    op.create_foreign_key(
        "fk_group_memberships_group_cohort",
        "group_memberships",
        "teaching_groups",
        ["teaching_group_id", "academic_cohort_id"],
        ["id", "academic_cohort_id"],
        ondelete="CASCADE"
    )

    # 5. Room allocation students
    op.add_column(
        "room_allocation_students",
        sa.Column("component_id", sa.Integer(), nullable=False)
    )

    op.create_unique_constraint(
        "uq_component_student_room",
        "room_allocation_students",
        ["component_id", "student_id"]
    )

    # Create referenced unique constraint first
    op.create_unique_constraint(
        "uq_room_allocation_id_component",
        "room_allocations",
        ["id", "component_id"]
    )

    # Then create composite foreign key
    op.create_foreign_key(
        "fk_room_allocation_student_component",
        "room_allocation_students",
        "room_allocations",
        ["room_allocation_id", "component_id"],
        ["id", "component_id"],
        ondelete="CASCADE"
    )

    # 6. Warning acknowledgments
    op.add_column(
        "warning_acknowledgments",
        sa.Column(
            "is_valid",
            sa.Boolean(),
            nullable=False,
            server_default=sa.true()
        )
    )


def downgrade() -> None:

    # 1. Warning acknowledgments
    op.drop_column(
        "warning_acknowledgments",
        "is_valid"
    )

    # 2. Room allocation students
    op.drop_constraint(
        "fk_room_allocation_student_component",
        "room_allocation_students",
        type_="foreignkey"
    )

    op.drop_constraint(
        "uq_component_student_room",
        "room_allocation_students",
        type_="unique"
    )

    op.drop_column(
        "room_allocation_students",
        "component_id"
    )

    op.drop_constraint(
        "uq_room_allocation_id_component",
        "room_allocations",
        type_="unique"
    )

    # 3. Group memberships
    op.drop_constraint(
        "fk_group_memberships_enrollment_cohort",
        "group_memberships",
        type_="foreignkey"
    )

    op.drop_constraint(
        "fk_group_memberships_group_cohort",
        "group_memberships",
        type_="foreignkey"
    )

    op.create_foreign_key(
        op.f("group_memberships_student_enrollment_id_fkey"),
        "group_memberships",
        "student_enrollments",
        ["student_enrollment_id"],
        ["id"],
        ondelete="CASCADE"
    )

    op.create_foreign_key(
        op.f("group_memberships_teaching_group_id_fkey"),
        "group_memberships",
        "teaching_groups",
        ["teaching_group_id"],
        ["id"],
        ondelete="CASCADE"
    )

    op.drop_constraint(
        "uq_enrollment_id_cohort",
        "student_enrollments",
        type_="unique"
    )

    op.drop_constraint(
        "uq_group_id_cohort",
        "teaching_groups",
        type_="unique"
    )

    op.drop_column(
        "group_memberships",
        "academic_cohort_id"
    )

    # 4. Examination targets
    op.drop_constraint(
        "fk_examination_targets_specialization",
        "examination_targets",
        type_="foreignkey"
    )

    op.drop_constraint(
        "fk_examination_targets_student",
        "examination_targets",
        type_="foreignkey"
    )

    op.drop_constraint(
        "fk_examination_targets_group",
        "examination_targets",
        type_="foreignkey"
    )

    op.drop_constraint(
        "fk_examination_targets_cohort",
        "examination_targets",
        type_="foreignkey"
    )

    op.create_foreign_key(
        op.f("examination_targets_student_id_fkey"),
        "examination_targets",
        "students",
        ["student_id"],
        ["id"]
    )

    op.create_foreign_key(
        op.f("examination_targets_teaching_group_id_fkey"),
        "examination_targets",
        "teaching_groups",
        ["teaching_group_id"],
        ["id"]
    )

    op.create_foreign_key(
        op.f("examination_targets_academic_cohort_id_fkey"),
        "examination_targets",
        "academic_cohorts",
        ["academic_cohort_id"],
        ["id"]
    )

    op.drop_index(
        "uq_target_component_student",
        table_name="examination_targets",
        postgresql_where=sa.text(
            "student_id IS NOT NULL"
        )
    )

    op.drop_index(
        "uq_target_component_specialization",
        table_name="examination_targets",
        postgresql_where=sa.text(
            "specialization_id IS NOT NULL"
        )
    )

    op.drop_index(
        "uq_target_component_group",
        table_name="examination_targets",
        postgresql_where=sa.text(
            "teaching_group_id IS NOT NULL"
        )
    )

    op.drop_index(
        "uq_target_component_cohort",
        table_name="examination_targets",
        postgresql_where=sa.text(
            "academic_cohort_id IS NOT NULL"
        )
    )

    op.drop_column(
        "examination_targets",
        "specialization_id"
    )

    # 5. Restore responsible_teacher_id
    op.add_column(
        "examinations",
        sa.Column(
            "responsible_teacher_id",
            sa.INTEGER(),
            autoincrement=False,
            nullable=True
        )
    )

    op.create_foreign_key(
        op.f("examinations_responsible_teacher_id_fkey"),
        "examinations",
        "teachers",
        ["responsible_teacher_id"],
        ["id"]
    )

    # 6. Remove examination organizers
    op.drop_table(
        "examination_organizers"
    )

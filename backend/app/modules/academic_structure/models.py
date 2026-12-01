
from sqlalchemy import CheckConstraint, Integer, String, Date, Boolean
from sqlalchemy.orm import Mapped, mapped_column
from datetime import date
from app.database.base import Base


class AcademicYear(Base):
    __tablename__ = "academic_years"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True
    )

    name: Mapped[str] = mapped_column(
        String(20),
        unique=True,
        nullable=False
    )

    start_date: Mapped[date] = mapped_column(
    Date,
    nullable=False
     )
    end_date: Mapped[date] = mapped_column(
        Date,
        nullable=False
    )

    is_active: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False
    )
    __table_args__ = (
        CheckConstraint(
            "start_date <= end_date",
            name="ck_academic_year_dates"
        ),
    )


class Specialization(Base):
    __tablename__ = "specializations"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True
    )

    code: Mapped[str] = mapped_column(
        String(50),
        unique=True,
        nullable=False
    )

    name: Mapped[str] = mapped_column(
        String(150),
        unique=True,
        nullable=False
    )

    description: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True
    )

from sqlalchemy import (
    ForeignKey,
    ForeignKeyConstraint,
    UniqueConstraint
)


class AcademicCohort(Base):
    __tablename__ = "academic_cohorts"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True
    )

    name: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    academic_year_id: Mapped[int] = mapped_column(
        ForeignKey("academic_years.id"),
        nullable=False
    )
    
    specialization_id: Mapped[int] = mapped_column(
        ForeignKey("specializations.id"),
        nullable=False
    )

    __table_args__ = (
        UniqueConstraint(
            "id", "academic_year_id",
            name="uq_cohort_id_year"
        ),
        UniqueConstraint(
            "name", "academic_year_id", "specialization_id",
            name="uq_cohort_name_year_specialization"
        ),
    )


class StudentEnrollment(Base):
    __tablename__ = "student_enrollments" 

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True
    )

    student_id: Mapped[int] = mapped_column(
        ForeignKey("students.id", ondelete="CASCADE"),
        nullable=False
    )

    academic_cohort_id: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )

    academic_year_id: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )

    __table_args__ = (
        ForeignKeyConstraint(
            ["academic_cohort_id", "academic_year_id"],
            ["academic_cohorts.id", "academic_cohorts.academic_year_id"]
        ),
        UniqueConstraint(
            "student_id", "academic_year_id",
            name="uq_student_academic_year"
        ),
        UniqueConstraint(
            "id", "academic_cohort_id",
            name="uq_enrollment_id_cohort"
        ),
    )




class TeachingGroup(Base):
    __tablename__ = "teaching_groups"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True
    )

    name: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    group_type: Mapped[str] = mapped_column(
        String(2),
        nullable=False
    )

    academic_cohort_id: Mapped[int] = mapped_column(
        ForeignKey("academic_cohorts.id", ondelete="CASCADE"),
        nullable=False
    )

    __table_args__ = (
        UniqueConstraint(
            "name", "academic_cohort_id",
            name="uq_teaching_group_name_cohort"
        ),
        CheckConstraint(
            "group_type IN ('TD', 'TP')",
            name="ck_teaching_group_type"
        ),
        UniqueConstraint(
            "id", "academic_cohort_id",
            name="uq_group_id_cohort"
         ),
    )

class GroupMembership(Base):
    __tablename__ = "group_memberships"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True
    )

    student_enrollment_id: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )

    teaching_group_id: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )

    academic_cohort_id: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )

    __table_args__ = (
        ForeignKeyConstraint(
            ["student_enrollment_id", "academic_cohort_id"],
            ["student_enrollments.id", "student_enrollments.academic_cohort_id"],
            ondelete="CASCADE"
        ),
        ForeignKeyConstraint(
            ["teaching_group_id", "academic_cohort_id"],
            ["teaching_groups.id", "teaching_groups.academic_cohort_id"],
            ondelete="CASCADE"
        ),
        UniqueConstraint(
            "student_enrollment_id", "teaching_group_id",
            name="uq_enrollment_teaching_group"
        ),
    )

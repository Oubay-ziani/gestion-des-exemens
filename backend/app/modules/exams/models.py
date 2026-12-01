

from datetime import datetime

from sqlalchemy import (
    Integer, String, ForeignKey, DateTime, Text,
    UniqueConstraint, CheckConstraint, Index, text
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class ExaminationSession(Base):
    __tablename__ = "examination_sessions"

    id: Mapped[int] = mapped_column(
        Integer, primary_key=True
    )

    name: Mapped[str] = mapped_column(
        String(150), nullable=False
    )

    start_date: Mapped[datetime] = mapped_column(
        DateTime, nullable=False
    )

    end_date: Mapped[datetime] = mapped_column(
        DateTime, nullable=False
    )

    __table_args__ = (
        CheckConstraint(
            "start_date <= end_date",
            name="ck_examination_session_dates"
        ),
    )


class Examination(Base):
    __tablename__ = "examinations"

    id: Mapped[int] = mapped_column(
        Integer, primary_key=True
    )

    session_id: Mapped[int] = mapped_column(
        ForeignKey("examination_sessions.id"),
        nullable=False
    )

    subject_id: Mapped[int] = mapped_column(
        ForeignKey("subjects.id"),
        nullable=False
    )

    status: Mapped[str] = mapped_column(
        String(30), default="active", nullable=False
    )


class ExaminationOrganizer(Base):
    __tablename__ = "examination_organizers"

    id: Mapped[int] = mapped_column(
        Integer, primary_key=True
    )

    examination_id: Mapped[int] = mapped_column(
        ForeignKey("examinations.id", ondelete="CASCADE"),
        nullable=False
    )

    teacher_id: Mapped[int] = mapped_column(
        ForeignKey("teachers.id", ondelete="RESTRICT"),
        nullable=False
    )

    __table_args__ = (
        UniqueConstraint(
            "examination_id", "teacher_id",
            name="uq_examination_organizer"
        ),
    )


class ExaminationComponent(Base):
    __tablename__ = "examination_components"

    id: Mapped[int] = mapped_column(
        Integer, primary_key=True
    )

    examination_id: Mapped[int] = mapped_column(
        ForeignKey("examinations.id", ondelete="CASCADE"),
        nullable=False
    )

    component_type: Mapped[str] = mapped_column(
        String(30), nullable=False
    )

    start_time: Mapped[datetime] = mapped_column(
        DateTime, nullable=False
    )

    duration_minutes: Mapped[int] = mapped_column(
        Integer, nullable=False
    )

    instructions: Mapped[str | None] = mapped_column(
        Text, nullable=True
    )

    __table_args__ = (
        CheckConstraint(
            "duration_minutes > 0",
            name="ck_component_duration"
        ),
    )


class ExaminationTarget(Base):
    __tablename__ = "examination_targets"

    id: Mapped[int] = mapped_column(
        Integer, primary_key=True
    )

    component_id: Mapped[int] = mapped_column(
        ForeignKey("examination_components.id", ondelete="CASCADE"),
        nullable=False
    )

    academic_cohort_id: Mapped[int | None] = mapped_column(
        ForeignKey("academic_cohorts.id", ondelete="CASCADE"),
        nullable=True
    )

    teaching_group_id: Mapped[int | None] = mapped_column(
        ForeignKey("teaching_groups.id", ondelete="CASCADE"),
        nullable=True
    )

    specialization_id: Mapped[int | None] = mapped_column(
        ForeignKey("specializations.id", ondelete="CASCADE"),
        nullable=True
    )

    student_id: Mapped[int | None] = mapped_column(
        ForeignKey("students.id", ondelete="CASCADE"),
        nullable=True
    )

    __table_args__ = (
        CheckConstraint(
            "num_nonnulls(academic_cohort_id, teaching_group_id, "
            "specialization_id, student_id) = 1",
            name="ck_examination_target_exactly_one"
        ),

        Index(
            "uq_target_component_cohort",
            "component_id", "academic_cohort_id",
            unique=True,
            postgresql_where=text("academic_cohort_id IS NOT NULL")
        ),

        Index(
            "uq_target_component_group",
            "component_id", "teaching_group_id",
            unique=True,
            postgresql_where=text("teaching_group_id IS NOT NULL")
        ),

        Index(
            "uq_target_component_specialization",
            "component_id", "specialization_id",
            unique=True,
            postgresql_where=text("specialization_id IS NOT NULL")
        ),

        Index(
            "uq_target_component_student",
            "component_id", "student_id",
            unique=True,
            postgresql_where=text("student_id IS NOT NULL")
        ),
    )

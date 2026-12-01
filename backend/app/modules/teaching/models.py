
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base
from sqlalchemy import (
    Integer, String, ForeignKey,
    UniqueConstraint, CheckConstraint
)


class Subject(Base):
    __tablename__ = "subjects"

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
        nullable=False
    )

    description: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True
    )


class SubjectTeacher(Base):
    __tablename__ = "subject_teachers"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True
    )

    subject_id: Mapped[int] = mapped_column(
        ForeignKey("subjects.id", ondelete="CASCADE"),
        nullable=False
    )

    teacher_id: Mapped[int] = mapped_column(
        ForeignKey("teachers.id", ondelete="CASCADE"),
        nullable=False
    )

    teaching_type: Mapped[str | None] = mapped_column(
        String(20),
        nullable=True
    )

    __table_args__ = (
        UniqueConstraint(
            "subject_id", "teacher_id",
            name="uq_subject_teacher"
        ),
        CheckConstraint(
            "teaching_type IN ('Cours', 'TD', 'TP') OR teaching_type IS NULL",
            name="ck_subject_teacher_teaching_type"
        ),
    )


class SubjectOffering(Base):
    __tablename__ = "subject_offerings"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True
    )

    subject_id: Mapped[int] = mapped_column(
        ForeignKey("subjects.id", ondelete="CASCADE"),
        nullable=False
    )

    academic_cohort_id: Mapped[int] = mapped_column(
        ForeignKey("academic_cohorts.id", ondelete="CASCADE"),
        nullable=False
    )

    __table_args__ = (
        UniqueConstraint(
            "subject_id", "academic_cohort_id",
            name="uq_subject_cohort"
        ),
    )



from datetime import datetime

from sqlalchemy import (
    Integer,
    DateTime,
    JSON,
    ForeignKey,
    String,
    Text,
    UniqueConstraint,
    CheckConstraint,
    func
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class ScheduleVersion(Base):
    __tablename__ = "schedule_versions"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True
    )

    session_id: Mapped[int] = mapped_column(
        ForeignKey("examination_sessions.id", ondelete="RESTRICT"),
        nullable=False
    )

    version_number: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )

    published_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    published_by_user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False
    )

    snapshot_data: Mapped[dict] = mapped_column(
        JSON,
        nullable=False
    )

    __table_args__ = (
        UniqueConstraint(
            "session_id",
            "version_number",
            name="uq_session_version"
        ),
        CheckConstraint(
            "version_number > 0",
            name="ck_schedule_version_positive"
        ),
    )


class ScheduleChange(Base):
    __tablename__ = "schedule_changes"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True
    )

    session_id: Mapped[int] = mapped_column(
        ForeignKey("examination_sessions.id", ondelete="RESTRICT"),
        nullable=False
    )

    schedule_version_id: Mapped[int | None] = mapped_column(
        ForeignKey("schedule_versions.id", ondelete="RESTRICT"),
        nullable=True
    )

    changed_by_user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False
    )

    change_type: Mapped[str] = mapped_column(
        String(50),
        nullable=False
    )

    description: Mapped[str] = mapped_column(
        Text,
        nullable=False
    )

    changed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )


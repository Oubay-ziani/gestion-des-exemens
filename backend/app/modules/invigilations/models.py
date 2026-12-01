
from sqlalchemy import Integer, ForeignKey, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column
from app.database.base import Base


class InvigilationAssignment(Base):
    __tablename__ = "invigilation_assignments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)

    room_allocation_id: Mapped[int] = mapped_column(
        ForeignKey("room_allocations.id", ondelete="CASCADE"),
        nullable=False
    )

    teacher_id: Mapped[int] = mapped_column(
        ForeignKey("teachers.id", ondelete="RESTRICT"),
        nullable=False
    )

    __table_args__ = (
        UniqueConstraint(
            "room_allocation_id",
            "teacher_id",
            name="uq_room_allocation_teacher"
        ),
    )

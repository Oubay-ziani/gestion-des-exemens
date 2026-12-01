
from sqlalchemy import (
    Integer, String, ForeignKey, Boolean,
    UniqueConstraint, CheckConstraint, ForeignKeyConstraint
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base

class RoomType(Base):
    __tablename__ = "room_types"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)

    name: Mapped[str] = mapped_column(
        String(100), unique=True, nullable=False
    )

    description: Mapped[str | None] = mapped_column(
        String(255), nullable=True
    )


class Equipment(Base):
    __tablename__ = "equipment"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)

    name: Mapped[str] = mapped_column(
        String(100), unique=True, nullable=False
    )

    description: Mapped[str | None] = mapped_column(
        String(255), nullable=True
    )


class Room(Base):
    __tablename__ = "rooms"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)

    code: Mapped[str] = mapped_column(
        String(50), unique=True, nullable=False
    )

    name: Mapped[str] = mapped_column(
        String(150), nullable=False
    )

    theoretical_capacity: Mapped[int] = mapped_column(
        Integer, nullable=False
    )

    exam_capacity: Mapped[int] = mapped_column(
        Integer, nullable=False
    )

    room_type_id: Mapped[int] = mapped_column(
        ForeignKey("room_types.id"), nullable=False
    )

    is_active: Mapped[bool] = mapped_column(
        Boolean, default=True, nullable=False
    )
    __table_args__ = (
        CheckConstraint(
            "theoretical_capacity >= 0",
            name="ck_room_theoretical_capacity"
        ),
        CheckConstraint(
            "exam_capacity >= 0 AND exam_capacity <= theoretical_capacity",
            name="ck_room_exam_capacity"
        ),
    )


class RoomEquipment(Base):
    __tablename__ = "room_equipments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)

    room_id: Mapped[int] = mapped_column(
        ForeignKey("rooms.id", ondelete="CASCADE"),
        nullable=False
    )

    equipment_id: Mapped[int] = mapped_column(
        ForeignKey("equipment.id", ondelete="CASCADE"),
        nullable=False
    )

    quantity: Mapped[int] = mapped_column(
        Integer, default=1, nullable=False
    )

    __table_args__ = (
        UniqueConstraint(
            "room_id", "equipment_id",
            name="uq_room_equipment"
        ),
        CheckConstraint(
            "quantity > 0",
            name="ck_room_equipment_quantity"
        ),
    )




class RoomAllocation(Base):
    __tablename__ = "room_allocations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)

    component_id: Mapped[int] = mapped_column(
        ForeignKey("examination_components.id", ondelete="CASCADE"),
        nullable=False
    )

    room_id: Mapped[int] = mapped_column(
        ForeignKey("rooms.id", ondelete="RESTRICT"),
        nullable=False
    )

    student_count: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )

    __table_args__ = (
        UniqueConstraint(
            "component_id", "room_id",
            name="uq_component_room"
        ),
        UniqueConstraint(
            "id", "component_id",
            name="uq_room_allocation_id_component"
        ),
        CheckConstraint(
            "student_count >= 0",
            name="ck_room_allocation_student_count"
        ),
    )


class RoomAllocationStudent(Base):
    __tablename__ = "room_allocation_students"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)

    room_allocation_id: Mapped[int] = mapped_column(
    Integer,
    nullable=False
    )
    component_id: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )

    student_id: Mapped[int] = mapped_column(
        ForeignKey("students.id", ondelete="RESTRICT"),
        nullable=False
    )

    __table_args__ = (
        UniqueConstraint(
            "room_allocation_id",
            "student_id",
            name="uq_room_allocation_student"
        ),
        UniqueConstraint(
            "component_id",
            "student_id",
            name="uq_component_student_room"
        ),
        ForeignKeyConstraint(
            ["room_allocation_id", "component_id"],
            ["room_allocations.id", "room_allocations.component_id"],
            ondelete="CASCADE",
            name="fk_room_allocation_student_component"
        ),
    )

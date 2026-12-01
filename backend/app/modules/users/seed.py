
from sqlalchemy.orm import Session

from app.modules.users.roles import Role, UserRole
from app.modules.users.models import User


def seed_roles(db: Session) -> None:

    roles = [
        {
            "name": "Admin",
            "description": "System administrator"
        },
        {
            "name": "Examination Manager",
            "description": "Manages examination operations"
        },
        {
            "name": "Teacher",
            "description": "Academic teacher"
        },
        {
            "name": "Student",
            "description": "Enrolled student"
        },
        {
             "name": "Chef de département",
            "description": "Reviews, approves and publishes examination schedules"
        },
        
    ]

    for role_data in roles:
        existing_role = db.query(Role).filter(
            Role.name == role_data["name"]
        ).first()

        if existing_role is None:
            db.add(Role(**role_data))

    db.commit()



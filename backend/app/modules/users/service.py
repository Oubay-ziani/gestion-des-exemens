
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.modules.users.models import User
from app.modules.users.roles import Role, UserRole


# Custom exceptions

class UserNotFoundError(ValueError):
    pass


class RoleNotFoundError(ValueError):
    pass


class RoleAlreadyAssignedError(ValueError):
    pass


class RoleNotAssignedError(ValueError):
    pass


class SelfRoleManagementError(ValueError):
    pass


class LastAdminError(ValueError):
    pass


# Assign a role to a user

def assign_role(
    db: Session,
    user_id: int,
    role_name: str,
    performed_by_user_id: int
) -> None:

    if user_id == performed_by_user_id:
        raise SelfRoleManagementError(
            "You cannot modify your own roles"
        )

    user = db.query(User).filter(
        User.id == user_id
    ).first()

    if user is None:
        raise UserNotFoundError("User not found")

    role = db.query(Role).filter(
        Role.name == role_name
    ).first()

    if role is None:
        raise RoleNotFoundError("Role not found")

    existing_assignment = db.query(UserRole).filter(
        UserRole.user_id == user_id,
        UserRole.role_id == role.id
    ).first()

    if existing_assignment is not None:
        raise RoleAlreadyAssignedError(
            "User already has this role"
        )

    try:
        db.add(
            UserRole(
                user_id=user_id,
                role_id=role.id
            )
        )

        db.commit()

    except IntegrityError:
        db.rollback()
        raise RoleAlreadyAssignedError(
            "User already has this role"
        )

    except SQLAlchemyError:
        db.rollback()
        raise


# Remove a role from a user

def remove_role(
    db: Session,
    user_id: int,
    role_name: str,
    performed_by_user_id: int
) -> None:

    if user_id == performed_by_user_id:
        raise SelfRoleManagementError(
            "You cannot modify your own roles"
        )

    user = db.query(User).filter(
        User.id == user_id
    ).first()

    if user is None:
        raise UserNotFoundError("User not found")

    try:
        # Lock the role row to serialize role removals.
        # This prevents concurrent requests from removing
        # the last active Admin.

        role = db.query(Role).filter(
            Role.name == role_name
        ).with_for_update().first()

        if role is None:
            raise RoleNotFoundError("Role not found")

        assignment = db.query(UserRole).filter(
            UserRole.user_id == user_id,
            UserRole.role_id == role.id
        ).first()

        if assignment is None:
            raise RoleNotAssignedError(
                "User does not have this role"
            )

        if role.name == "Admin" and user.is_active:

            active_admin_count = db.query(User.id).join(
                UserRole,
                UserRole.user_id == User.id
            ).filter(
                UserRole.role_id == role.id,
                User.is_active.is_(True)
            ).count()

            if active_admin_count <= 1:
                raise LastAdminError(
                    "Cannot remove the last active Admin"
                )

        db.delete(assignment)
        db.commit()

    except (RoleNotFoundError, RoleNotAssignedError, LastAdminError):
        db.rollback()
        raise

    except SQLAlchemyError:
        db.rollback()
        raise


# Get all roles assigned to a user

def get_user_roles(
    db: Session,
    user_id: int
) -> list[str]:

    user = db.query(User).filter(
        User.id == user_id
    ).first()

    if user is None:
        raise UserNotFoundError("User not found")

    roles = db.query(Role.name).join(
        UserRole,
        UserRole.role_id == Role.id
    ).filter(
        UserRole.user_id == user_id
    ).all()

    return [role[0] for role in roles]


# Assign a role during registration

def assign_role_during_registration(
    db: Session,
    user_id: int,
    role_name: str
) -> None:

    role = db.query(Role).filter(
        Role.name == role_name
    ).first()

    if role is None:
        raise RoleNotFoundError("Role not found")

    db.add(
        UserRole(
            user_id=user_id,
            role_id=role.id
        )
    )

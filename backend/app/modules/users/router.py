
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.modules.auth.dependencies import require_roles
from app.modules.users import service
from app.modules.users.schemas import (
    AssignRoleRequest,
    UserRolesResponse
)


router = APIRouter(
    prefix="/users",
    tags=["Users"]
)


def handle_service_error(error: ValueError) -> None:

    if isinstance(error, (
        service.UserNotFoundError,
        service.RoleNotFoundError
    )):
        status_code = status.HTTP_404_NOT_FOUND

    elif isinstance(error, (
        service.RoleAlreadyAssignedError,
        service.RoleNotAssignedError,
        service.SelfRoleManagementError,
        service.LastAdminError
    )):
        status_code = status.HTTP_409_CONFLICT

    else:
        status_code = status.HTTP_400_BAD_REQUEST

    raise HTTPException(
        status_code=status_code,
        detail=str(error)
    )


# Assign a role

@router.post(
    "/{user_id}/roles",
    status_code=status.HTTP_201_CREATED
)
def add_user_role(
    user_id: int,
    data: AssignRoleRequest,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):

    try:
        service.assign_role(
            db=db,
            user_id=user_id,
            role_name=data.role_name,
            performed_by_user_id=current_user.id
        )

        return {
            "message": "Role assigned successfully"
        }

    except ValueError as e:
        handle_service_error(e)


# Remove a role

@router.delete(
    "/{user_id}/roles/{role_name}",
    status_code=status.HTTP_200_OK
)
def delete_user_role(
    user_id: int,
    role_name: str,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):

    try:
        service.remove_role(
            db=db,
            user_id=user_id,
            role_name=role_name,
            performed_by_user_id=current_user.id
        )

        return {
            "message": "Role removed successfully"
        }

    except ValueError as e:
        handle_service_error(e)


# Get user roles

@router.get(
    "/{user_id}/roles",
    response_model=UserRolesResponse
)
def read_user_roles(
    user_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):

    try:
        roles = service.get_user_roles(
            db=db,
            user_id=user_id
        )

        return UserRolesResponse(
            user_id=user_id,
            roles=roles
        )

    except ValueError as e:
        handle_service_error(e)

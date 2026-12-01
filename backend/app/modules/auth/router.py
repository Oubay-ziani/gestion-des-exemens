
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.session import get_db

from app.modules.auth.schemas import (
    LoginRequest,
    RefreshRequest,
    TokenResponse,
    CurrentUserResponse,
    StudentRegisterRequest,
    TeacherRegisterRequest
)

from app.modules.auth.service import (
    authenticate_user,
    login_user,
    refresh_tokens,
    logout_user,
    register_student,
    register_teacher,
    RegistrationCodeError,
    AccountAlreadyExistsError,
    RegistrationAlreadyCompletedError,
    RegistrationError
)

from app.modules.auth.dependencies import (
    require_roles,
    get_current_user
)

from app.modules.users.roles import Role, UserRole
from app.modules.users.models import User


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


@router.post("/login", response_model=TokenResponse)
def login(
    data: LoginRequest,
    db: Session = Depends(get_db)
):
    user = authenticate_user(
        db=db,
        username_or_email=data.username_or_email,
        password=data.password
    )

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username/email or password"
        )

    try:
        return login_user(db=db, user=user)

    except Exception:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Login could not be completed"
        )


@router.post("/refresh", response_model=TokenResponse)
def refresh(
    data: RefreshRequest,
    db: Session = Depends(get_db)
):
    try:
        return refresh_tokens(
            db=db,
            refresh_token=data.refresh_token
        )

    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token"
        )


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    data: RefreshRequest,
    db: Session = Depends(get_db)
):
    try:
        logout_user(
            db=db,
            refresh_token=data.refresh_token
        )

    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token"
        )


@router.get("/test-chef")
def test_chef_permission(
    current_user: User = Depends(
        require_roles("Chef de département")
    )
):
    return {
        "message": "Access granted",
        "username": current_user.username,
        "role": "Chef de département"
    }


@router.get("/me", response_model=CurrentUserResponse)
def get_me(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    roles = db.query(Role.name).join(
        UserRole,
        UserRole.role_id == Role.id
    ).filter(
        UserRole.user_id == current_user.id
    ).all()

    return {
        "id": current_user.id,
        "username": current_user.username,
        "email": current_user.email,
        "is_active": current_user.is_active,
        "roles": [role[0] for role in roles]
    }


@router.post(
    "/register/student",
    status_code=status.HTTP_201_CREATED
)
def register_student_account(
    data: StudentRegisterRequest,
    db: Session = Depends(get_db)
):
    try:
        register_student(
            db=db,
            student_number=data.student_number,
            registration_code=data.registration_code,
            username=data.username,
            email=data.email,
            password=data.password
        )

        return {
            "message": "Student account created successfully"
        }

    except RegistrationCodeError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid registration information"
        )

    except RegistrationAlreadyCompletedError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Registration already completed"
        )

    except AccountAlreadyExistsError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Username or email already exists"
        )

    except RegistrationError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Registration could not be completed"
        )


@router.post(
    "/register/teacher",
    status_code=status.HTTP_201_CREATED
)
def register_teacher_account(
    data: TeacherRegisterRequest,
    db: Session = Depends(get_db)
):
    try:
        register_teacher(
            db=db,
            employee_number=data.employee_number,
            registration_code=data.registration_code,
            username=data.username,
            email=data.email,
            password=data.password
        )

        return {
            "message": "Teacher account created successfully"
        }

    except RegistrationCodeError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid registration information"
        )

    except RegistrationAlreadyCompletedError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Registration already completed"
        )

    except AccountAlreadyExistsError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Username or email already exists"
        )

    except RegistrationError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Registration could not be completed"
        )

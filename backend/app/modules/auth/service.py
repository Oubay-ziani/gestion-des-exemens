
from datetime import datetime, timezone

from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.modules.users.models import User
from app.modules.users import service as users_service

from app.modules.students.models import Student
from app.modules.teachers.models import Teacher

from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_token
)

from app.modules.auth.models import RefreshTokenSession


class RegistrationError(ValueError):
    pass


class RegistrationCodeError(RegistrationError):
    pass


class AccountAlreadyExistsError(RegistrationError):
    pass


class RegistrationAlreadyCompletedError(RegistrationError):
    pass


def create_refresh_session(
    db: Session,
    user_id: int,
    jti: str,
    expires_at: datetime
) -> RefreshTokenSession:

    session = RefreshTokenSession(
        user_id=user_id,
        jti=jti,
        expires_at=expires_at,
        created_at=datetime.now(timezone.utc)
    )

    db.add(session)

    return session


def get_active_refresh_session(
    db: Session,
    user_id: int,
    jti: str
) -> RefreshTokenSession | None:

    session = db.query(RefreshTokenSession).filter(
        RefreshTokenSession.user_id == user_id,
        RefreshTokenSession.jti == jti,
        RefreshTokenSession.revoked_at.is_(None),
        RefreshTokenSession.expires_at > datetime.now(timezone.utc)
    ).first()

    return session


def revoke_refresh_session(
    db: Session,
    session: RefreshTokenSession
) -> None:

    session.revoked_at = datetime.now(timezone.utc)


def authenticate_user(
    db: Session,
    username_or_email: str,
    password: str
) -> User | None:

    user = db.query(User).filter(
        (User.username == username_or_email) |
        (User.email == username_or_email)
    ).first()

    if user is None or not user.is_active:
        return None

    if not verify_password(password, user.hashed_password):
        return None

    return user


def login_user(
    db: Session,
    user: User
) -> dict:

    try:
        access_token = create_access_token(user.id)

        refresh_token, jti, expires_at = create_refresh_token(user.id)

        create_refresh_session(
            db=db,
            user_id=user.id,
            jti=jti,
            expires_at=expires_at
        )

        db.commit()

        return {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer"
        }

    except Exception:
        db.rollback()
        raise


def refresh_tokens(
    db: Session,
    refresh_token: str
) -> dict:

    payload = decode_token(refresh_token, "refresh")

    user_id = int(payload["sub"])
    jti = payload.get("jti")

    if not jti:
        raise ValueError("Invalid refresh token")

    old_session = get_active_refresh_session(
        db=db,
        user_id=user_id,
        jti=jti
    )

    if old_session is None:
        raise ValueError("Refresh token is invalid or revoked")

    user = db.query(User).filter(
        User.id == user_id,
        User.is_active.is_(True)
    ).first()

    if user is None:
        raise ValueError("User not found or inactive")

    try:
        revoke_refresh_session(db, old_session)

        access_token = create_access_token(user_id)

        new_refresh_token, new_jti, expires_at = create_refresh_token(user_id)

        create_refresh_session(
            db=db,
            user_id=user_id,
            jti=new_jti,
            expires_at=expires_at
        )

        db.commit()

    except Exception:
        db.rollback()
        raise

    return {
        "access_token": access_token,
        "refresh_token": new_refresh_token,
        "token_type": "bearer"
    }


def logout_user(
    db: Session,
    refresh_token: str
) -> None:

    payload = decode_token(refresh_token, "refresh")

    user_id = int(payload["sub"])
    jti = payload.get("jti")

    if not jti:
        raise ValueError("Invalid refresh token")

    active_session = get_active_refresh_session(
        db=db,
        user_id=user_id,
        jti=jti
    )

    if active_session is None:
        raise ValueError("Refresh token is invalid or revoked")

    try:
        revoke_refresh_session(db, active_session)
        db.commit()

    except Exception:
        db.rollback()
        raise


def _complete_registration(
    db: Session,
    person,
    registration_code: str,
    username: str,
    email: str,
    password: str,
    role_name: str
) -> User:

    if person.user_id is not None:
        raise RegistrationAlreadyCompletedError(
            "Registration already completed"
        )

    if not person.registration_code_hash:
        raise RegistrationCodeError(
            "Registration code is invalid"
        )

    if not verify_password(
        registration_code,
        person.registration_code_hash
    ):
        raise RegistrationCodeError(
            "Registration code is invalid"
        )

    existing_user = db.query(User).filter(
        (User.username == username) |
        (User.email == email)
    ).first()

    if existing_user is not None:
        raise AccountAlreadyExistsError(
            "Username or email already exists"
        )

    try:
        user = User(
            username=username,
            email=email,
            hashed_password=hash_password(password),
            is_active=True
        )

        db.add(user)
        db.flush()

        person.user_id = user.id
        person.registration_code_hash = None

        users_service.assign_role_during_registration(
            db=db,
            user_id=user.id,
            role_name=role_name
        )

        db.commit()
        db.refresh(user)

        return user

    except IntegrityError:
        db.rollback()
        raise RegistrationError(
            "Registration could not be completed"
        )

    except Exception:
        db.rollback()
        raise


def register_student(
    db: Session,
    student_number: str,
    registration_code: str,
    username: str,
    email: str,
    password: str
) -> User:

    try:
        student = db.query(Student).filter(
            Student.student_number == student_number
        ).with_for_update().first()

        if student is None:
            raise RegistrationCodeError(
                "Invalid registration information"
            )

        return _complete_registration(
            db=db,
            person=student,
            registration_code=registration_code,
            username=username,
            email=email,
            password=password,
            role_name="Student"
        )

    except Exception:
        db.rollback()
        raise


def register_teacher(
    db: Session,
    employee_number: str,
    registration_code: str,
    username: str,
    email: str,
    password: str
) -> User:

    try:
        teacher = db.query(Teacher).filter(
            Teacher.employee_number == employee_number
        ).with_for_update().first()

        if teacher is None:
            raise RegistrationCodeError(
                "Invalid registration information"
            )

        return _complete_registration(
            db=db,
            person=teacher,
            registration_code=registration_code,
            username=username,
            email=email,
            password=password,
            role_name="Teacher"
        )

    except Exception:
        db.rollback()
        raise

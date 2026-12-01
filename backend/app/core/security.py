


from datetime import datetime, timedelta, timezone
import uuid

import jwt
from jwt.exceptions import InvalidTokenError
from pwdlib import PasswordHash

from app.core.config import settings


# Password Hashing

password_hash = PasswordHash.recommended()


def hash_password(password: str) -> str:
    return password_hash.hash(password)


def verify_password(
    plain_password: str,
    hashed_password: str
) -> bool:

    return password_hash.verify(
        plain_password,
        hashed_password
    )


# JWT Access Token Creation

def create_access_token(user_id: int) -> str:

    expire = datetime.now(timezone.utc) + timedelta(
        minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(user_id),
        "exp": expire,
        "iat": datetime.now(timezone.utc),
        "type": "access"
    }

    return jwt.encode(
        payload,
        settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM
    )


# JWT Refresh Token Creation

def create_refresh_token(
    user_id: int
) -> tuple[str, str, datetime]:

    expire = datetime.now(timezone.utc) + timedelta(
        days=settings.REFRESH_TOKEN_EXPIRE_DAYS
    )

    jti = str(uuid.uuid4())

    payload = {
        "sub": str(user_id),
        "exp": expire,
        "iat": datetime.now(timezone.utc),
        "type": "refresh",
        "jti": jti
    }

    token = jwt.encode(
        payload,
        settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM
    )

    return token, jti, expire


# JWT Token Validation

def decode_token(
    token: str,
    expected_type: str
) -> dict:

    if expected_type not in ("access", "refresh"):
        raise ValueError("Invalid expected token type")

    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM]
        )

        user_id = payload.get("sub")
        token_type = payload.get("type")

        if user_id is None or token_type != expected_type:
            raise ValueError("Invalid token")

        user_id = int(user_id)

        if user_id <= 0:
            raise ValueError("Invalid user ID")

        if expected_type == "refresh":
            jti = payload.get("jti")

            if not isinstance(jti, str) or not jti:
                raise ValueError("Invalid refresh token")

        return payload

    except (InvalidTokenError, ValueError, TypeError):
        raise ValueError("Invalid or expired token")

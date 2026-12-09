
import os

from pwdlib import PasswordHash
import jwt

from datetime import datetime, timedelta, timezone

from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.student import Student
from app.models.teacher import Teacher


password_hash = PasswordHash.recommended()

SECRET_KEY = os.getenv("SECRET_KEY")

if not SECRET_KEY:
    raise RuntimeError("SECRET_KEY is missing from .env!")

ALGORITHM = "HS256"

bearer_scheme = HTTPBearer()


# Password hashing
def hash_password(password: str):
    return password_hash.hash(password)


# Password verification
def verify_password(plain_password: str, hashed_password: str):
    return password_hash.verify(plain_password, hashed_password)


# Create JWT access token
def create_access_token(data: dict):
    to_encode = data.copy()

    if "sub" in to_encode:
        to_encode["sub"] = str(to_encode["sub"])

    expire = datetime.now(timezone.utc) + timedelta(minutes=30)

    to_encode.update({"exp": expire})

    return jwt.encode(
        to_encode,
        SECRET_KEY,
        algorithm=ALGORITHM
    )


# Get authenticated user from JWT
def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db)
):
    credentials_exception = HTTPException(
        status_code=401,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"}
    )

    try:
        token = credentials.credentials

        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        user_id = payload.get("sub")
        role = payload.get("role", "STUDENT")

        if user_id is None:
            raise credentials_exception

        user_id = int(user_id)

    except (jwt.InvalidTokenError, ValueError):
        raise credentials_exception

    if role == "STUDENT":
        user = db.query(Student).filter(
            Student.student_id == user_id
        ).first()

    elif role == "TEACHER":
        user = db.query(Teacher).filter(
            Teacher.teacher_id == user_id
        ).first()

    else:
        raise credentials_exception

    if user is None or not user.is_active:
        raise credentials_exception

    return {
        "user": user,
        "role": role
    }


# Student-only authentication
def get_current_student(
    current=Depends(get_current_user)
):
    if current["role"] != "STUDENT":
        raise HTTPException(
            status_code=403,
            detail="Student access required"
        )

    return current["user"]


# Teacher-only authentication
def get_current_teacher(
    current=Depends(get_current_user)
):
    if current["role"] != "TEACHER":
        raise HTTPException(
            status_code=403,
            detail="Teacher access required"
        )

    return current["user"]

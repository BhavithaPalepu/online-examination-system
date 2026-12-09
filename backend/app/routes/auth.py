
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db

from app.schemas.student import StudentRegister, StudentLogin
from app.schemas.teacher import TeacherRegister

from app.crud.auth import (
    register_student,
    authenticate_student,
    register_teacher,
    authenticate_teacher
)

from app.security import create_access_token, get_current_user


router = APIRouter(prefix="/auth", tags=["Authentication"])


# STUDENT REGISTRATION
@router.post("/register")
def student_register(
    data: StudentRegister,
    db: Session = Depends(get_db)
):
    student = register_student(
        db,
        data.name,
        data.email,
        data.password,
        data.class_id,
        data.section_id
    )

    if student == "EMAIL_ALREADY_EXISTS":
        raise HTTPException(
            status_code=409,
            detail="Email already registered"
        )

    if student == "CLASS_NOT_FOUND":
        raise HTTPException(
            status_code=404,
            detail="Class not found or inactive"
        )

    if student == "SECTION_NOT_FOUND":
        raise HTTPException(
            status_code=400,
            detail="Section does not belong to the selected class or is inactive"
        )

    return {
        "message": "Student registered successfully",
        "student_id": student.student_id,
        "name": student.name,
        "email": student.email,
        "class_id": student.class_id,
        "section_id": student.section_id
    }


# TEACHER REGISTRATION
@router.post("/teacher/register")
def teacher_register(
    data: TeacherRegister,
    db: Session = Depends(get_db)
):
    teacher = register_teacher(
        db,
        data.name,
        data.email,
        data.password
    )

    if teacher == "EMAIL_ALREADY_EXISTS":
        raise HTTPException(
            status_code=409,
            detail="Email already registered"
        )

    return {
        "message": "Teacher registered successfully",
        "teacher_id": teacher.teacher_id,
        "name": teacher.name,
        "email": teacher.email
    }


# STUDENT LOGIN
@router.post("/login")
def student_login(
    data: StudentLogin,
    db: Session = Depends(get_db)
):
    student = authenticate_student(
        db,
        data.email,
        data.password
    )

    if student is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    access_token = create_access_token({
        "sub": str(student.student_id),
        "role": "STUDENT"
    })

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "student_id": student.student_id,
        "name": student.name,
        "role": "STUDENT"
    }


# TEACHER LOGIN
@router.post("/teacher/login")
def teacher_login(
    data: StudentLogin,
    db: Session = Depends(get_db)
):
    teacher = authenticate_teacher(
        db,
        data.email,
        data.password
    )

    if teacher is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    access_token = create_access_token({
        "sub": str(teacher.teacher_id),
        "role": "TEACHER"
    })

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "teacher_id": teacher.teacher_id,
        "name": teacher.name,
        "role": "TEACHER"
    }


# GET LOGGED-IN USER PROFILE
@router.get("/me")
def get_my_profile(
    current=Depends(get_current_user)
):
    user = current["user"]
    role = current["role"]

    if role == "STUDENT":
        return {
            "role": "STUDENT",
            "student_id": user.student_id,
            "name": user.name,
            "email": user.email
        }

    return {
        "role": "TEACHER",
        "teacher_id": user.teacher_id,
        "name": user.name,
        "email": user.email
    }

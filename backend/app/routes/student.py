from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from app.database import SessionLocal
from app.crud.student import (create_student,get_students,get_student_by_id,
    update_student,delete_student,update_student_class)
from app.schemas.student import StudentCreate,StudentUpdate,StudentResponse,StudentClassUpdate

router = APIRouter(
    prefix="/students",tags=["Students"])

# DATABASE SESSION
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# CREATE STUDENT
@router.post("/", response_model=StudentResponse,status_code=201)
def add_student(student: StudentCreate,db: Session = Depends(get_db)):
     try:
        return create_student(db,student.name,str(student.email))
     except IntegrityError:
        raise HTTPException(status_code=409,detail="Email already registered")
# GET ALL STUDENTS
@router.get("/", response_model=list[StudentResponse])
def read_students(db: Session = Depends(get_db)):
    return get_students(db)

# GET STUDENT BY ID
@router.get("/{student_id}", response_model=StudentResponse)
def read_student(student_id: int,db: Session = Depends(get_db)):
    student = get_student_by_id(db, student_id)

    if student is None:
        raise HTTPException(status_code=404,detail="Student not found")
    return student


# UPDATE STUDENT
@router.put("/{student_id}", response_model=StudentResponse)
def edit_student(
    student_id: int,student: StudentCreate,db: Session = Depends(get_db)):
    updated_student = update_student(
        db,student_id,name=student.name,email=str(student.email))
    if updated_student is None:
        raise HTTPException(status_code=404,detail="Student not found")
    return updated_student


# PARTIAL UPDATE STUDENT
@router.patch("/{student_id}", response_model=StudentResponse)
def edit_student(student_id: int,student: StudentUpdate,db: Session = Depends(get_db)):
    update_data = student.model_dump(exclude_unset=True)
    if not update_data:
        raise HTTPException(status_code=400,detail="At least one field must be provided")
    if "email" in update_data and update_data["email"] is not None:
        update_data["email"] = str(update_data["email"])
    try:
        updated_student = update_student(db,student_id,**update_data)
        if updated_student is None:
            raise HTTPException(status_code=404,detail="Student not found")
        return updated_student
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409,detail="Email already registered")
# DELETE STUDENT
@router.delete("/{student_id}")
def remove_student(student_id: int,db: Session = Depends(get_db)):
    deleted_student = delete_student(db, student_id)
    if deleted_student is None:
        raise HTTPException(status_code=404,detail="Student not found")

    return {
        "message": "Student deleted successfully",
        "student_id": student_id
    }


@router.patch("/{student_id}/class", response_model=StudentResponse)
def change_student_class(
    student_id: int,
    data: StudentClassUpdate,
    db: Session = Depends(get_db)
):
    result = update_student_class(
        db,
        student_id,
        data.class_id,
        data.section_id
    )

    if result == "STUDENT_NOT_FOUND":
        raise HTTPException(status_code=404, detail="Student not found")

    if result == "CLASS_NOT_FOUND":
        raise HTTPException(status_code=404, detail="Class not found")

    if result == "SECTION_NOT_FOUND":
        raise HTTPException(
            status_code=400,
            detail="Section does not belong to the selected class"
        )

    return result
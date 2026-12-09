
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import SessionLocal

from app.crud.exam import (
    create_exam,
    get_exams,
    get_exam_by_id,
    update_exam,
    get_exams_for_student
)

from app.schemas.exam import (
    ExamCreate,
    ExamResponse,
    ExamUpdate
)

from app.crud.exam_question import (
    add_question_to_exam,
    get_exam_questions
)

from app.schemas.exam_question import ExamQuestionCreate

from app.security import (
    get_current_student,
    get_current_teacher,
    get_current_user
)

from app.models.student import Student
from app.models.exam import Exam
from app.models.teacher import Teacher


router = APIRouter(prefix="/exams", tags=["Examinations"])


# DATABASE SESSION
def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()


# CREATE EXAM - TEACHER ONLY
@router.post("/", response_model=ExamResponse, status_code=201)
def add_exam(
    exam: ExamCreate,
    db: Session = Depends(get_db),
    current_teacher: Teacher = Depends(get_current_teacher)
):
    if exam.end_time <= exam.start_time:
        raise HTTPException(
            status_code=400,
            detail="End time must be after start time"
        )

    result = create_exam(
        db,
        exam,
        current_teacher.teacher_id
    )

    if result == "CLASS_NOT_FOUND":
        raise HTTPException(
            status_code=404,
            detail="Class not found or inactive"
        )

    if result == "SECTION_NOT_FOUND":
        raise HTTPException(
            status_code=400,
            detail="Section does not belong to the selected class or is inactive"
        )

    return result


# GET EXAMS - LOGGED-IN TEACHER'S EXAMS
@router.get("/", response_model=list[ExamResponse])
def read_exams(
    db: Session = Depends(get_db),
    current_teacher: Teacher = Depends(get_current_teacher)
):
    return db.query(Exam).filter(
        Exam.teacher_id == current_teacher.teacher_id
    ).all()


# GET EXAMS FOR LOGGED-IN STUDENT
@router.get("/student/my-exams/", response_model=list[ExamResponse])
def read_student_exams(
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student)
):
    return get_exams_for_student(db, current_student)


# GET EXAM BY ID - AUTHENTICATED USERS ONLY
@router.get("/{exam_id}", response_model=ExamResponse)
def read_exam(
    exam_id: int,
    db: Session = Depends(get_db),
    current=Depends(get_current_user)
):
    exam = get_exam_by_id(db, exam_id)

    if exam is None:
        raise HTTPException(
            status_code=404,
            detail="Examination not found"
        )

    # TEACHER ACCESS
    if current["role"] == "TEACHER":

        if exam.teacher_id != current["user"].teacher_id:
            raise HTTPException(
                status_code=404,
                detail="Examination not found"
            )

    # STUDENT ACCESS
    elif current["role"] == "STUDENT":

        student = current["user"]

        if (
            not exam.is_active
            or exam.class_id != student.class_id
            or (
                exam.section_id is not None
                and exam.section_id != student.section_id
            )
        ):
            raise HTTPException(
                status_code=404,
                detail="Examination not found"
            )

    return exam

# ADD QUESTION TO EXAM - TEACHER ONLY
@router.post("/{exam_id}/questions/", status_code=201)
def add_exam_question(
    exam_id: int,
    question_data: ExamQuestionCreate,
    db: Session = Depends(get_db),
    current_teacher: Teacher = Depends(get_current_teacher)
):
    exam = db.query(Exam).filter(
        Exam.exam_id == exam_id,
        Exam.teacher_id == current_teacher.teacher_id
    ).first()

    if exam is None:
        raise HTTPException(
            status_code=404,
            detail="Examination not found"
        )

    result = add_question_to_exam(
        db,
        exam_id,
        question_data.question_id,
        question_data.question_order,
        current_teacher.teacher_id
    )
    if result == "EXAM_NOT_FOUND":
        raise HTTPException(
            status_code=404,
            detail="Examination not found"
        )

    if result == "QUESTION_NOT_FOUND":
        raise HTTPException(
            status_code=404,
            detail="Question not found"
        )

    if result == "QUESTION_ALREADY_ADDED":
        raise HTTPException(
            status_code=409,
            detail="Question already added to this examination"
        )

    return {
        "message": "Question added to examination successfully",
        "exam_id": exam_id,
        "question_id": question_data.question_id,
        "question_order": question_data.question_order
    }


# GET QUESTIONS IN AN EXAM
# Kept available for the existing student exam workflow.
# GET QUESTIONS IN AN EXAM - AUTHENTICATED USERS ONLY
@router.get("/{exam_id}/questions/")
def read_exam_questions(
    exam_id: int,
    db: Session = Depends(get_db),
    current=Depends(get_current_user)
):
    exam = get_exam_by_id(db, exam_id)

    if exam is None:
        raise HTTPException(
            status_code=404,
            detail="Examination not found"
        )

    # TEACHER ACCESS
    if current["role"] == "TEACHER":

        if exam.teacher_id != current["user"].teacher_id:
            raise HTTPException(
                status_code=404,
                detail="Examination not found"
            )

    # STUDENT ACCESS
    elif current["role"] == "STUDENT":

        student = current["user"]

        if (
            not exam.is_active
            or exam.class_id != student.class_id
            or (
                exam.section_id is not None
                and exam.section_id != student.section_id
            )
        ):
            raise HTTPException(
                status_code=404,
                detail="Examination not found"
            )

   # Teachers see only active questions.
# Students retain access to all questions in their exam.
    active_only = current["role"] == "TEACHER"

    exam_questions = get_exam_questions(
        db,
        exam_id,
        active_only=active_only
    )

    return [
        {
            "question_id": item.question.question_id,
            "question_order": item.question_order,
            "question_text": item.question.question_text,
            "question_type": item.question.question_type,
            "subject": item.question.subject,
            "marks": item.question.marks,
            "options": [
                {
                    "option_id": option.option_id,
                    "option_text": option.option_text
                }
                for option in item.question.options
            ]
        }
        for item in exam_questions
    ]
   

# UPDATE EXAM - OWNER TEACHER ONLY
@router.patch("/{exam_id}", response_model=ExamResponse)
def edit_exam(
    exam_id: int,
    exam_data: ExamUpdate,
    db: Session = Depends(get_db),
    current_teacher: Teacher = Depends(get_current_teacher)
):
    exam = db.query(Exam).filter(
        Exam.exam_id == exam_id,
        Exam.teacher_id == current_teacher.teacher_id
    ).first()

    if exam is None:
        raise HTTPException(
            status_code=404,
            detail="Examination not found"
        )

    new_start = exam_data.start_time or exam.start_time
    new_end = exam_data.end_time or exam.end_time

    if new_end <= new_start:
        raise HTTPException(
            status_code=400,
            detail="End time must be after start time"
        )

    result = update_exam(db, exam_id, exam_data)

    if result == "CLASS_NOT_FOUND":
        raise HTTPException(
            status_code=404,
            detail="Class not found or inactive"
        )

    if result == "SECTION_NOT_FOUND":
        raise HTTPException(
            status_code=400,
            detail="Section does not belong to the selected class or is inactive"
        )

    return result

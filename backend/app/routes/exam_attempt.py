
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db

from app.schemas.exam_attempt import (
    ExamAttemptCreate,
    ExamAttemptResponse,
    ExamStudentAttemptResponse,
    ActiveExamAttemptResponse
)

from app.crud.exam_attempt import (
    start_exam_attempt,
    submit_exam_attempt,
    get_student_attempt,
    get_exam_student_attempts,
    get_active_student_attempt
)

from app.crud.exam_result import (
    evaluate_exam,
    get_exam_result,
    get_detailed_exam_result,
    get_exam_result_analysis,
    get_student_result_history
)

from app.schemas.exam_result import (
    ExamResultResponse,
    StudentDetailedResultResponse,
    ExamResultAnalysisResponse,
    StudentResultHistoryResponse
)

from app.security import get_current_student, get_current_teacher

from app.models.exam_attempt import ExamAttempt
from app.models.exam import Exam


router = APIRouter(
    prefix="/exam-attempts",
    tags=["exam Attempts"]
)


# STUDENT: START EXAM
@router.post(
    "/",
    response_model=ExamAttemptResponse,
    status_code=status.HTTP_201_CREATED
)
def create_exam_attempt(
    data: ExamAttemptCreate,
    db: Session = Depends(get_db),
    current_student=Depends(get_current_student)
):
    result = start_exam_attempt(
        db,
        current_student.student_id,
        data.exam_id
    )

    if result == "STUDENT_NOT_FOUND":
        raise HTTPException(status_code=404, detail="Student not found")

    if result == "STUDENT_INACTIVE":
        raise HTTPException(status_code=400, detail="Student is inactive")

    if result == "EXAM_NOT_FOUND":
        raise HTTPException(status_code=404, detail="Exam not found")

    if result == "EXAM_INACTIVE":
        raise HTTPException(status_code=400, detail="Exam is inactive")

    if result == "EXAM_NOT_AVAILABLE":
        raise HTTPException(status_code=400, detail="Exam is not currently available")

    if result == "ATTEMPT_ALREADY_EXISTS":
        raise HTTPException(status_code=400, detail="Student has already attempted this exam")

    return result


# STUDENT: SUBMIT EXAM
@router.post("/{attempt_id}/submit", response_model=ExamAttemptResponse)
def submit_exam(
    attempt_id: int,
    db: Session = Depends(get_db),
    current_student=Depends(get_current_student)
):
    attempt = get_student_attempt(
        db,
        attempt_id,
        current_student.student_id
    )

    if attempt is None:
        raise HTTPException(status_code=404, detail="Exam attempt not found")

    result = submit_exam_attempt(db, attempt_id)

    if result == "ATTEMPT_NOT_ACTIVE":
        raise HTTPException(status_code=400, detail="Exam attempt is not active")

    return result


# STUDENT: EVALUATE EXAM
@router.post("/{attempt_id}/evaluate", response_model=ExamResultResponse)
def evaluate_student_exam(
    attempt_id: int,
    db: Session = Depends(get_db),
    current_student=Depends(get_current_student)
):
    attempt = get_student_attempt(
        db,
        attempt_id,
        current_student.student_id
    )

    if attempt is None:
        raise HTTPException(status_code=404, detail="Exam attempt not found")

    result = evaluate_exam(db, attempt_id)

    if result == "ATTEMPT_NOT_FOUND":
        raise HTTPException(status_code=404, detail="Exam attempt not found")

    if result == "ATTEMPT_NOT_SUBMITTED":
        raise HTTPException(status_code=400, detail="Exam must be submitted before evaluation")

    if result == "RESULT_ALREADY_EXISTS":
        raise HTTPException(status_code=400, detail="Exam result already exists")

    return result


# STUDENT: GET ACTIVE ATTEMPT
@router.get("/active", response_model=ActiveExamAttemptResponse | None)
def get_active_attempt(
    db: Session = Depends(get_db),
    current_student=Depends(get_current_student)
):
    return get_active_student_attempt(
        db,
        current_student.student_id
    )


# STUDENT: GET ALL PREVIOUS EXAM RESULTS
@router.get(
    "/my-results",
    response_model=list[StudentResultHistoryResponse]
)
def get_my_results(
    db: Session = Depends(get_db),
    current_student=Depends(get_current_student)
):
    return get_student_result_history(
        db,
        current_student.student_id
    )


# STUDENT: GET RESULT
@router.get("/{attempt_id}/result", response_model=ExamResultResponse)
def get_student_exam_result(
    attempt_id: int,
    db: Session = Depends(get_db),
    current_student=Depends(get_current_student)
):
    attempt = get_student_attempt(
        db,
        attempt_id,
        current_student.student_id
    )

    if attempt is None:
        raise HTTPException(status_code=404, detail="Exam attempt not found")

    result = get_exam_result(db, attempt_id)

    if result is None:
        raise HTTPException(status_code=404, detail="Exam result not found")

    return result


# STUDENT: GET DETAILED RESULT
@router.get(
    "/{attempt_id}/detailed-result",
    response_model=StudentDetailedResultResponse
)
def get_student_detailed_exam_result(
    attempt_id: int,
    db: Session = Depends(get_db),
    current_student=Depends(get_current_student)
):
    attempt = get_student_attempt(
        db,
        attempt_id,
        current_student.student_id
    )

    if attempt is None:
        raise HTTPException(status_code=404, detail="Exam attempt not found")

    result = get_detailed_exam_result(db, attempt_id)

    if result is None:
        raise HTTPException(status_code=404, detail="Exam result not found")

    return result


# TEACHER: GET STUDENT ATTEMPTS FOR OWN EXAM
@router.get(
    "/exam/{exam_id}/student-attempts",
    response_model=list[ExamStudentAttemptResponse]
)
def get_teacher_exam_attempts(
    exam_id: int,
    db: Session = Depends(get_db),
    current_teacher=Depends(get_current_teacher)
):
    exam = db.query(Exam).filter(
        Exam.exam_id == exam_id,
        Exam.teacher_id == current_teacher.teacher_id
    ).first()

    if exam is None:
        raise HTTPException(status_code=404, detail="Exam not found")

    return get_exam_student_attempts(db, exam_id)


# TEACHER: GET DETAILED RESULT FOR OWN EXAM
@router.get(
    "/teacher/{attempt_id}/detailed-result",
    response_model=StudentDetailedResultResponse
)
def get_teacher_detailed_exam_result(
    attempt_id: int,
    db: Session = Depends(get_db),
    current_teacher=Depends(get_current_teacher)
):
    attempt = db.query(ExamAttempt).join(
        Exam,
        Exam.exam_id == ExamAttempt.exam_id
    ).filter(
        ExamAttempt.attempt_id == attempt_id,
        Exam.teacher_id == current_teacher.teacher_id
    ).first()

    if attempt is None:
        raise HTTPException(status_code=404, detail="Exam attempt not found")

    result = get_detailed_exam_result(db, attempt_id)

    if result is None:
        raise HTTPException(status_code=404, detail="Exam result not found")

    return result


# TEACHER: GET ANALYSIS FOR OWN EXAM
@router.get(
    "/teacher/exam/{exam_id}/analysis",
    response_model=ExamResultAnalysisResponse
)
def get_teacher_exam_analysis(
    exam_id: int,
    db: Session = Depends(get_db),
    current_teacher=Depends(get_current_teacher)
):
    exam = db.query(Exam).filter(
        Exam.exam_id == exam_id,
        Exam.teacher_id == current_teacher.teacher_id
    ).first()

    if exam is None:
        raise HTTPException(status_code=404, detail="Exam not found")

    result = get_exam_result_analysis(db, exam_id)

    if result == "EXAM_NOT_FOUND":
        raise HTTPException(status_code=404, detail="Exam not found")

    return result

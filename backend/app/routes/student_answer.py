from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.student_answer import (
    StudentCreate,
    StudentAnswerResponse
)
from app.crud.student_answer import submit_answer
from app.crud.exam_attempt import get_student_attempt
from app.security import get_current_student
from app.crud.student_answer import submit_answer, get_student_answers

router = APIRouter(
    prefix="/student-answers",
    tags=["Student Answers"]
)


@router.post(
    "/",
    response_model=StudentAnswerResponse,
    status_code=status.HTTP_201_CREATED
)
def create_student_answer(
    data: StudentCreate,
    db: Session = Depends(get_db),
    current_student=Depends(get_current_student)
):

    # Check whether this attempt belongs to the logged-in student
    attempt = get_student_attempt(
        db,
        data.attempt_id,
        current_student.student_id
    )

    if attempt is None:
        raise HTTPException(
            status_code=404,
            detail="Exam attempt not found"
        )

    # Save the answer
    result = submit_answer(
        db=db,
        attempt_id=data.attempt_id,
        question_id=data.question_id,
        selected_option_id=data.selected_option_id,
        answer_text=data.answer_text
    )

    # Handle errors
    if result == "ATTEMPT_NOT_FOUND":
        raise HTTPException(status_code=404, detail="Exam attempt not found")

    if result == "ATTEMPT_NOT_ACTIVE":
        raise HTTPException(status_code=400, detail="Exam attempt is not active")


    if result == "EXAM_TIME_EXPIRED":
        raise HTTPException(status_code=400,detail="Exam time has expired")
    if result == "QUESTION_NOT_IN_EXAM":
        raise HTTPException(status_code=400, detail="Question does not belong to this exam")

    if result == "QUESTION_NOT_FOUND":
        raise HTTPException(status_code=404, detail="Question not found")

    if result == "INVALID_OPTION":
        raise HTTPException(status_code=400, detail="Invalid option for this question")

    if result == "INVALID_ANSWER_FORMAT":
        raise HTTPException(status_code=400, detail="Answer format does not match question type")

    if result == "ANSWER_TEXT_REQUIRED":
        raise HTTPException(status_code=400, detail="Answer text is required")

    if result == "UNSUPPORTED_QUESTION_TYPE":
        raise HTTPException(status_code=400, detail="Unsupported question type")

    return result


@router.get(
    "/{attempt_id}",
    response_model=list[StudentAnswerResponse]
)
def read_student_answers(
    attempt_id: int,
    db: Session = Depends(get_db),
    current_student=Depends(get_current_student)
):
    # Verify that the attempt belongs to the logged-in student
    attempt = get_student_attempt(
        db,
        attempt_id,
        current_student.student_id
    )

    if attempt is None:
        raise HTTPException(
            status_code=404,
            detail="Exam attempt not found"
        )

    # Retrieve saved answers
    answers = get_student_answers(
        db,
        attempt_id
    )

    return answers
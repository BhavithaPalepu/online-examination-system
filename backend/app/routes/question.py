
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import SessionLocal

from app.crud.question import (
    create_question,
    get_questions,
    get_question_by_id,
    update_question,
    delete_question
)

from app.schemas.question import (
    QuestionCreate,
    QuestionResponse,
    QuestionUpdate
)

from app.security import get_current_teacher
from app.models.teacher import Teacher
from app.models.question import Question


router = APIRouter(
    prefix="/questions",
    tags=["Questions"]
)


# DATABASE SESSION
def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()


# CREATE QUESTION - TEACHER ONLY
@router.post("/", response_model=QuestionResponse, status_code=201)
def add_question(
    question: QuestionCreate,
    db: Session = Depends(get_db),
    current_teacher: Teacher = Depends(get_current_teacher)
):
    return create_question(
        db,
        question,
        current_teacher.teacher_id
    )


# GET ALL ACTIVE QUESTIONS - OWNER ONLY
@router.get("/", response_model=list[QuestionResponse])
def read_questions(
    db: Session = Depends(get_db),
    current_teacher: Teacher = Depends(get_current_teacher)
):
    return db.query(Question).filter(
        Question.teacher_id == current_teacher.teacher_id,
        Question.is_active == True
    ).all()


# GET DEACTIVATED QUESTIONS - OWNER ONLY
# IMPORTANT: Keep this route above /{question_id}
@router.get("/deactivated", response_model=list[QuestionResponse])
def read_deactivated_questions(
    db: Session = Depends(get_db),
    current_teacher: Teacher = Depends(get_current_teacher)
):
    return db.query(Question).filter(
        Question.teacher_id == current_teacher.teacher_id,
        Question.is_active == False
    ).all()


# GET QUESTION BY ID - OWNER ONLY
@router.get("/{question_id}", response_model=QuestionResponse)
def read_question(
    question_id: int,
    db: Session = Depends(get_db),
    current_teacher: Teacher = Depends(get_current_teacher)
):
    question = db.query(Question).filter(
        Question.question_id == question_id,
        Question.teacher_id == current_teacher.teacher_id
    ).first()

    if question is None:
        raise HTTPException(
            status_code=404,
            detail="Question not found"
        )

    return question


# UPDATE QUESTION - OWNER ONLY
@router.patch("/{question_id}", response_model=QuestionResponse)
def edit_question(
    question_id: int,
    question: QuestionUpdate,
    db: Session = Depends(get_db),
    current_teacher: Teacher = Depends(get_current_teacher)
):
    existing_question = db.query(Question).filter(
        Question.question_id == question_id,
        Question.teacher_id == current_teacher.teacher_id
    ).first()

    if existing_question is None:
        raise HTTPException(
            status_code=404,
            detail="Question not found"
        )

    update_data = question.model_dump(exclude_unset=True)

    if not update_data:
        raise HTTPException(status_code=400,detail="At least one field must be provided")

    updated_question = update_question(db,question_id,**update_data)
    return updated_question


# DELETE QUESTION (SOFT DELETE) - OWNER ONLY
@router.delete("/{question_id}")
def remove_question(
    question_id: int,
    db: Session = Depends(get_db),
    current_teacher: Teacher = Depends(get_current_teacher)
):
    existing_question = db.query(Question).filter(
        Question.question_id == question_id,
        Question.teacher_id == current_teacher.teacher_id,
        Question.is_active == True
    ).first()

    if existing_question is None:
        raise HTTPException(
            status_code=404,
            detail="Question not found or already deactivated"
        )

    delete_question(db, question_id)

    return {
        "message": "Question deactivated successfully",
        "question_id": question_id
    }


# RESTORE DEACTIVATED QUESTION - OWNER ONLY
@router.patch("/{question_id}/restore", response_model=QuestionResponse)
def restore_question(
    question_id: int,
    db: Session = Depends(get_db),
    current_teacher: Teacher = Depends(get_current_teacher)
):
    question = db.query(Question).filter(
        Question.question_id == question_id,
        Question.teacher_id == current_teacher.teacher_id,
        Question.is_active == False
    ).first()

    if question is None:
        raise HTTPException(
            status_code=404,
            detail="Deactivated question not found"
        )

    question.is_active = True

    db.commit()
    db.refresh(question)

    return question

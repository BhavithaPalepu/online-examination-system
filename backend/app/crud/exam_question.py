
from app.models.exam_question import ExamQuestion
from app.models.question import Question
from app.models.exam import Exam
from sqlalchemy.orm import joinedload


# ADD QUESTION TO EXAM
def add_question_to_exam(
    db,
    exam_id,
    question_id,
    question_order,
    teacher_id
):

    # Check exam ownership
    exam = db.query(Exam).filter(
        Exam.exam_id == exam_id,
        Exam.teacher_id == teacher_id
    ).first()

    if exam is None:
        return "EXAM_NOT_FOUND"

    # Check question ownership and active status
    question = db.query(Question).filter(
        Question.question_id == question_id,
        Question.teacher_id == teacher_id,
        Question.is_active == True
    ).first()

    if question is None:
        return "QUESTION_NOT_FOUND"

    # Check duplicate question
    existing = db.query(ExamQuestion).filter(
        ExamQuestion.exam_id == exam_id,
        ExamQuestion.question_id == question_id
    ).first()

    if existing:
        return "QUESTION_ALREADY_ADDED"

    exam_question = ExamQuestion(
        exam_id=exam_id,
        question_id=question_id,
        question_order=question_order
    )

    try:
        db.add(exam_question)
        db.commit()
        db.refresh(exam_question)
        return exam_question

    except Exception:
        db.rollback()
        raise


# GET COMPLETE QUESTIONS IN AN EXAM
def get_exam_questions(db, exam_id, active_only=False):

    query = db.query(ExamQuestion).options(
        joinedload(ExamQuestion.question).joinedload(Question.options)
    ).filter(
        ExamQuestion.exam_id == exam_id
    )

    # Filter inactive questions when requested
    if active_only:
        query = query.join(
            Question,
            ExamQuestion.question_id == Question.question_id
        ).filter(
            Question.is_active == True
        )

    return query.order_by(
        ExamQuestion.question_order
    ).all()

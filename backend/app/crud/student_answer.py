
from datetime import datetime, timedelta

from app.models.student_answer import StudentAnswer
from app.models.exam_attempt import ExamAttempt
from app.models.exam_question import ExamQuestion
from app.models.question import Question
from app.models.question_option import QuestionOption
from app.models.exam import Exam


def submit_answer(
    db,
    attempt_id,
    question_id,
    selected_option_id=None,
    answer_text=None
):

    attempt = db.query(ExamAttempt).filter(
        ExamAttempt.attempt_id == attempt_id
    ).first()

    if attempt is None:
        return "ATTEMPT_NOT_FOUND"

    if attempt.status != "IN_PROGRESS":
        return "ATTEMPT_NOT_ACTIVE"

    exam = db.query(Exam).filter(
        Exam.exam_id == attempt.exam_id
    ).first()

    if exam is None:
        return "EXAM_NOT_FOUND"

    deadline = min(
        attempt.started_at + timedelta(minutes=exam.duration_minutes),
        exam.end_time
    )

    if datetime.now() >= deadline:
        return "EXAM_TIME_EXPIRED"

    exam_question = db.query(ExamQuestion).filter(
        ExamQuestion.exam_id == attempt.exam_id,
        ExamQuestion.question_id == question_id
    ).first()

    if exam_question is None:
        return "QUESTION_NOT_IN_EXAM"

    question = db.query(Question).filter(
        Question.question_id == question_id
    ).first()

    if question is None:
        return "QUESTION_NOT_FOUND"

    if question.question_type in ["MCQ", "TRUE_FALSE"]:

        if selected_option_id is None or answer_text is not None:
            return "INVALID_ANSWER_FORMAT"

        option = db.query(QuestionOption).filter(
            QuestionOption.option_id == selected_option_id,
            QuestionOption.question_id == question_id
        ).first()

        if option is None:
            return "INVALID_OPTION"

    elif question.question_type == "FILL_IN_THE_BLANK":

        if selected_option_id is not None:
            return "INVALID_ANSWER_FORMAT"

        if answer_text is None or not answer_text.strip():
            return "ANSWER_TEXT_REQUIRED"

        answer_text = answer_text.strip()

    else:
        return "UNSUPPORTED_QUESTION_TYPE"

    answer = db.query(StudentAnswer).filter(
        StudentAnswer.attempt_id == attempt_id,
        StudentAnswer.question_id == question_id
    ).first()

    if answer:
        answer.selected_option_id = selected_option_id
        answer.answer_text = answer_text
        answer.answered_at = datetime.now()

    else:
        answer = StudentAnswer(
            attempt_id=attempt_id,
            question_id=question_id,
            selected_option_id=selected_option_id,
            answer_text=answer_text,
            answered_at=datetime.now()
        )

        db.add(answer)

    try:
        db.commit()
        db.refresh(answer)
        return answer

    except Exception:
        db.rollback()
        raise


def get_student_answers(db, attempt_id):
    answers = db.query(StudentAnswer).filter(
        StudentAnswer.attempt_id == attempt_id
    ).all()

    return answers
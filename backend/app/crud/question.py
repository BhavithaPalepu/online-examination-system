from app.models.question import Question
from app.models.question_option import QuestionOption


# CREATE QUESTION WITH OPTIONS

# CREATE QUESTION WITH OPTIONS
def create_question(db, question_data, teacher_id):

    question = Question(
        question_text=question_data.question_text,
        question_type=question_data.question_type,
        subject=question_data.subject,
        marks=question_data.marks,
        correct_answer=question_data.correct_answer,
        teacher_id=teacher_id
    )

    db.add(question)

    for option_data in question_data.options:

        option = QuestionOption(
            option_text=option_data.option_text,
            is_correct=option_data.is_correct
        )

        question.options.append(option)

    try:
        db.commit()
        db.refresh(question)
        return question

    except Exception:
        db.rollback()
        raise



    


# GET ALL QUESTIONS
def get_questions(db):

    return db.query(Question).all()


# GET QUESTION BY ID
def get_question_by_id(db, question_id):

    return db.query(Question).filter(
        Question.question_id == question_id
    ).first()


# UPDATE QUESTION
def update_question(db, question_id, **update_data):

    question = get_question_by_id(db, question_id)

    if question is None:
        return None

    options = update_data.pop("options", None)

    # Update question fields
    for field, value in update_data.items():
        setattr(question, field, value)

    # Replace existing options if new options are provided
    if options is not None:

        question.options.clear()
        for option_data in options:

            option = QuestionOption(
                option_text=option_data["option_text"],
                is_correct=option_data.get("is_correct", False)
            )

            question.options.append(option)

    try:
        db.commit()
        db.refresh(question)
        return question

    except Exception:
        db.rollback()
        raise


# SOFT DELETE QUESTION
def delete_question(db, question_id):

    question = get_question_by_id(db, question_id)

    if question is None:
        return None

    try:
        question.is_active = False

        db.commit()
        db.refresh(question)

        return question

    except Exception:
        db.rollback()
        raise
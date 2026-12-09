from sqlalchemy import Column, Integer, ForeignKey, DateTime, Text
from app.database import Base


class StudentAnswer(Base):

    __tablename__ = "student_answers"

    answer_id = Column(Integer, primary_key=True, index=True)

    attempt_id = Column(
        Integer,
        ForeignKey("exam_attempts.attempt_id"),
        nullable=False
    )

    question_id = Column(
        Integer,
        ForeignKey("questions.question_id"),
        nullable=False
    )

    selected_option_id = Column(
        Integer,
        ForeignKey("question_options.option_id"),
        nullable=True
    )

    # For fill-in-the-blank answers
    answer_text = Column(Text, nullable=True)

    answered_at = Column(DateTime, nullable=False)
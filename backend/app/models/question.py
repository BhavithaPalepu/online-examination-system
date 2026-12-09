
from sqlalchemy import Column, Integer, String, Text, Boolean, Float, ForeignKey
from app.database import Base
from sqlalchemy.orm import relationship


class Question(Base):
    __tablename__ = "questions"

    question_id = Column(Integer, primary_key=True, index=True)

    question_text = Column(Text, nullable=False)
    question_type = Column(String(20), nullable=False)
    subject = Column(String(100), nullable=False)

    marks = Column(Float, nullable=False, default=1.0)
    is_active = Column(Boolean, default=True)
    correct_answer = Column(Text, nullable=True)

    teacher_id = Column(
        Integer,
        ForeignKey("teachers.teacher_id"),
        nullable=False
    )

    options = relationship(
        "QuestionOption",
        back_populates="question",
        cascade="all,delete-orphan"
    )


from sqlalchemy import Column, Integer, String, Boolean, ForeignKey
from app.database import Base
from sqlalchemy.orm import relationship


class QuestionOption(Base):

    __tablename__ = "question_options"

    option_id = Column(Integer,primary_key=True,index=True)
    question_id = Column(Integer,ForeignKey("questions.question_id"),nullable=False)
    option_text = Column(String(500),nullable=False)
    is_correct = Column(Boolean,default=False)
    question=relationship("Question",back_populates="options")
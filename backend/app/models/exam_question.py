from sqlalchemy import Column,Integer,String,Float,ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base
class ExamQuestion(Base):
    __tablename__="ExamQuestion"
    id=Column(Integer,primary_key=True,index=True)
    exam_id=Column(Integer,ForeignKey("exams.exam_id"),nullable=False)
    question_id=Column(Integer,ForeignKey("questions.question_id"),nullable=False)
    question_order=Column(Integer,nullable=False)
    question = relationship("Question")

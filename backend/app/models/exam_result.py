from sqlalchemy import Column, Integer, ForeignKey, Float, DateTime
from app.database import Base


class ExamResult(Base):
    __tablename__ = "exam_results"
    result_id = Column(Integer, primary_key=True, index=True)
    attempt_id = Column(Integer,ForeignKey("exam_attempts.attempt_id"),nullable=False,unique=True)
    total_marks = Column(Float, nullable=False)
    marks_obtained = Column(Float, nullable=False)
    evaluated_at = Column(DateTime, nullable=False)
from sqlalchemy import Column,Integer,ForeignKey,DateTime,String,DateTime,String
from app.database import Base
class ExamAttempt(Base):
    __tablename__="exam_attempts"
    attempt_id=Column(Integer,primary_key=True,index=True)
    student_id=Column(Integer,ForeignKey("students.student_id"),nullable=False)
    exam_id=Column(Integer,ForeignKey("exams.exam_id"),nullable=False)
    started_at=Column(DateTime,nullable=False)
    submitted_at=Column(DateTime,nullable=True)
    status=Column(String(20),default="IN_PROGRESS")
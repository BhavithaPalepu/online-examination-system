
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey
from app.database import Base


class Exam(Base):
    __tablename__ = "exams"

    exam_id = Column(Integer, primary_key=True, index=True)

    title = Column(String(150), nullable=False)
    subject = Column(String(100), nullable=False)

    duration_minutes = Column(Integer, nullable=False)
    total_marks = Column(Float, nullable=False)
    passing_marks = Column(Float, nullable=False, default=35.0)

    start_time = Column(DateTime, nullable=False)
    end_time = Column(DateTime, nullable=False)

    is_active = Column(Boolean, default=True)

    class_id = Column(
        Integer,
        ForeignKey("school_classes.class_id"),
        nullable=True
    )

    section_id = Column(
        Integer,
        ForeignKey("sections.section_id"),
        nullable=True
    )

    teacher_id = Column(
        Integer,
        ForeignKey("teachers.teacher_id"),
        nullable=False
    )

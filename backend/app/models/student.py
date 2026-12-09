from sqlalchemy import Column, Integer, String, Boolean,ForeignKey
from app.database import Base

class Student(Base):
    __tablename__ = "students"

    student_id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(150), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=True)
    is_active = Column(Boolean, default=True)
    class_id = Column( Integer,ForeignKey("school_classes.class_id"),nullable=True)
    section_id = Column(Integer,ForeignKey("sections.section_id"),nullable=True)

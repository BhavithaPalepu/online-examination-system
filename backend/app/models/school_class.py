
from sqlalchemy import Column, Integer, String, Boolean
from app.database import Base


class SchoolClass(Base):
    __tablename__ = "school_classes"

    class_id = Column(Integer, primary_key=True, index=True)
    class_name = Column(String(50), unique=True, nullable=False)
    is_active = Column(Boolean, default=True)

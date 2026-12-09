from sqlalchemy import Column,Integer,String,Boolean,ForeignKey
from app.database import Base
class Section(Base):
    __tablename__="sections"
    section_id=Column(Integer,primary_key=True,index=True)
    section_name=Column(String(20),nullable=False)
    class_id=Column(Integer,ForeignKey("school_classes.class_id"),nullable=False)
    is_active=Column(Boolean,default=True)
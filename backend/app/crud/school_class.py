from sqlalchemy.orm import Session
from app.models.school_class import SchoolClass
def create_class(db:Session,class_name:str):
    existing_class=db.query(SchoolClass).filter(SchoolClass.class_name==class_name).first()
    if existing_class:
        return "CLASS_ALREADY_EXISTS"
    school_class=SchoolClass(class_name=class_name)
    db.add(school_class)
    db.commit()
    db.refresh(school_class)
    return school_class
def get_classes(db:Session):
    return db.query(SchoolClass).all()

def get_class_by_id(db:Session,class_id:int):
    return db.query(SchoolClass).filter(SchoolClass.class_id==class_id).first()
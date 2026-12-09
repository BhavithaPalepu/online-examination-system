from app.models.student import Student
from app.database import Base
from app.models.school_class import SchoolClass
from app.models.section import Section

def create_student(db,name,email):
    student=Student(name=name,email=email)
    db.add(student)
    try:
        db.commit()
        db.refresh(student)
        return student
    except Exception:
        db.rollback()
        raise
def get_students(db):
    students=db.query(Student).all()
    return students
def get_student_by_id(db,student_id):
    student=db.query(Student).filter(Student.student_id==student_id).first()
    return student
def update_student(db,student_id,name=None,email=None,is_active=None):
    student=get_student_by_id(db,student_id)
    if student is None:
        return None
    if name is not None:
        student.name=name
    if email is not None:
        student.email=email
    if is_active is not None:
        student.is_active = is_active
    db.commit()
    db.refresh(student)
    return student
def delete_student(db,student_id):
        student=get_student_by_id(db,student_id)
        if student is None:
            return None
        db.delete(student)
        db.commit()
        return student


def update_student_class(db, student_id, class_id, section_id):

    student = db.query(Student).filter(
        Student.student_id == student_id
    ).first()

    if student is None:
        return "STUDENT_NOT_FOUND"

    school_class = db.query(SchoolClass).filter(
        SchoolClass.class_id == class_id,
        SchoolClass.is_active == True
    ).first()

    if school_class is None:
        return "CLASS_NOT_FOUND"

    section = db.query(Section).filter(
        Section.section_id == section_id,
        Section.class_id == class_id,
        Section.is_active == True
    ).first()

    if section is None:
        return "SECTION_NOT_FOUND"

    student.class_id = class_id
    student.section_id = section_id

    db.commit()
    db.refresh(student)

    return student



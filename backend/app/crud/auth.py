
from app.models.student import Student
from app.models.teacher import Teacher
from app.models.school_class import SchoolClass
from app.models.section import Section
from app.security import hash_password, verify_password


# STUDENT REGISTRATION
def register_student(db, name, email, password, class_id, section_id):

    existing_student = db.query(Student).filter(
        Student.email == email
    ).first()

    if existing_student:
        return "EMAIL_ALREADY_EXISTS"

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

    hashed_password = hash_password(password)

    student = Student(
        name=name,
        email=email,
        password_hash=hashed_password,
        class_id=class_id,
        section_id=section_id,
        is_active=True
    )

    db.add(student)
    db.commit()
    db.refresh(student)

    return student


# STUDENT LOGIN
def authenticate_student(db, email, password):

    student = db.query(Student).filter(
        Student.email == email
    ).first()

    if student is None:
        return None

    if not student.is_active or not student.password_hash:
        return None

    if not verify_password(password, student.password_hash):
        return None

    return student


# TEACHER REGISTRATION
def register_teacher(db, name, email, password):

    existing_student = db.query(Student).filter(
        Student.email == email
    ).first()

    existing_teacher = db.query(Teacher).filter(
        Teacher.email == email
    ).first()

    if existing_student or existing_teacher:
        return "EMAIL_ALREADY_EXISTS"

    hashed_password = hash_password(password)

    teacher = Teacher(
        name=name,
        email=email,
        password_hash=hashed_password,
        is_active=True
    )

    db.add(teacher)
    db.commit()
    db.refresh(teacher)

    return teacher


# TEACHER LOGIN
def authenticate_teacher(db, email, password):

    teacher = db.query(Teacher).filter(
        Teacher.email == email
    ).first()

    if teacher is None:
        return None

    if not teacher.is_active:
        return None

    if not verify_password(password, teacher.password_hash):
        return None

    return teacher

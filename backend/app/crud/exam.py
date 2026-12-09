
from datetime import datetime

from app.models.exam import Exam
from app.models.question import Question
from app.models.school_class import SchoolClass
from app.models.section import Section
from app.models.exam_attempt import ExamAttempt


# VALIDATE CLASS AND SECTION
def validate_exam_assignment(db, class_id, section_id):

    school_class = db.query(SchoolClass).filter(
        SchoolClass.class_id == class_id,
        SchoolClass.is_active == True
    ).first()

    if school_class is None:
        return "CLASS_NOT_FOUND"

    if section_id is not None:
        section = db.query(Section).filter(
            Section.section_id == section_id,
            Section.class_id == class_id,
            Section.is_active == True
        ).first()

        if section is None:
            return "SECTION_NOT_FOUND"

    return True



# CREATE EXAM
def create_exam(db, exam_data, teacher_id):

    validation = validate_exam_assignment(
        db,
        exam_data.class_id,
        exam_data.section_id
    )

    if validation != True:
        return validation

    exam = Exam(
        title=exam_data.title,
        subject=exam_data.subject,
        duration_minutes=exam_data.duration_minutes,
        total_marks=exam_data.total_marks,
        passing_marks=exam_data.passing_marks,
        start_time=exam_data.start_time,
        end_time=exam_data.end_time,
        class_id=exam_data.class_id,
        section_id=exam_data.section_id,
        teacher_id=teacher_id
    )

    try:
        db.add(exam)
        db.commit()
        db.refresh(exam)
        return exam

    except Exception:
        db.rollback()
        raise


  
  


# GET ALL EXAMS
def get_exams(db):
    return db.query(Exam).all()


# GET EXAM BY ID
def get_exam_by_id(db, exam_id):
    return db.query(Exam).filter(
        Exam.exam_id == exam_id
    ).first()


# UPDATE EXAM
def update_exam(db, exam_id, exam_data):

    exam = get_exam_by_id(db, exam_id)

    if exam is None:
        return None

    update_data = exam_data.model_dump(exclude_unset=True)

    # Determine the final class and section
    new_class_id = update_data.get("class_id", exam.class_id)

    if "class_id" in update_data and "section_id" not in update_data:
        new_section_id = None
    else:
        new_section_id = update_data.get(
            "section_id",
            exam.section_id
        )

    if new_class_id is None:
        return "CLASS_NOT_FOUND"

    if "class_id" in update_data or "section_id" in update_data:

        validation = validate_exam_assignment(
            db,
            new_class_id,
            new_section_id
        )

        if validation != True:
            return validation

        update_data["class_id"] = new_class_id
        update_data["section_id"] = new_section_id

    for key, value in update_data.items():
        setattr(exam, key, value)

    try:
        db.commit()
        db.refresh(exam)
        return exam

    except Exception:
        db.rollback()
        raise


# GET AVAILABLE EXAMS FOR A STUDENT
def get_exams_for_student(db, student):

    now = datetime.now()

    # Find exams already attempted by this student
    attempted_exam_ids = db.query(
        ExamAttempt.exam_id
    ).filter(
        ExamAttempt.student_id == student.student_id
    )

    return db.query(Exam).filter(
        Exam.class_id == student.class_id,
        Exam.is_active == True,

        # Exam must have started
        Exam.start_time <= now,

        # Exam must not have expired
        Exam.end_time >= now,

        # Match student's section or exams assigned to the whole class
        (
            (Exam.section_id == None) |
            (Exam.section_id == student.section_id)
        ),

        # Exclude exams already attempted
        ~Exam.exam_id.in_(attempted_exam_ids)

    ).all()


from datetime import datetime, timedelta

from app.models.exam_attempt import ExamAttempt
from app.models.student import Student
from app.models.exam import Exam
from app.models.exam_result import ExamResult




def start_exam_attempt(db, student_id, exam_id):
    student = db.query(Student).filter(
        Student.student_id == student_id
    ).first()

    if student is None:
        return "STUDENT_NOT_FOUND"

    if not student.is_active:
        return "STUDENT_INACTIVE"

    exam = db.query(Exam).filter(
        Exam.exam_id == exam_id
    ).first()

    if exam is None:
        return "EXAM_NOT_FOUND"

    if not exam.is_active:
        return "EXAM_INACTIVE"

    existing_attempt = db.query(ExamAttempt).filter(
        ExamAttempt.student_id == student_id,
        ExamAttempt.exam_id == exam_id
    ).first()

    if existing_attempt:
        return "ATTEMPT_ALREADY_EXISTS"

    now = datetime.now()

    if now < exam.start_time or now > exam.end_time:
        return "EXAM_NOT_AVAILABLE"

    attempt = ExamAttempt(
        student_id=student_id,
        exam_id=exam_id,
        started_at=now,
        status="IN_PROGRESS"
    )

    db.add(attempt)
    db.commit()
    db.refresh(attempt)

    return attempt


def submit_exam_attempt(db, attempt_id):

    attempt = db.query(ExamAttempt).filter(
        ExamAttempt.attempt_id == attempt_id
    ).first()

    if attempt is None:
        return "ATTEMPT_NOT_FOUND"

    if attempt.status != "IN_PROGRESS":
        return "ATTEMPT_NOT_ACTIVE"

    exam = db.query(Exam).filter(
        Exam.exam_id == attempt.exam_id
    ).first()

    if exam is None:
        return "EXAM_NOT_FOUND"

    deadline = min(
        attempt.started_at + timedelta(minutes=exam.duration_minutes),
        exam.end_time
    )

    now = datetime.now()

    # Mark the attempt as submitted, including when time has expired.
    attempt.status = "SUBMITTED"
    attempt.submitted_at = min(now, deadline)

    db.commit()
    db.refresh(attempt)

    return attempt


def get_student_attempt(db, attempt_id, student_id):

    attempt = db.query(ExamAttempt).filter(
        ExamAttempt.attempt_id == attempt_id,
        ExamAttempt.student_id == student_id
    ).first()

    return attempt

def get_exam_student_attempts(db, exam_id):

    attempts = (
        db.query(ExamAttempt, Student, ExamResult)
        .join(
            Student,
            ExamAttempt.student_id == Student.student_id
        )
        .outerjoin(
            ExamResult,
            ExamAttempt.attempt_id == ExamResult.attempt_id
        )
        .filter(
            ExamAttempt.exam_id == exam_id
        )
        .all()
    )

    results = []

    for attempt, student, result in attempts:

        results.append({
            "attempt_id": attempt.attempt_id,
            "student_id": student.student_id,
            "student_name": student.name,
            "student_email": student.email,
            "status": attempt.status,
            "started_at": attempt.started_at,
            "submitted_at": attempt.submitted_at,
            "total_marks": result.total_marks if result else None,
            "marks_obtained": result.marks_obtained if result else None
        })

    return results



def get_active_student_attempt(db, student_id):

    attempt = db.query(ExamAttempt).filter(
        ExamAttempt.student_id == student_id,
        ExamAttempt.status == "IN_PROGRESS"
    ).first()

    if attempt is None:
        return None

    exam = db.query(Exam).filter(
        Exam.exam_id == attempt.exam_id
    ).first()

    if exam is None:
        return None

    return {
        "attempt_id": attempt.attempt_id,
        "exam_id": attempt.exam_id,
        "started_at": attempt.started_at,
        "duration_minutes": exam.duration_minutes,
        "exam_end_time": exam.end_time,
        "status": attempt.status
    }

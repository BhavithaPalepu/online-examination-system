from app.database import Base, engine

from app.models.student import Student
from app.models.question import Question
from app.models.question_option import QuestionOption
from app.models.exam import Exam
from app.models.exam_question import ExamQuestion
from app.models.exam_attempt import ExamAttempt
from app.models.student_answer import StudentAnswer
from app.models.exam_result import ExamResult
from app.models.school_class import SchoolClass
from app.models.section import Section
from app.models.teacher import Teacher
print("Registered tables:", Base.metadata.tables.keys())

Base.metadata.create_all(bind=engine)

print("All tables created successfully!")

from datetime import datetime
from pydantic import BaseModel, ConfigDict


class ExamResultResponse(BaseModel):
    result_id: int
    attempt_id: int
    total_marks: float
    marks_obtained: float
    evaluated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class QuestionOptionDetail(BaseModel):
    option_id: int
    option_text: str
    is_correct: bool


class QuestionAnswerDetail(BaseModel):
    question_id: int
    question_text: str
    question_type: str
    marks: float

    student_answer: str | None
    correct_answer: str | None

    is_correct: bool | None
    marks_obtained: float

    options: list[QuestionOptionDetail]


class StudentDetailedResultResponse(BaseModel):
    result_id: int
    attempt_id: int

    total_marks: float
    marks_obtained: float

    total_questions: int
    correct_answers: int
    wrong_answers: int
    unanswered: int

    evaluated_at: datetime
    questions: list[QuestionAnswerDetail] = []

    model_config = ConfigDict(from_attributes=True)


class ExamResultAnalysisResponse(BaseModel):
    exam_id: int
    passing_marks: float

    total_evaluated_students: int

    average_marks: float
    highest_marks: float
    lowest_marks: float

    passed_students: int
    failed_students: int


# STUDENT: PREVIOUS EXAM RESULTS
class StudentResultHistoryResponse(BaseModel):
    result_id: int
    attempt_id: int
    exam_id: int
    exam_title: str
    subject: str

    total_marks: float
    marks_obtained: float
    percentage: float

    passing_marks: float
    status: str
    evaluated_at: datetime

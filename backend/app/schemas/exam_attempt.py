
from pydantic import BaseModel, Field
from datetime import datetime


class ExamAttemptCreate(BaseModel):
    exam_id: int = Field(gt=0)


class ExamAttemptResponse(BaseModel):
    attempt_id: int
    student_id: int
    exam_id: int
    started_at: datetime
    submitted_at: datetime | None
    status: str

    class Config:
        from_attributes = True


class ExamStudentAttemptResponse(BaseModel):
    attempt_id: int
    student_id: int
    student_name: str
    student_email: str
    status: str
    started_at: datetime
    submitted_at: datetime | None
    total_marks: float | None
    marks_obtained: float | None


# Response used to restore an active examination
class ActiveExamAttemptResponse(BaseModel):
    attempt_id: int
    exam_id: int
    started_at: datetime
    duration_minutes: int
    exam_end_time: datetime
    status: str

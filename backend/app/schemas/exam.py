from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime


# CREATE EXAM
class ExamCreate(BaseModel):
    title: str = Field(min_length=1, max_length=150)
    subject: str = Field(min_length=1, max_length=100)
    duration_minutes: int = Field(gt=0)
    total_marks: float = Field(gt=0)
    passing_marks: float = Field(gt=0)
    start_time: datetime
    end_time: datetime

    class_id: int = Field(gt=0)
    section_id: int | None = Field(default=None, gt=0)


# EXAM RESPONSE
class ExamResponse(BaseModel):
    exam_id: int
    title: str
    subject: str
    duration_minutes: int
    total_marks: float
    passing_marks: float
    start_time: datetime
    end_time: datetime
    is_active: bool
    class_id: int | None = None
    section_id: int | None = None

    model_config = ConfigDict(from_attributes=True)


# UPDATE EXAM
class ExamUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=150)
    subject: str | None = Field(default=None, min_length=1, max_length=100)
    duration_minutes: int | None = Field(default=None, gt=0)
    total_marks: float | None = Field(default=None, gt=0)
    passing_marks: float | None = Field(default=None, gt=0)
    start_time: datetime | None = None
    end_time: datetime | None = None
    is_active: bool | None = None
    class_id: int | None = Field(default=None, gt=0)
    section_id: int | None = Field(default=None, gt=0)
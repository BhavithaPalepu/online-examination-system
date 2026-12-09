from pydantic import BaseModel, Field


class ExamQuestionCreate(BaseModel):
    question_id: int = Field(gt=0)
    question_order: int = Field(gt=0)
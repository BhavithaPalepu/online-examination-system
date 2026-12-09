from pydantic import BaseModel, Field, ConfigDict, model_validator
from datetime import datetime


# SUBMIT STUDENT ANSWER
class StudentCreate(BaseModel):

    attempt_id: int = Field(gt=0)
    question_id: int = Field(gt=0)

    selected_option_id: int | None = Field(default=None, gt=0)
    answer_text: str | None = None

    @model_validator(mode="after")
    def validate_answer(self):

        has_option = self.selected_option_id is not None
        has_text = self.answer_text is not None

        if has_option == has_text:
            raise ValueError(
                "Provide either selected_option_id or answer_text, not both"
            )

        if has_text and not self.answer_text.strip():
            raise ValueError("Answer text cannot be empty")

        return self


# STUDENT ANSWER RESPONSE
class StudentAnswerResponse(BaseModel):

    answer_id: int
    attempt_id: int
    question_id: int
    selected_option_id: int | None = None
    answer_text: str | None = None
    answered_at: datetime

    model_config = ConfigDict(from_attributes=True)
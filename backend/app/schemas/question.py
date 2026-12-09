from pydantic import BaseModel, Field, ConfigDict, model_validator
from typing import Literal


class QuestionOptionCreate(BaseModel):
    option_text: str = Field(min_length=1, max_length=500)
    is_correct: bool = False


# CREATE QUESTION
class QuestionCreate(BaseModel):
    question_text: str = Field(min_length=1)
    question_type: Literal["MCQ", "TRUE_FALSE", "FILL_IN_THE_BLANK"]
    subject: str = Field(min_length=1, max_length=100)
    marks: float = Field(gt=0)

    options: list[QuestionOptionCreate] = Field(default_factory=list)
    correct_answer: str | None = None

    @model_validator(mode="after")
    def validate_question(self):

        if self.question_type == "MCQ":
            if len(self.options) < 2:
                raise ValueError("MCQ must have at least two options")

            if sum(option.is_correct for option in self.options) != 1:
                raise ValueError("MCQ must have exactly one correct option")

            if self.correct_answer is not None:
                raise ValueError("MCQ must use options for its correct answer")

        elif self.question_type == "TRUE_FALSE":
            if len(self.options) != 2:
                raise ValueError("True/False must have exactly two options")

            if sum(option.is_correct for option in self.options) != 1:
                raise ValueError("True/False must have exactly one correct option")

        elif self.question_type == "FILL_IN_THE_BLANK":
            if not self.correct_answer or not self.correct_answer.strip():
                raise ValueError("Fill in the blank requires a correct answer")

            if self.options:
                raise ValueError("Fill in the blank cannot have options")

        return self


# OPTION RESPONSE
class QuestionOptionResponse(BaseModel):
    option_id: int
    option_text: str
    is_correct: bool
    model_config = ConfigDict(from_attributes=True)


# QUESTION RESPONSE
class QuestionResponse(BaseModel):
    question_id: int
    question_text: str
    question_type: str
    subject: str
    marks: float
    is_active: bool
    correct_answer: str | None = None
    options: list[QuestionOptionResponse]

    model_config = ConfigDict(from_attributes=True)


# UPDATE QUESTION
class QuestionUpdate(BaseModel):
    question_text: str | None = Field(default=None, min_length=1)
    question_type: Literal["MCQ", "TRUE_FALSE", "FILL_IN_THE_BLANK"] | None = None
    subject: str | None = Field(default=None, min_length=1, max_length=100)
    marks: float | None = Field(default=None, gt=0)
    is_active: bool | None = None
    options: list[QuestionOptionCreate] | None = None
    correct_answer: str | None = None
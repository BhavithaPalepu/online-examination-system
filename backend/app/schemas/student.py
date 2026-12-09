from typing import Annotated

from pydantic import BaseModel, EmailStr, Field, StringConstraints,ConfigDict,model_validator


class StudentCreate(BaseModel):
    name: Annotated[str,
        StringConstraints(strip_whitespace=True,
            min_length=1,max_length=100)]

    email: EmailStr = Field(max_length=150)
class StudentResponse(BaseModel):
    student_id:int
    name:str
    email:EmailStr
    is_active:bool
    class_id: int | None = None
    section_id: int | None = None
    model_config=ConfigDict(from_attributes=True)

class StudentUpdate(BaseModel):
    name: Annotated[
        str,
        StringConstraints(strip_whitespace=True,min_length=1,max_length=100)] | None = None
    email: EmailStr | None = Field(default=None,max_length=150)
    is_active: bool | None = None
    @model_validator(mode="after")
    def validate_update_fields(self):

        for field in self.model_fields_set:
            if getattr(self, field) is None:
                raise ValueError(f"{field} cannot be null")

        return self


class StudentRegister(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8)
    class_id: int = Field(gt=0)
    section_id: int = Field(gt=0)


class StudentLogin(BaseModel):
    email: EmailStr
    password: str


class StudentClassUpdate(BaseModel):
    class_id: int = Field(gt=0)
    section_id: int = Field(gt=0)

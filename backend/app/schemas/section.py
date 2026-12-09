from pydantic import BaseModel,Field,ConfigDict
class SectionCreate(BaseModel):
    section_name:str=Field(min_length=1,max_length=20)
    class_id:int=Field(gt=0)

class SectionResponse(BaseModel):
    section_id:int
    section_name:str
    class_id:int
    is_active:bool
    model_config=ConfigDict(from_attributes=True)
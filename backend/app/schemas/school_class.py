from pydantic import BaseModel,Field,ConfigDict
class SchoolClassCreate(BaseModel):
    class_name:str =Field(min_length=1,max_length=100)

class SchoolClassResponse(BaseModel):
    class_id:int
    class_name:str
    is_active:bool
    model_config=ConfigDict(from_attibutes=True)
    
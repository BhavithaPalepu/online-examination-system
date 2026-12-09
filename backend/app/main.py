from fastapi import FastAPI
from app.routes.student import router as student_router
from app.routes.question import router as question_router
from app.routes.exam import router as exam_router
from app.routes.exam_attempt import router as exam_attempt_router
from app.routes.student_answer import router as student_answer_router
from app.routes.auth import router as auth_router
from app.routes.school_class import router as school_class_router
from app.routes.section import router as section_router
from fastapi.middleware.cors import CORSMiddleware
app = FastAPI(
    title="Online Examination System",
    description="Backend API for the Online Examination System",
    version="1.0.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:1234"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(student_router)
app.include_router(question_router)
app.include_router(exam_router)
app.include_router(exam_attempt_router)
app.include_router(student_answer_router)
app.include_router(auth_router)
app.include_router(school_class_router)
app.include_router(section_router)

@app.get("/")
def home():
    return { "message": "Online Examination System API is running"}
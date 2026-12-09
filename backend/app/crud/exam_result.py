
from datetime import datetime

from app.models.exam_attempt import ExamAttempt
from app.models.exam_question import ExamQuestion
from app.models.question import Question
from app.models.question_option import QuestionOption
from app.models.student_answer import StudentAnswer
from app.models.exam_result import ExamResult
from app.schemas.exam_result import StudentDetailedResultResponse
from app.models.exam import Exam


# Normalize answers by ignoring case and extra spaces
def normalize_answer(value):
    return " ".join(value.strip().casefold().split())


def evaluate_exam(db, attempt_id):

    # 1. Find exam attempt
    attempt = db.query(ExamAttempt).filter(
        ExamAttempt.attempt_id == attempt_id
    ).first()

    if attempt is None:
        return "ATTEMPT_NOT_FOUND"

    if attempt.status != "SUBMITTED":
        return "ATTEMPT_NOT_SUBMITTED"

    # 2. Check whether result already exists
    existing_result = db.query(ExamResult).filter(
        ExamResult.attempt_id == attempt_id
    ).first()

    if existing_result:
        return "RESULT_ALREADY_EXISTS"

    # 3. Get all questions belonging to this exam
    exam_questions = db.query(ExamQuestion).filter(
        ExamQuestion.exam_id == attempt.exam_id
    ).all()

    total_marks = 0
    marks_obtained = 0

    # 4. Evaluate each question
    for exam_question in exam_questions:

        question = db.query(Question).filter(
            Question.question_id == exam_question.question_id
        ).first()

        if question is None:
            continue

        total_marks += question.marks

        # Find student's answer
        answer = db.query(StudentAnswer).filter(
            StudentAnswer.attempt_id == attempt_id,
            StudentAnswer.question_id == question.question_id
        ).first()

        # Unanswered question receives zero marks
        if answer is None:
            continue

        # MCQ and True/False evaluation
        if question.question_type in ["MCQ", "TRUE_FALSE"]:

            correct_option = db.query(QuestionOption).filter(
                QuestionOption.question_id == question.question_id,
                QuestionOption.is_correct == True
            ).first()

            if (
                correct_option
                and answer.selected_option_id == correct_option.option_id
            ):
                marks_obtained += question.marks

        # Fill in the Blank evaluation
        elif question.question_type == "FILL_IN_THE_BLANK":

            if (
                answer.answer_text
                and question.correct_answer
                and normalize_answer(answer.answer_text)
                == normalize_answer(question.correct_answer)
            ):
                marks_obtained += question.marks

    # 5. Save result
    result = ExamResult(
        attempt_id=attempt_id,
        total_marks=total_marks,
        marks_obtained=marks_obtained,
        evaluated_at=datetime.now()
    )

    db.add(result)
    db.commit()
    db.refresh(result)

    return result


def get_exam_result(db, attempt_id):

    result = db.query(ExamResult).filter(
        ExamResult.attempt_id == attempt_id
    ).first()

    return result



def get_detailed_exam_result(db, attempt_id):

    # 1. Get saved result
    result = db.query(ExamResult).filter(
        ExamResult.attempt_id == attempt_id
    ).first()

    if result is None:
        return None

    # 2. Get exam attempt
    attempt = db.query(ExamAttempt).filter(
        ExamAttempt.attempt_id == attempt_id
    ).first()

    if attempt is None:
        return None

    # 3. Get all exam questions
    exam_questions = db.query(ExamQuestion).filter(
        ExamQuestion.exam_id == attempt.exam_id
    ).all()

    total_questions = 0
    correct_answers = 0
    wrong_answers = 0
    unanswered = 0

    question_details = []

    # 4. Process every question
    for exam_question in exam_questions:

        question = db.query(Question).filter(
            Question.question_id == exam_question.question_id
        ).first()

        if question is None:
            continue

        total_questions += 1

        # Get student's answer
        answer = db.query(StudentAnswer).filter(
            StudentAnswer.attempt_id == attempt_id,
            StudentAnswer.question_id == question.question_id
        ).first()

        # Get all options
        options = db.query(QuestionOption).filter(
            QuestionOption.question_id == question.question_id
        ).all()

        student_answer = None
        correct_answer = None
        is_correct = None
        question_marks_obtained = 0

        # MCQ and TRUE/FALSE
        if question.question_type in ["MCQ", "TRUE_FALSE"]:

            correct_option = next(
                (option for option in options if option.is_correct),
                None
            )

            if correct_option:
                correct_answer = correct_option.option_text

            if answer and answer.selected_option_id:

                selected_option = next(
                    (
                        option for option in options
                        if option.option_id == answer.selected_option_id
                    ),
                    None
                )

                if selected_option:
                    student_answer = selected_option.option_text

                if (
                    correct_option
                    and answer.selected_option_id == correct_option.option_id
                ):
                    is_correct = True

        # Fill in the Blank
        elif question.question_type == "FILL_IN_THE_BLANK":

            correct_answer = question.correct_answer

            if answer:
                student_answer = answer.answer_text

                if (
                    answer.answer_text
                    and question.correct_answer
                    and normalize_answer(answer.answer_text)
                    == normalize_answer(question.correct_answer)
                ):
                    is_correct = True

        # Calculate question status and marks
        if answer is None or student_answer is None:
            unanswered += 1

        elif is_correct:
            correct_answers += 1
            question_marks_obtained = question.marks

        else:
            wrong_answers += 1

        # Save individual question details
        question_details.append({
            "question_id": question.question_id,
            "question_text": question.question_text,
            "question_type": question.question_type,
            "marks": question.marks,
            "student_answer": student_answer,
            "correct_answer": correct_answer,
            "is_correct": is_correct,
            "marks_obtained": question_marks_obtained,
            "options": [
                {
                    "option_id": option.option_id,
                    "option_text": option.option_text,
                    "is_correct": option.is_correct
                }
                for option in options
            ]
        })

    # 5. Return complete result
    return {
        "result_id": result.result_id,
        "attempt_id": result.attempt_id,
        "total_marks": result.total_marks,
        "marks_obtained": result.marks_obtained,
        "total_questions": total_questions,
        "correct_answers": correct_answers,
        "wrong_answers": wrong_answers,
        "unanswered": unanswered,
        "evaluated_at": result.evaluated_at,
        "questions": question_details
    }


def get_exam_result_analysis(db, exam_id):

    # 1. Find exam
    exam = db.query(Exam).filter(
        Exam.exam_id == exam_id
    ).first()

    if exam is None:
        return "EXAM_NOT_FOUND"

    # 2. Get all evaluated results for this exam
    results = db.query(ExamResult).join(
        ExamAttempt,
        ExamResult.attempt_id == ExamAttempt.attempt_id
    ).filter(
        ExamAttempt.exam_id == exam_id
    ).all()

    # 3. Handle exams without evaluated results
    if not results:
        return {
            "exam_id": exam_id,
            "passing_marks": exam.passing_marks,
            "total_evaluated_students": 0,
            "average_marks": 0,
            "highest_marks": 0,
            "lowest_marks": 0,
            "passed_students": 0,
            "failed_students": 0
        }

    # 4. Collect marks obtained by students
    marks_list = [
        result.marks_obtained
        for result in results
    ]

    # 5. Calculate statistics
    total_students = len(marks_list)

    average_marks = sum(marks_list) / total_students

    highest_marks = max(marks_list)

    lowest_marks = min(marks_list)

    # 6. Calculate pass and fail counts
    passed_students = sum(
        1 for marks in marks_list
        if marks >= exam.passing_marks
    )

    failed_students = total_students - passed_students

    # 7. Return analysis
    return {
        "exam_id": exam_id,
        "passing_marks": exam.passing_marks,
        "total_evaluated_students": total_students,
        "average_marks": round(average_marks, 2),
        "highest_marks": highest_marks,
        "lowest_marks": lowest_marks,
        "passed_students": passed_students,
        "failed_students": failed_students
    }

# GET ALL PREVIOUS RESULTS FOR ONE STUDENT
def get_student_result_history(db, student_id):

    results = db.query(
        ExamResult,
        ExamAttempt,
        Exam
    ).join(
        ExamAttempt,
        ExamResult.attempt_id == ExamAttempt.attempt_id
    ).join(
        Exam,
        ExamAttempt.exam_id == Exam.exam_id
    ).filter(
        ExamAttempt.student_id == student_id
    ).order_by(
        ExamResult.evaluated_at.desc()
    ).all()

    history = []

    for result, attempt, exam in results:

        percentage = (
            (result.marks_obtained / result.total_marks) * 100
            if result.total_marks > 0
            else 0
        )

        status = (
            "PASSED"
            if result.marks_obtained >= exam.passing_marks
            else "FAILED"
        )

        history.append({
            "result_id": result.result_id,
            "attempt_id": result.attempt_id,
            "exam_id": exam.exam_id,
            "exam_title": exam.title,
            "subject": exam.subject,
            "total_marks": result.total_marks,
            "marks_obtained": result.marks_obtained,
            "percentage": round(percentage, 2),
            "passing_marks": exam.passing_marks,
            "status": status,
            "evaluated_at": result.evaluated_at
        })

    return history

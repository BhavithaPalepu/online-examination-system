import { apiRequest } from "./api";

// Get questions attached to an exam
export async function getExamQuestions(examId) {
    return await apiRequest(`/exams/${examId}/questions/`);
}

// Create a new question with options
export async function createQuestion(questionData) {
    return await apiRequest("/questions/", {
        method: "POST",
        body: JSON.stringify(questionData)
    });
}

// Attach an existing question to an exam
export async function addQuestionToExam(examId, questionId, questionOrder) {
    return await apiRequest(`/exams/${examId}/questions/`, {
        method: "POST",
        body: JSON.stringify({
            question_id: questionId,
            question_order: questionOrder
        })
    });
} 
// Get one question by ID
export async function getQuestionById(questionId) {
    return await apiRequest(`/questions/${questionId}`);
}

// Update a question
export async function updateQuestion(questionId, questionData) {
    return await apiRequest(`/questions/${questionId}`, {
        method: "PATCH",
        body: JSON.stringify(questionData)
    });
}

// Delete a question
export async function deleteQuestion(questionId) {
    return await apiRequest(`/questions/${questionId}`, {
        method: "DELETE"
    });
}
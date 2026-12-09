
import { apiRequest } from "./api";

// Submit exam
export async function submitExam(attemptId) {
    return await apiRequest(`/exam-attempts/${attemptId}/submit`, {
        method: "POST"
    });
}

// Evaluate submitted exam
export async function evaluateExam(attemptId) {
    return await apiRequest(`/exam-attempts/${attemptId}/evaluate`, {
        method: "POST"
    });
}

// Get exam result
export async function getExamResult(attemptId) {
    return await apiRequest(`/exam-attempts/${attemptId}/result`);
}


export async function getActiveAttempt() {
    return await apiRequest("/exam-attempts/active", {
        method: "GET"
    });
}
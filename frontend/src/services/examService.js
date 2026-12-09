
import { apiRequest } from "./api";

// Create a new examination
export async function createExam(examData) {
    return await apiRequest("/exams/", {
        method: "POST",
        body: JSON.stringify(examData)
    });
}

// Start an examination
export async function startExam(examId) {
    return await apiRequest("/exam-attempts/", {
        method: "POST",
        body: JSON.stringify({
            exam_id: examId
        })
    });
}


import { apiRequest } from "./api";

export async function submitAnswer(
    attemptId,
    questionId,
    answer
) {
    const payload = {
        attempt_id: attemptId,
        question_id: questionId
    };

    if (typeof answer === "number") {
        payload.selected_option_id = answer;
    } else {
        payload.answer_text = answer;
    }

    return await apiRequest("/student-answers/", {
        method: "POST",
        body: JSON.stringify(payload)
    });
}
export async function getStudentAnswers(attemptId) {
    return await apiRequest(`/student-answers/${attemptId}`);
}
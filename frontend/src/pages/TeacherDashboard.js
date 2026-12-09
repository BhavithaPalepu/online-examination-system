
import { useEffect, useState } from "react";

import { apiRequest } from "../services/api";
import { addQuestionToExam } from "../services/questionService";

import CreateExam from "./CreateExam";
import CreateQuestion from "./CreateQuestion";
import EditExam from "./EditExam";
import EditQuestion from "./EditQuestion";

import "./Dashboard.css";

function TeacherDashboard({ onLogout }) {
    const [teacher, setTeacher] = useState(null);
    const [exams, setExams] = useState([]);

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [showCreateExam, setShowCreateExam] = useState(false);
    const [showCreateQuestion, setShowCreateQuestion] = useState(false);

    const [selectedExam, setSelectedExam] = useState("");
    const [examQuestions, setExamQuestions] = useState([]);

    const [deactivatedQuestions, setDeactivatedQuestions] = useState([]);
    const [showDeactivatedQuestions, setShowDeactivatedQuestions] = useState(false);

    const [studentAttempts, setStudentAttempts] = useState([]);
    const [showResults, setShowResults] = useState(false);
    const [resultsLoading, setResultsLoading] = useState(false);

    const [examAnalysis, setExamAnalysis] = useState(null);
    const [analysisLoading, setAnalysisLoading] = useState(false);

    const [selectedAttempt, setSelectedAttempt] = useState(null);
    const [detailedResult, setDetailedResult] = useState(null);
    const [detailLoading, setDetailLoading] = useState(false);

    const [editingExam, setEditingExam] = useState(null);
    const [editingQuestion, setEditingQuestion] = useState(null);
    const [statusUpdating, setStatusUpdating] = useState(false);

    const selectedExamData = exams.find(
        exam => exam.exam_id === Number(selectedExam)
    );

    useEffect(() => {
        fetchDashboard();
    }, []);

    async function fetchDashboard() {
        try {
            const teacherData = await apiRequest("/auth/me");
            setTeacher(teacherData);

            const examData = await apiRequest("/exams/");
            setExams(examData);
        } catch (error) {
            setError(error.message);
        }
    }

    function resetResults() {
        setStudentAttempts([]);
        setShowResults(false);
        setResultsLoading(false);
        setExamAnalysis(null);
        setAnalysisLoading(false);
        setSelectedAttempt(null);
        setDetailedResult(null);
        setDetailLoading(false);
    }

    function returnToDashboard() {
        setShowCreateExam(false);
        setShowCreateQuestion(false);
        setEditingExam(null);
        setEditingQuestion(null);
        setError("");
        setMessage("");
    }

    async function handleSelectExam(event) {
        const examId = event.target.value;

        setSelectedExam(examId);
        setExamQuestions([]);
        resetResults();
        setMessage("");
        setError("");

        if (!examId) return;

        try {
            const questions = await apiRequest(
                `/exams/${examId}/questions/`
            );

            setExamQuestions(questions);
        } catch (error) {
            setError(error.message);
        }
    }

    async function fetchStudentResults() {
        if (!selectedExam) {
            setError("Please select an exam.");
            return;
        }

        setResultsLoading(true);
        setAnalysisLoading(true);
        setError("");
        setMessage("");
        setShowResults(true);

        setSelectedAttempt(null);
        setDetailedResult(null);
        setExamAnalysis(null);

        try {
            const data = await apiRequest(
                `/exam-attempts/exam/${selectedExam}/student-attempts`
            );

            setStudentAttempts(data);

            try {
                const analysis = await apiRequest(
                    `/exam-attempts/teacher/exam/${selectedExam}/analysis`
                );

                setExamAnalysis(analysis);
            } catch (analysisError) {
                setExamAnalysis(null);
                setError(
                    `Could not load exam analysis: ${analysisError.message}`
                );
            } finally {
                setAnalysisLoading(false);
            }
        } catch (error) {
            setError(error.message);
            setStudentAttempts([]);
        } finally {
            setResultsLoading(false);
        }
    }

    async function fetchDetailedResult(attemptId) {
        setDetailLoading(true);
        setError("");
        setDetailedResult(null);
        setSelectedAttempt(attemptId);

        try {
            const data = await apiRequest(
                `/exam-attempts/teacher/${attemptId}/detailed-result`
            );

            setDetailedResult(data);
        } catch (error) {
            setError(error.message);
        } finally {
            setDetailLoading(false);
        }
    }

    function handleExamCreated(exam) {
        setSelectedExam(String(exam.exam_id));
        setExamQuestions([]);
        resetResults();

        setShowCreateExam(false);
        setShowCreateQuestion(true);

        setMessage(
            `Exam "${exam.title}" created. Now add its questions.`
        );

        fetchDashboard();
    }

    async function handleQuestionCreated(question) {
        try {
            if (!selectedExam) {
                setMessage(
                    `Question ${question.question_id} created. Select an exam to attach it.`
                );
                return;
            }

            const nextOrder = examQuestions.length + 1;

            await addQuestionToExam(
                Number(selectedExam),
                question.question_id,
                nextOrder
            );

            const updatedQuestions = await apiRequest(
                `/exams/${selectedExam}/questions/`
            );

            setExamQuestions(updatedQuestions);

            setMessage(
                `Question ${question.question_id} created and attached successfully!`
            );
        } catch (error) {
            setError(error.message);
        }
    }

    function handleEditExam(exam) {
        setEditingExam(exam);
        setError("");
        setMessage("");
    }

    function handleExamUpdated(updatedExam) {
        setExams(previous =>
            previous.map(exam =>
                exam.exam_id === updatedExam.exam_id
                    ? updatedExam
                    : exam
            )
        );

        setEditingExam(null);
        setMessage("Exam updated successfully!");
    }

    function handleEditQuestion(question) {
        setEditingQuestion(question.question_id);
        setError("");
        setMessage("");
    }

    async function handleQuestionUpdated() {
        try {
            const updatedQuestions = await apiRequest(
                `/exams/${selectedExam}/questions/`
            );

            setExamQuestions(updatedQuestions);
            setEditingQuestion(null);
            setMessage("Question updated successfully!");
        } catch (error) {
            setError(error.message);
        }
    }

    async function handleDeleteQuestion(question) {
        const confirmed = window.confirm(
            "Are you sure you want to deactivate this question? It will no longer be available for future use."
        );

        if (!confirmed) return;

        setError("");
        setMessage("");

        try {
            await apiRequest(
                `/questions/${question.question_id}`,
                { method: "DELETE" }
            );

            const updatedQuestions = await apiRequest(
                `/exams/${selectedExam}/questions/`
            );

            setExamQuestions(updatedQuestions);
            setMessage("Question deactivated successfully!");
        } catch (error) {
            setError(error.message);
        }
    }

    async function fetchDeactivatedQuestions() {
        setError("");
        setMessage("");

        try {
            const data = await apiRequest("/questions/deactivated");

            setDeactivatedQuestions(data);
            setShowDeactivatedQuestions(true);
        } catch (error) {
            setError(error.message);
        }
    }

    async function handleRestoreQuestion(question) {
        const confirmed = window.confirm(
            "Are you sure you want to restore this question?"
        );

        if (!confirmed) return;

        setError("");
        setMessage("");

        try {
            await apiRequest(
                `/questions/${question.question_id}/restore`,
                { method: "PATCH" }
            );

            setDeactivatedQuestions(previous =>
                previous.filter(
                    item => item.question_id !== question.question_id
                )
            );

            if (selectedExam) {
                const updatedQuestions = await apiRequest(
                    `/exams/${selectedExam}/questions/`
                );

                setExamQuestions(updatedQuestions);
            }

            setMessage("Question restored successfully!");
        } catch (error) {
            setError(error.message);
        }
    }

    async function handleToggleExamStatus() {
        const exam = selectedExamData;

        if (!exam) {
            setError("Please select an exam.");
            return;
        }

        const newStatus = !exam.is_active;

        const confirmed = window.confirm(
            `Are you sure you want to ${newStatus ? "activate" : "deactivate"} this exam?`
        );

        if (!confirmed) return;

        setStatusUpdating(true);
        setError("");
        setMessage("");

        try {
            const updatedExam = await apiRequest(
                `/exams/${exam.exam_id}`,
                {
                    method: "PATCH",
                    body: JSON.stringify({
                        is_active: newStatus
                    })
                }
            );

            setExams(previous =>
                previous.map(item =>
                    item.exam_id === updatedExam.exam_id
                        ? updatedExam
                        : item
                )
            );

            setMessage(
                `Exam ${newStatus ? "activated" : "deactivated"} successfully!`
            );
        } catch (error) {
            setError(error.message);
        } finally {
            setStatusUpdating(false);
        }
    }

    if (error && !teacher) {
        return (
            <div className="dashboard-status">
                <p className="dashboard-error">Error: {error}</p>
            </div>
        );
    }

    if (!teacher) {
        return (
            <div className="dashboard-status">
                <p>Loading teacher dashboard...</p>
            </div>
        );
    }

    if (editingExam) {
        return (
            <div className="dashboard-page">
                <button
                    className="back-button"
                    onClick={returnToDashboard}
                >
                    ← Back to Dashboard
                </button>

                <EditExam
                    exam={editingExam}
                    onExamUpdated={handleExamUpdated}
                    onCancel={returnToDashboard}
                />
            </div>
        );
    }

    if (editingQuestion) {
        return (
            <div className="dashboard-page">
                <button
                    className="back-button"
                    onClick={returnToDashboard}
                >
                    ← Back to Dashboard
                </button>

                <EditQuestion
                    questionId={editingQuestion}
                    onQuestionUpdated={handleQuestionUpdated}
                    onCancel={returnToDashboard}
                />
            </div>
        );
    }

    if (showCreateExam) {
        return (
            <div className="dashboard-page">
                <button
                    className="back-button"
                    onClick={returnToDashboard}
                >
                    ← Back to Dashboard
                </button>

                <CreateExam onExamCreated={handleExamCreated} />
            </div>
        );
    }

    if (showCreateQuestion) {
        return (
            <div className="dashboard-page">
                <button
                    className="back-button"
                    onClick={returnToDashboard}
                >
                    ← Back to Dashboard
                </button>

                <CreateQuestion
                    onQuestionCreated={handleQuestionCreated}
                />
            </div>
        );
    }

    return (
        <div className="dashboard-page">
            <header className="dashboard-topbar">
                <div className="dashboard-brand">
                    <h1>Online Examination</h1>
                    <p>Teacher Dashboard</p>
                </div>

                <div className="header-actions">
                    <div className="student-profile">
                        <div className="student-avatar">
                            {teacher.name?.charAt(0).toUpperCase()}
                        </div>

                        <div>
                            <strong>{teacher.name}</strong>
                            <span>{teacher.email}</span>
                        </div>
                    </div>

                    <button
                        className="logout-button"
                        onClick={onLogout}
                    >
                        Logout
                    </button>
                </div>
            </header>

            <main className="dashboard-content">
                <section className="welcome-section">
                    <div>
                        <h2>Welcome, {teacher.name}!</h2>
                        <p>
                            Manage your examinations, questions and student
                            performance from one place.
                        </p>
                    </div>
                </section>

                {message && (
                    <div className="dashboard-message">
                        <span>{message}</span>
                        <button
                            className="alert-close-button"
                            onClick={() => setMessage("")}
                            aria-label="Dismiss message"
                        >
                            ×
                        </button>
                    </div>
                )}

                {error && (
                    <div className="dashboard-error">
                        <span>{error}</span>
                        <button
                            className="alert-close-button"
                            onClick={() => setError("")}
                            aria-label="Dismiss error"
                        >
                            ×
                        </button>
                    </div>
                )}

                <section className="dashboard-section">
                    <div className="section-heading">
                        <div>
                            <h2>Exam Management</h2>
                            <p className="section-description">
                                Create examinations and build your question
                                bank.
                            </p>
                        </div>
                    </div>

                    <div className="management-grid">
                        <div className="management-card">
                            <div className="management-icon">📝</div>
                            <h3>Create New Exam</h3>
                            <p>
                                Create an examination with its subject,
                                duration, passing marks and total marks.
                            </p>

                            <button
                                className="primary-button"
                                onClick={() => {
                                    setError("");
                                    setMessage("");
                                    setShowCreateExam(true);
                                }}
                            >
                                Create Exam
                            </button>
                        </div>

                        <div className="management-card">
                            <div className="management-icon">📚</div>
                            <h3>Create Question</h3>
                            <p>
                                Add MCQ, True/False or Fill-in-the-Blank
                                questions to your question bank.
                            </p>

                            <button
                                className="secondary-button"
                                onClick={() => {
                                    setError("");
                                    setMessage("");
                                    setShowCreateQuestion(true);
                                }}
                            >
                                Create Question
                            </button>
                        </div>
                    </div>
                </section>

                <section className="dashboard-section attach-section">
                    <div className="section-heading">
                        <div>
                            <h2>Exam & Question Management</h2>
                            <p className="section-description">
                                Select an examination to manage its questions,
                                status and results.
                            </p>
                        </div>

                        <button
                            className="secondary-button"
                            onClick={() => {
                                if (showDeactivatedQuestions) {
                                    setShowDeactivatedQuestions(false);
                                } else {
                                    fetchDeactivatedQuestions();
                                }
                            }}
                        >
                            {showDeactivatedQuestions
                                ? "Hide Deactivated Questions"
                                : "View Deactivated Questions"}
                        </button>
                    </div>

                    {showDeactivatedQuestions && (
                        <div className="attached-questions">
                            <div className="subsection-heading">
                                <h3>Deactivated Questions</h3>
                                <button
                                    className="text-button"
                                    onClick={() => setShowDeactivatedQuestions(false)}
                                >
                                    Close ×
                                </button>
                            </div>

                            {deactivatedQuestions.length === 0 ? (
                                <p>No deactivated questions found.</p>
                            ) : (
                                <div className="question-list">
                                    {deactivatedQuestions.map(question => (
                                        <div
                                            className="attached-question"
                                            key={question.question_id}
                                        >
                                            <p>{question.question_text}</p>

                                            <span>
                                                {question.question_type} |{" "}
                                                {question.marks} marks
                                            </span>

                                            <div className="question-actions">
                                                <button
                                                    className="primary-button"
                                                    onClick={() =>
                                                        handleRestoreQuestion(question)
                                                    }
                                                >
                                                    Restore Question
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    <div className="exam-control-panel">
                        <label htmlFor="teacher-exam-select">
                            Select Examination
                        </label>

                        <select
                            id="teacher-exam-select"
                            className="exam-select"
                            value={selectedExam}
                            onChange={handleSelectExam}
                        >
                            <option value="">Select an Exam</option>

                            {exams.map(exam => (
                                <option
                                    key={exam.exam_id}
                                    value={exam.exam_id}
                                >
                                    {exam.title} (ID: {exam.exam_id}) -{" "}
                                    {exam.is_active ? "Active" : "Inactive"}
                                </option>
                            ))}
                        </select>

                        {selectedExamData && (
                            <div className="exam-action-buttons">
                                <button
                                    className="secondary-button"
                                    onClick={() =>
                                        handleEditExam(selectedExamData)
                                    }
                                >
                                    Edit Exam
                                </button>

                                <button
                                    className={
                                        selectedExamData.is_active
                                            ? "danger-button"
                                            : "secondary-button"
                                    }
                                    onClick={handleToggleExamStatus}
                                    disabled={statusUpdating}
                                >
                                    {statusUpdating
                                        ? "Updating..."
                                        : selectedExamData.is_active
                                            ? "Deactivate Exam"
                                            : "Activate Exam"}
                                </button>

                                <button
                                    className="primary-button"
                                    onClick={fetchStudentResults}
                                >
                                    View Student Results
                                </button>
                            </div>
                        )}
                    </div>

                    {selectedExam && (
                        <div className="attached-questions">
                            <div className="subsection-heading">
                                <h3>Questions in Selected Exam</h3>
                                <span className="item-count">
                                    {examQuestions.length} questions
                                </span>
                            </div>

                            {examQuestions.length === 0 ? (
                                <p>No questions attached yet.</p>
                            ) : (
                                <div className="question-list">
                                    {examQuestions.map(question => (
                                        <div
                                            className="attached-question"
                                            key={question.question_id}
                                        >
                                            <p>
                                                <strong>
                                                    {question.question_order}.
                                                </strong>{" "}
                                                {question.question_text}
                                            </p>

                                            <span>
                                                {question.question_type} |{" "}
                                                {question.marks} marks
                                            </span>

                                            <div className="question-actions">
                                                <button
                                                    className="secondary-button"
                                                    onClick={() =>
                                                        handleEditQuestion(question)
                                                    }
                                                >
                                                    Edit Question
                                                </button>

                                                <button
                                                    className="danger-button"
                                                    onClick={() =>
                                                        handleDeleteQuestion(question)
                                                    }
                                                >
                                                    Deactivate
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {showResults && (
                        <div className="results-panel">
                            <div className="subsection-heading">
                                <h3>Student Results & Performance</h3>

                                <button
                                    className="text-button"
                                    onClick={() => resetResults()}
                                >
                                    Close Results ×
                                </button>
                            </div>

                            <div className="attached-questions">
                                <h3>Exam Performance Analysis</h3>

                                {analysisLoading ? (
                                    <p>Loading exam analysis...</p>
                                ) : examAnalysis ? (
                                    <div className="result-summary">
                                        <h4>Overall Performance</h4>

                                        <div className="analysis-grid">
                                            <div className="analysis-card">
                                                <span>Evaluated Students</span>
                                                <strong>
                                                    {examAnalysis.total_evaluated_students}
                                                </strong>
                                            </div>

                                            <div className="analysis-card">
                                                <span>Passing Marks</span>
                                                <strong>
                                                    {examAnalysis.passing_marks}
                                                </strong>
                                            </div>

                                            <div className="analysis-card">
                                                <span>Average Marks</span>
                                                <strong>
                                                    {examAnalysis.average_marks}
                                                </strong>
                                            </div>

                                            <div className="analysis-card">
                                                <span>Highest Marks</span>
                                                <strong>
                                                    {examAnalysis.highest_marks}
                                                </strong>
                                            </div>

                                            <div className="analysis-card">
                                                <span>Lowest Marks</span>
                                                <strong>
                                                    {examAnalysis.lowest_marks}
                                                </strong>
                                            </div>

                                            <div className="analysis-card">
                                                <span>Passed Students</span>
                                                <strong>
                                                    {examAnalysis.passed_students}
                                                </strong>
                                            </div>

                                            <div className="analysis-card">
                                                <span>Failed Students</span>
                                                <strong>
                                                    {examAnalysis.failed_students}
                                                </strong>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <p>Exam analysis is not available.</p>
                                )}
                            </div>

                            <div className="attached-questions">
                                <h3>Student Examination Results</h3>

                                {resultsLoading ? (
                                    <p>Loading student results...</p>
                                ) : studentAttempts.length === 0 ? (
                                    <p>
                                        No student attempts found for this exam.
                                    </p>
                                ) : (
                                    <div className="table-responsive">
                                        <table className="results-table">
                                            <thead>
                                                <tr>
                                                    <th>Student Name</th>
                                                    <th>Email</th>
                                                    <th>Status</th>
                                                    <th>Total Marks</th>
                                                    <th>Marks Obtained</th>
                                                    <th>Action</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                {studentAttempts.map(attempt => (
                                                    <tr key={attempt.attempt_id}>
                                                        <td>{attempt.student_name}</td>
                                                        <td>{attempt.student_email}</td>
                                                        <td>
                                                            <span className="attempt-status">
                                                                {attempt.status}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            {attempt.total_marks ?? "Not evaluated"}
                                                        </td>
                                                        <td>
                                                            {attempt.marks_obtained ?? "Not evaluated"}
                                                        </td>
                                                        <td>
                                                            {attempt.marks_obtained !== null &&
                                                                attempt.marks_obtained !== undefined && (
                                                                    <button
                                                                        className="secondary-button"
                                                                        onClick={() =>
                                                                            fetchDetailedResult(
                                                                                attempt.attempt_id
                                                                            )
                                                                        }
                                                                    >
                                                                        View Details
                                                                    </button>
                                                                )}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {selectedAttempt !== null && (
                        <div className="attached-questions detailed-result-panel">
                            <div className="subsection-heading">
                                <h3>Detailed Examination Result</h3>

                                <button
                                    className="text-button"
                                    onClick={() => {
                                        setSelectedAttempt(null);
                                        setDetailedResult(null);
                                        setDetailLoading(false);
                                    }}
                                >
                                    Close Details ×
                                </button>
                            </div>

                            {detailLoading ? (
                                <p>Loading detailed result...</p>
                            ) : detailedResult ? (
                                <>
                                    <div className="result-summary">
                                        <h4>Result Summary</h4>

                                        <div className="analysis-grid">
                                            <div className="analysis-card">
                                                <span>Total Marks</span>
                                                <strong>
                                                    {detailedResult.total_marks}
                                                </strong>
                                            </div>

                                            <div className="analysis-card">
                                                <span>Marks Obtained</span>
                                                <strong>
                                                    {detailedResult.marks_obtained}
                                                </strong>
                                            </div>

                                            <div className="analysis-card">
                                                <span>Total Questions</span>
                                                <strong>
                                                    {detailedResult.total_questions}
                                                </strong>
                                            </div>

                                            <div className="analysis-card">
                                                <span>Correct Answers</span>
                                                <strong>
                                                    {detailedResult.correct_answers}
                                                </strong>
                                            </div>

                                            <div className="analysis-card">
                                                <span>Wrong Answers</span>
                                                <strong>
                                                    {detailedResult.wrong_answers}
                                                </strong>
                                            </div>

                                            <div className="analysis-card">
                                                <span>Unanswered</span>
                                                <strong>
                                                    {detailedResult.unanswered}
                                                </strong>
                                            </div>
                                        </div>
                                    </div>

                                    <h4 className="question-analysis-heading">
                                        Question-wise Analysis
                                    </h4>

                                    {(detailedResult.questions ?? []).map(
                                        (question, index) => (
                                            <div
                                                className="attached-question"
                                                key={question.question_id}
                                            >
                                                <h4>Question {index + 1}</h4>

                                                <p>{question.question_text}</p>

                                                <span>
                                                    {question.question_type} |{" "}
                                                    {question.marks} marks
                                                </span>

                                                <p>
                                                    <strong>Student Answer:</strong>{" "}
                                                    {question.student_answer ?? "Not answered"}
                                                </p>

                                                <p>
                                                    <strong>Correct Answer:</strong>{" "}
                                                    {question.correct_answer ?? "Not available"}
                                                </p>

                                                <p>
                                                    <strong>Status:</strong>{" "}
                                                    {question.is_correct === null
                                                        ? "Unanswered"
                                                        : question.is_correct
                                                            ? "Correct"
                                                            : "Wrong"}
                                                </p>

                                                <p>
                                                    <strong>Marks Obtained:</strong>{" "}
                                                    {question.marks_obtained} /{" "}
                                                    {question.marks}
                                                </p>

                                                {question.options?.length > 0 && (
                                                    <div className="question-options">
                                                        <strong>Options:</strong>

                                                        {question.options.map(option => (
                                                            <p key={option.option_id}>
                                                                {option.option_text}
                                                                {option.is_correct
                                                                    ? " (Correct Answer)"
                                                                    : ""}
                                                            </p>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        )
                                    )}
                                </>
                            ) : null}
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
}

export default TeacherDashboard;

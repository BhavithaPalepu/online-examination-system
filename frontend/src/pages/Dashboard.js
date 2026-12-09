
import { useEffect, useState } from "react";

import { apiRequest } from "../services/api";
import { startExam } from "../services/examService";
import { addQuestionToExam } from "../services/questionService";

import Exam from "./Exam";
import CreateExam from "./CreateExam";
import CreateQuestion from "./CreateQuestion";

import "./Dashboard.css";

function Dashboard({onLogout}) {
    const [student, setStudent] = useState(null);
    const [exams, setExams] = useState([]);

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [activeAttempt, setActiveAttempt] = useState(null);

    const [showCreateExam, setShowCreateExam] = useState(false);
    const [showCreateQuestion, setShowCreateQuestion] = useState(false);

    const [selectedExam, setSelectedExam] = useState("");
    const [examQuestions, setExamQuestions] = useState([]);
   
    useEffect(() => {
        fetchDashboard();
    }, []);

    async function fetchDashboard() {
        try {
            const studentData = await apiRequest("/auth/me");
            setStudent(studentData);

            const examData = await apiRequest(
                "/exams/student/my-exams/"
            );

            setExams(examData);
        } catch (error) {
            setError(error.message);
        }
    }

    async function handleStartExam(examId) {
        try {
            setMessage("Starting exam...");
            setError("");

            const attempt = await startExam(examId);

            setActiveAttempt({
                examId,
                attemptId: attempt.attempt_id
            });

            setMessage("");
        } catch (error) {
            setMessage(error.message);
        }
    }

    async function handleSelectExam(event) {
        const examId = event.target.value;

        setSelectedExam(examId);
        setExamQuestions([]);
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

    function handleExamCreated(exam) {
        setSelectedExam(String(exam.exam_id));
        setExamQuestions([]);
        setShowCreateExam(false);
        setShowCreateQuestion(true);

        setMessage(
            `Exam "${exam.title}" created. Now add its questions.`
        );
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

    if (error && !student) {
        return (
            <div className="dashboard-status">
                <p className="dashboard-error">Error: {error}</p>
            </div>
        );
    }

    if (!student) {
        return (
            <div className="dashboard-status">
                <p>Loading dashboard...</p>
            </div>
        );
    }

    if (activeAttempt) {
        return (
            <Exam
                examId={activeAttempt.examId}
                attemptId={activeAttempt.attemptId}
            />
        );
    }

    if (showCreateExam) {
        return (
            <div className="dashboard-page">
                <button
                    className="back-button"
                    onClick={() => setShowCreateExam(false)}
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
                    onClick={() => setShowCreateQuestion(false)}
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
                <div>
                    <h1>Online Examination</h1>
                    <p>Student Dashboard</p>
                </div>

                <div className="header-actions">
    <div className="student-profile">
        <div className="student-avatar">
            {student.name?.charAt(0).toUpperCase()}
        </div>

        <div>
            <strong>{student.name}</strong>
            <span>{student.email}</span>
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
                        <h2>Welcome, {student.name}!</h2>
                        <p>
                            Manage your examinations and access your
                            available tests from here.
                        </p>
                    </div>
                </section>

                {message && (
                    <div className="dashboard-message">
                        {message}
                    </div>
                )}

                {error && (
                    <div className="dashboard-error">
                        {error}
                    </div>
                )}

                <section className="dashboard-section">
                    <h2>Exam Management</h2>

                    <div className="management-grid">

                        <div className="management-card">
                            <div className="management-icon">
                                📝
                            </div>

                            <h3>Create New Exam</h3>

                            <p>
                                Create an examination with its subject,
                                duration and marks.
                            </p>

                            <button
                                className="primary-button"
                                onClick={() => {
                                    setMessage("");
                                    setShowCreateExam(true);
                                }}
                            >
                                Create Exam
                            </button>
                        </div>

                        <div className="management-card">
                            <div className="management-icon">
                                📚
                            </div>

                            <h3>Create Question</h3>

                            <p>
                                Add MCQ, True/False or Fill-in-the-Blank
                                questions.
                            </p>

                            <button
                                className="secondary-button"
                                onClick={() => {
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
                    <h2>Attach Questions to Exam</h2>

                    <p className="section-description">
                        Select an exam to view its attached questions.
                    </p>

                    <select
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
                                {exam.title} (ID: {exam.exam_id})
                            </option>
                        ))}
                    </select>

                    {selectedExam && (
                        <div className="attached-questions">
                            <h3>Questions in Selected Exam</h3>

                            {examQuestions.length === 0 ? (
                                <p>No questions attached yet.</p>
                            ) : (
                                examQuestions.map(question => (
                                    <div
                                        className="attached-question"
                                        key={question.question_id}
                                    >
                                        <p>
                                            {question.question_order}.{" "}
                                            {question.question_text}
                                        </p>

                                        <span>
                                            {question.question_type} |{" "}
                                            {question.marks} marks
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </section>

                <section className="dashboard-section">
                    <div className="section-heading">
                        <div>
                            <h2>Available Exams</h2>
                            <p className="section-description">
                                Select an examination to begin.
                            </p>
                        </div>

                        <span className="exam-count">
                            {exams.length} Exams
                        </span>
                    </div>

                    {exams.length === 0 ? (
                        <div className="empty-exams">
                            <span>📋</span>
                            <h3>No Exams Available</h3>
                            <p>
                                There are currently no examinations
                                available.
                            </p>
                        </div>
                    ) : (
                        <div className="exam-grid">
                            {exams.map(exam => (
                                <div
                                    className="available-exam-card"
                                    key={exam.exam_id}
                                >
                                    <div className="exam-card-top">
                                        <span className="exam-label">
                                            EXAM
                                        </span>

                                        <span className="exam-id">
                                            ID: {exam.exam_id}
                                        </span>
                                    </div>

                                    <h3>{exam.title}</h3>

                                    <div className="exam-info">
                                        <p>
                                            <strong>Subject:</strong>{" "}
                                            {exam.subject}
                                        </p>

                                        <p>
                                            <strong>Duration:</strong>{" "}
                                            {exam.duration_minutes} minutes
                                        </p>

                                        <p>
                                            <strong>Total Marks:</strong>{" "}
                                            {exam.total_marks}
                                        </p>
                                    </div>

                                    <button
                                        className="start-exam-button"
                                        onClick={() =>
                                            handleStartExam(exam.exam_id)
                                        }
                                    >
                                        Start Exam →
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

            </main>
        </div>
    );
}

export default Dashboard;

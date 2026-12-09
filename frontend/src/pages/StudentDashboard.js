
import { useEffect, useState } from "react";

import { apiRequest } from "../services/api";
import { startExam } from "../services/examService";
import { getActiveAttempt } from "../services/examAttemptService";

import Exam from "./Exam";

import "./Dashboard.css";

function StudentDashboard({ onLogout }) {
    const [student, setStudent] = useState(null);
    const [exams, setExams] = useState([]);
    const [results, setResults] = useState([]);

    const [error, setError] = useState("");
    const [resultError, setResultError] = useState("");
    const [message, setMessage] = useState("");

    const [activeAttempt, setActiveAttempt] = useState(null);

    useEffect(() => {
        fetchDashboard();
    }, []);

    async function fetchMyResults() {
        try {
            setResultError("");

            const resultData = await apiRequest(
                "/exam-attempts/my-results"
            );

            setResults(resultData);

        } catch (error) {
            setResultError(error.message);
        }
    }

    async function fetchDashboard() {
        try {
            setError("");

            // Fetch logged-in student
            const studentData = await apiRequest("/auth/me");
            setStudent(studentData);

            // Fetch available exams
            const examData = await apiRequest(
                "/exams/student/my-exams/"
            );
            setExams(examData);

            // Fetch previous exam results
            await fetchMyResults();

            // Check for an existing active attempt
            const activeData = await getActiveAttempt();

            if (activeData) {
                setActiveAttempt({
                    examId: activeData.exam_id,
                    attemptId: activeData.attempt_id,
                    durationMinutes: activeData.duration_minutes,
                    startedAt: activeData.started_at,
                    examEndTime: activeData.exam_end_time
                });
            }

        } catch (error) {
            setError(error.message);
        }
    }

    // Start a new examination
    async function handleStartExam(examId) {
        try {
            setMessage("Starting exam...");
            setError("");

            const attempt = await startExam(examId);

            const selectedExamData = exams.find(
                exam => exam.exam_id === examId
            );

            if (!selectedExamData) {
                throw new Error("Selected exam details not found.");
            }

            setActiveAttempt({
                examId,
                attemptId: attempt.attempt_id,
                durationMinutes: selectedExamData.duration_minutes,
                startedAt: attempt.started_at,
                examEndTime: selectedExamData.end_time
            });

            setMessage("");

        } catch (error) {
            setMessage(error.message);
        }
    }

    // Return to student dashboard after examination
    async function handleBackToDashboard() {
        setActiveAttempt(null);
        setMessage("Your examination has been completed.");
        setError("");

        // Refresh previous results after exam completion
        await fetchMyResults();
    }

    if (error && !student) {
        return (
            <div className="dashboard-status">
                <p className="dashboard-error">
                    Error: {error}
                </p>
            </div>
        );
    }

    if (!student) {
        return (
            <div className="dashboard-status">
                <p>Loading student dashboard...</p>
            </div>
        );
    }

    // Show examination while an attempt is active
    if (activeAttempt) {
        return (
            <Exam
                examId={activeAttempt.examId}
                attemptId={activeAttempt.attemptId}
                durationMinutes={activeAttempt.durationMinutes}
                startedAt={activeAttempt.startedAt}
                examEndTime={activeAttempt.examEndTime}
                onBackToDashboard={handleBackToDashboard}
            />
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
                            View your available examinations and
                            select a test to begin.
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

                {/* AVAILABLE EXAMS */}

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

                {/* MY PREVIOUS RESULTS */}

                <section className="dashboard-section">

                    <div className="section-heading">
                        <div>
                            <h2>My Results</h2>
                            <p className="section-description">
                                View your previously completed examinations.
                            </p>
                        </div>

                        <span className="exam-count">
                            {results.length} Results
                        </span>
                    </div>

                    {resultError && (
                        <div className="dashboard-error">
                            Unable to load results: {resultError}
                        </div>
                    )}

                    {!resultError && results.length === 0 ? (
                        <div className="empty-exams">
                            <span>📊</span>
                            <h3>No Previous Results</h3>
                            <p>
                                Your completed examination results
                                will appear here.
                            </p>
                        </div>
                    ) : (
                        !resultError && (
                            <div className="exam-grid">

                                {results.map(result => (
                                    <div
                                        className="available-exam-card"
                                        key={result.result_id}
                                    >
                                        <div className="exam-card-top">
                                            <span className="exam-label">
                                                RESULT
                                            </span>

                                            <span className="exam-id">
                                                ID: {result.exam_id}
                                            </span>
                                        </div>

                                        <h3>{result.exam_title}</h3>

                                        <div className="exam-info">
                                            <p>
                                                <strong>Subject:</strong>{" "}
                                                {result.subject}
                                            </p>

                                            <p>
                                                <strong>Marks:</strong>{" "}
                                                {result.marks_obtained} / {result.total_marks}
                                            </p>

                                            <p>
                                                <strong>Percentage:</strong>{" "}
                                                {result.percentage}%
                                            </p>

                                            <p>
                                                <strong>Passing Marks:</strong>{" "}
                                                {result.passing_marks}
                                            </p>

                                            <p>
                                                <strong>Completed:</strong>{" "}
                                                {new Date(
                                                    result.evaluated_at
                                                ).toLocaleDateString()}
                                            </p>
                                        </div>

                                        <div
                                            className={
                                                result.status === "PASSED"
                                                    ? "result-status passed"
                                                    : "result-status failed"
                                            }
                                        >
                                            {result.status}
                                        </div>

                                    </div>
                                ))}

                            </div>
                        )
                    )}

                </section>

            </main>
        </div>
    );
}

export default StudentDashboard;

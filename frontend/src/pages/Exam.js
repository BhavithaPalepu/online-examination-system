
import { useEffect, useState, useRef, useCallback } from "react";
import { getExamQuestions } from "../services/questionService";
import { submitAnswer, getStudentAnswers } from "../services/answerService";

import {
    submitExam,
    evaluateExam,
    getExamResult
} from "../services/examAttemptService";

import "./Exam.css";


function formatTime(seconds) {
    if (seconds === null || seconds === undefined) {
        return "--:--";
    }

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remaining = seconds % 60;

    const formattedMinutes = String(minutes).padStart(2, "0");
    const formattedSeconds = String(remaining).padStart(2, "0");

    if (hours > 0) {
        return `${String(hours).padStart(2, "0")}:${formattedMinutes}:${formattedSeconds}`;
    }

    return `${formattedMinutes}:${formattedSeconds}`;
}


// Calculate the actual examination deadline
function calculateDeadline(startedAt, durationMinutes, examEndTime) {
    const startTime = new Date(startedAt).getTime();
    const duration = Number(durationMinutes);
    const scheduledEnd = new Date(examEndTime).getTime();

    if (
        !Number.isFinite(startTime) ||
        !Number.isFinite(duration)
    ) {
        return NaN;
    }

    const durationDeadline = startTime + duration * 60 * 1000;

    if (!Number.isFinite(scheduledEnd)) {
        return durationDeadline;
    }

    return Math.min(durationDeadline, scheduledEnd);
}


function Exam({
    examId,
    attemptId,
    durationMinutes,
    startedAt,
    examEndTime,
    onBackToDashboard
}) {

    const [questions, setQuestions] = useState([]);
    const [currentQuestion, setCurrentQuestion] = useState(0);
    const [answers, setAnswers] = useState({});

    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState("");
    const [result, setResult] = useState(null);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    const [remainingSeconds, setRemainingSeconds] = useState(() => {
        const deadline = calculateDeadline(
            startedAt,
            durationMinutes,
            examEndTime
        );

        if (!Number.isFinite(deadline)) {
            return null;
        }

        return Math.max(
            0,
            Math.ceil((deadline - Date.now()) / 1000)
        );
    });

    const answerSaveTimer = useRef(null);
    const submittingRef = useRef(false);
    const isSubmittedRef = useRef(false);


    // Calculate original examination deadline
    const deadline = calculateDeadline(
        startedAt,
        durationMinutes,
        examEndTime
    );

    const isTimeExpired = remainingSeconds === 0;


    // Check whether an answer contains meaningful content
    const hasAnswer = (answer) => {
        return (
            answer !== undefined &&
            answer !== null &&
            String(answer).trim() !== ""
        );
    };


    // Load examination questions and previously saved answers
    useEffect(() => {

        let isMounted = true;

        async function fetchExamData() {

            setIsLoading(true);
            setError("");

            try {

                const questionData = await getExamQuestions(examId);

                const sortedQuestions = [...questionData].sort(
                    (a, b) => a.question_order - b.question_order
                );

                const savedAnswers = await getStudentAnswers(attemptId);

                const answersMap = {};

                savedAnswers.forEach(answer => {

                    answersMap[answer.question_id] =
                        answer.selected_option_id !== null
                            ? answer.selected_option_id
                            : answer.answer_text;

                });

                if (isMounted) {
                    setQuestions(sortedQuestions);
                    setAnswers(answersMap);
                }

            } catch (error) {

                if (isMounted) {
                    setError(error.message || "Unable to load examination data.");
                }

            } finally {

                if (isMounted) {
                    setIsLoading(false);
                }
            }
        }

        fetchExamData();

        return () => {
            isMounted = false;
        };

    }, [examId, attemptId]);


    // Countdown timer
    useEffect(() => {

        if (!Number.isFinite(deadline)) {
            setError("Unable to calculate the examination timer.");
            return;
        }

        function updateTimer() {

            const remaining = Math.max(
                0,
                Math.ceil((deadline - Date.now()) / 1000)
            );

            setRemainingSeconds(remaining);
        }

        updateTimer();

        const interval = setInterval(updateTimer, 1000);

        return () => clearInterval(interval);

    }, [deadline]);


    // Clear pending answer-save timer when component unmounts
    useEffect(() => {

        return () => {
            clearTimeout(answerSaveTimer.current);
        };

    }, []);


    // Auto-save MCQ and True/False answers
    async function handleAnswer(value) {

        if (
            submittingRef.current ||
            isSubmittedRef.current ||
            Date.now() >= deadline
        ) {
            return;
        }

        const question = questions[currentQuestion];

        setAnswers(previousAnswers => ({
            ...previousAnswers,
            [question.question_id]: value
        }));

        setError("");

        try {

            await submitAnswer(
                attemptId,
                question.question_id,
                value
            );

        } catch (error) {

            setError(error.message || "Unable to save your answer.");

        }
    }


    // Auto-save Fill-in-the-Blank answers after 600 ms
    function handleTextAnswer(value) {

        if (
            submittingRef.current ||
            isSubmittedRef.current ||
            Date.now() >= deadline
        ) {
            return;
        }

        const question = questions[currentQuestion];

        setAnswers(previousAnswers => ({
            ...previousAnswers,
            [question.question_id]: value
        }));

        setError("");

        clearTimeout(answerSaveTimer.current);

        answerSaveTimer.current = setTimeout(async () => {

            if (value.trim() === "") {
                return;
            }

            try {

                await submitAnswer(
                    attemptId,
                    question.question_id,
                    value
                );

            } catch (error) {

                setError(error.message || "Unable to save your answer.");

            }

        }, 600);
    }


    // Save all answers before finishing
    async function handleSubmitAnswers() {

        clearTimeout(answerSaveTimer.current);

        for (const question of questions) {

            const answer = answers[question.question_id];

            if (hasAnswer(answer)) {

                await submitAnswer(
                    attemptId,
                    question.question_id,
                    answer
                );

            }
        }
    }


    // Finish and evaluate examination
    const handleFinishExam = useCallback(async (automatic = false) => {

        if (
            submittingRef.current ||
            isSubmittedRef.current
        ) {
            return;
        }

        const answeredCount = Object.values(answers).filter(
            hasAnswer
        ).length;

        const unansweredCount = Math.max(
            0,
            questions.length - answeredCount
        );

        // Ask confirmation only for manual submission
        if (!automatic) {

            const confirmationMessage = unansweredCount > 0
                ? `You have ${unansweredCount} unanswered question(s). Are you sure you want to finish the examination?`
                : "You have answered all questions. Are you sure you want to finish the examination?";

            const confirmed = window.confirm(confirmationMessage);

            if (!confirmed) {
                return;
            }
        }

        submittingRef.current = true;
        setSubmitting(true);

        setMessage(
            automatic
                ? "Time is up! Submitting your examination..."
                : "Submitting and evaluating your examination..."
        );

        setError("");

        try {

            clearTimeout(answerSaveTimer.current);

            // Save all answers during submission
         // Save answers only during manual submission.
// During automatic submission, previously autosaved answers are used.
if (!automatic) {
    await handleSubmitAnswers();
}

await submitExam(attemptId);

            await evaluateExam(attemptId);

            const resultData = await getExamResult(attemptId);

            setResult(resultData);

            isSubmittedRef.current = true;
            setIsSubmitted(true);

            setMessage(
                automatic
                    ? "Time is up! Your examination was submitted automatically."
                    : "Your examination was submitted successfully!"
            );

        } catch (error) {

            setError(error.message || "Unable to submit the examination.");

            setMessage("");

        } finally {

            submittingRef.current = false;
            setSubmitting(false);
        }

    }, [attemptId, answers, questions]);


    // Automatically submit when countdown reaches zero
    useEffect(() => {

        if (
            remainingSeconds === 0 &&
            !isSubmitted &&
            !submitting
        ) {
            handleFinishExam(true);
        }

    }, [
        remainingSeconds,
        isSubmitted,
        submitting,
        handleFinishExam
    ]);


    // Error screen
    if (error && !result) {

        return (
            <div className="exam-error">

                <h3>Something went wrong</h3>

                <p>{error}</p>

                <p>
                    Your examination may still be active.
                    Please try again or contact your teacher if the problem continues.
                </p>

            </div>
        );
    }


    // Result screen
    if (result) {

        const percentage =
            result.total_marks > 0
                ? (result.marks_obtained / result.total_marks) * 100
                : 0;

        return (
            <div className="result-page">

                <div className="result-card">

                    <div className="result-icon">✓</div>

                    <h1>Examination Completed!</h1>

                    <p className="result-subtitle">
                        Your examination has been evaluated.
                    </p>

                    <div className="result-details">

                        <p>
                            Exam ID: <strong>{examId}</strong>
                        </p>

                        <p>
                            Attempt ID: <strong>{attemptId}</strong>
                        </p>

                    </div>

                    <div className="result-marks">

                        <span>Marks Obtained</span>

                        <h2>
                            {result.marks_obtained} / {result.total_marks}
                        </h2>

                    </div>

                    <div className="result-percentage">

                        <span>Percentage</span>

                        <h2>{percentage.toFixed(2)}%</h2>

                    </div>

                    <p className="result-success">{message}</p>

                    <button
                        className="finish-button"
                        onClick={onBackToDashboard}
                    >
                        Back to Dashboard
                    </button>

                </div>

            </div>
        );
    }


    // Loading screen
    if (isLoading) {

        return (
            <div className="exam-loading">

                <h3>Loading examination...</h3>

                <p>
                    Please wait while your questions and saved answers are loaded.
                </p>

                <p>
                    Time remaining: {formatTime(remainingSeconds)}
                </p>

            </div>
        );
    }


    // Empty examination screen
    if (questions.length === 0) {

        return (
            <div className="exam-error">

                <h3>No questions available</h3>

                <p>
                    This examination does not currently contain any questions.
                    Please contact your teacher.
                </p>

            </div>
        );
    }


    const question = questions[currentQuestion];

    const answeredCount = Object.values(answers).filter(
        hasAnswer
    ).length;

    const unansweredCount = Math.max(
        0,
        questions.length - answeredCount
    );

    const progress = (answeredCount / questions.length) * 100;

    const controlsDisabled =
        submitting ||
        isSubmitted ||
        isTimeExpired;


    return (

        <div className="exam-page">

            <div className="exam-header">

                <div>

                    <h1>Online Examination</h1>

                    <p>
                        Read each question carefully and select your answer.
                    </p>

                </div>

                <div className="exam-info">

                    <span>Exam ID: {examId}</span>

                    <span>Attempt ID: {attemptId}</span>

                    <span
                        className="exam-timer"
                        style={{
                            fontWeight: "bold",
                            color:
                                remainingSeconds !== null &&
                                remainingSeconds <= 300
                                    ? "#dc2626"
                                    : "inherit"
                        }}
                    >
                        <strong>Time Left:</strong>{" "}
                        {formatTime(remainingSeconds)}
                    </span>

                </div>

            </div>


            {isTimeExpired && (

                <div className="dashboard-message">
                    Time is up! Your examination is being submitted.
                </div>

            )}


            {message && !result && (

                <div className="dashboard-message">
                    {message}
                </div>

            )}


            <div className="exam-progress-card">

                <div className="progress-heading">

                    <span>Exam Progress</span>

                    <strong>
                        {answeredCount} / {questions.length} Answered
                    </strong>

                </div>

                <div className="progress-track">

                    <div
                        className="progress-fill"
                        style={{ width: `${progress}%` }}
                    />

                </div>

            </div>


            <div className="exam-content">

                <div className="question-card">

                    <div className="question-top">

                        <span className="question-number">
                            Question {currentQuestion + 1} of {questions.length}
                        </span>

                        <span className="question-marks">
                            {question.marks} Marks
                        </span>

                    </div>


                    <h2 className="question-text">
                        {question.question_text}
                    </h2>


                    <div className="question-meta">

                        <span>Subject: {question.subject}</span>

                        <span>Type: {question.question_type}</span>

                    </div>


                    <div className="answer-section">

                        <h3>Your Answer</h3>


                        {(question.question_type === "MCQ" ||
                            question.question_type === "TRUE_FALSE") && (

                            <div className="options-list">

                                {(question.options || []).map((option, index) => (

                                    <label
                                        key={option.option_id}
                                        className={`option-item ${
                                            answers[question.question_id] ===
                                            option.option_id
                                                ? "selected"
                                                : ""
                                        }`}
                                    >

                                        <input
                                            type="radio"
                                            name={`question-${question.question_id}`}
                                            checked={
                                                answers[question.question_id] ===
                                                option.option_id
                                            }
                                            onChange={() =>
                                                handleAnswer(option.option_id)
                                            }
                                            disabled={controlsDisabled}
                                        />

                                        <span className="option-letter">
                                            {String.fromCharCode(65 + index)}
                                        </span>

                                        <span>{option.option_text}</span>

                                    </label>

                                ))}

                            </div>

                        )}


                        {question.question_type === "FILL_IN_THE_BLANK" && (

                            <input
                                className="fill-answer"
                                type="text"
                                placeholder="Enter your answer"
                                value={answers[question.question_id] || ""}
                                onChange={event =>
                                    handleTextAnswer(event.target.value)
                                }
                                disabled={controlsDisabled}
                            />

                        )}

                    </div>


                    <div className="question-navigation">

                        <button
                            className="previous-button"
                            disabled={
                                currentQuestion === 0 ||
                                controlsDisabled
                            }
                            onClick={() =>
                                setCurrentQuestion(previous => previous - 1)
                            }
                        >
                            ← Previous
                        </button>


                        <span className="navigation-count">
                            {currentQuestion + 1} / {questions.length}
                        </span>


                        <button
                            className="next-button"
                            disabled={
                                currentQuestion === questions.length - 1 ||
                                controlsDisabled
                            }
                            onClick={() =>
                                setCurrentQuestion(previous => previous + 1)
                            }
                        >
                            Next →
                        </button>

                    </div>

                </div>


                <div className="exam-sidebar">

                    <div className="sidebar-card">

                        <h3>Question Overview</h3>

                        <div className="question-grid">

                            {questions.map((item, index) => (

                                <button
                                    key={item.question_id}
                                    className={`question-grid-item ${
                                        currentQuestion === index ? "active" : ""
                                    } ${
                                        hasAnswer(answers[item.question_id])
                                            ? "answered"
                                            : ""
                                    }`}
                                    onClick={() =>
                                        setCurrentQuestion(index)
                                    }
                                    disabled={controlsDisabled}
                                    aria-label={`Go to question ${index + 1}`}
                                >
                                    {index + 1}
                                </button>

                            ))}

                        </div>


                        <div className="overview-legend">

                            <span>
                                <i className="legend-active" /> Current
                            </span>

                            <span>
                                <i className="legend-answered" /> Answered
                            </span>

                            <span>
                                <i className="legend-unanswered" /> Not answered
                            </span>

                        </div>

                    </div>


                    <div className="finish-card">

                        <h3>Finish Examination</h3>

                        <p>
                            Answered: <strong>{answeredCount}</strong> out of{" "}
                            <strong>{questions.length}</strong> questions.
                        </p>

                        <p>
                            Unanswered: <strong>{unansweredCount}</strong>
                        </p>


                        <button
                            className="finish-button"
                            onClick={() => handleFinishExam(false)}
                            disabled={controlsDisabled}
                        >
                            {submitting
                                ? "Submitting..."
                                : "Finish Exam"}
                        </button>

                    </div>

                </div>

            </div>

        </div>
    );
}

export default Exam;

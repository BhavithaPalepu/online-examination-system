
import { useEffect, useState } from "react";
import {
    getQuestionById,
    updateQuestion
} from "../services/questionService";

import "./CreateQuestion.css";

function EditQuestion({ questionId, onQuestionUpdated, onCancel }) {

    const [formData, setFormData] = useState({
        question_text: "",
        question_type: "MCQ",
        subject: "",
        marks: "",
        correct_answer: ""
    });

    const [options, setOptions] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    // LOAD EXISTING QUESTION
    useEffect(() => {

        async function loadQuestion() {
            try {
                setLoading(true);

                const question = await getQuestionById(questionId);

                setFormData({
                    question_text: question.question_text || "",
                    question_type: question.question_type,
                    subject: question.subject || "",
                    marks: question.marks || "",
                    correct_answer: question.correct_answer || ""
                });

                setOptions(
                    question.options?.map(option => ({
                        option_text: option.option_text,
                        is_correct: option.is_correct
                    })) || []
                );

            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        }

        loadQuestion();

    }, [questionId]);

    function handleChange(event) {
        const { name, value } = event.target;

        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    }

    function handleTypeChange(event) {
        const type = event.target.value;

        setFormData(prev => ({
            ...prev,
            question_type: type,
            correct_answer: ""
        }));

        if (type === "TRUE_FALSE") {
            setOptions([
                { option_text: "True", is_correct: false },
                { option_text: "False", is_correct: false }
            ]);
        } else if (type === "MCQ") {
            setOptions([
                { option_text: "", is_correct: false },
                { option_text: "", is_correct: false }
            ]);
        } else {
            setOptions([]);
        }
    }

    function handleOptionChange(index, value) {
        setOptions(prev =>
            prev.map((option, i) =>
                i === index
                    ? { ...option, option_text: value }
                    : option
            )
        );
    }

    function handleCorrectOption(index) {
        setOptions(prev =>
            prev.map((option, i) => ({
                ...option,
                is_correct: i === index
            }))
        );
    }

    function addOption() {
        setOptions(prev => [
            ...prev,
            { option_text: "", is_correct: false }
        ]);
    }

    function removeOption(index) {
        setOptions(prev =>
            prev.filter((_, i) => i !== index)
        );
    }

    // SAVE UPDATED QUESTION
    async function handleSubmit(event) {
        event.preventDefault();

        setError("");
        setMessage("");

        if (!formData.question_text.trim()) {
            setError("Please enter the question.");
            return;
        }

        if (!formData.subject.trim()) {
            setError("Please enter the subject.");
            return;
        }

        if (!formData.marks || Number(formData.marks) <= 0) {
            setError("Marks must be greater than zero.");
            return;
        }

        if (
            formData.question_type === "MCQ" ||
            formData.question_type === "TRUE_FALSE"
        ) {
            if (options.some(option => !option.option_text.trim())) {
                setError("Please fill in all options.");
                return;
            }

            if (options.filter(option => option.is_correct).length !== 1) {
                setError("Select exactly one correct option.");
                return;
            }

            if (
                formData.question_type === "MCQ" &&
                options.length < 2
            ) {
                setError("MCQ must have at least two options.");
                return;
            }

            if (
                formData.question_type === "TRUE_FALSE" &&
                options.length !== 2
            ) {
                setError("True/False must have exactly two options.");
                return;
            }
        }

        if (
            formData.question_type === "FILL_IN_THE_BLANK" &&
            !formData.correct_answer.trim()
        ) {
            setError("Enter the correct answer.");
            return;
        }

        const questionData = {
            question_text: formData.question_text.trim(),
            question_type: formData.question_type,
            subject: formData.subject.trim(),
            marks: Number(formData.marks),
            options:
                formData.question_type === "FILL_IN_THE_BLANK"
                    ? []
                    : options,
            correct_answer:
                formData.question_type === "FILL_IN_THE_BLANK"
                    ? formData.correct_answer.trim()
                    : null
        };

        try {
            setSaving(true);

            await updateQuestion(questionId, questionData);

            setMessage("Question updated successfully!");

            if (onQuestionUpdated) {
                onQuestionUpdated();
            }

        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    }

    if (loading) {
        return <p>Loading question...</p>;
    }

    return (
        <div className="create-question-page">

            <div className="create-question-card">

                <div className="create-question-heading">
                    <span className="create-question-icon">✏️</span>
                    <h1>Edit Question</h1>
                    <p>Update the question and its correct answer.</p>
                </div>

                <form
                    className="create-question-form"
                    onSubmit={handleSubmit}
                >

                    <div className="question-form-group">
                        <label>Question</label>

                        <textarea
                            name="question_text"
                            value={formData.question_text}
                            onChange={handleChange}
                            rows="4"
                            required
                        />
                    </div>

                    <div className="question-details-grid">

                        <div className="question-form-group">
                            <label>Subject</label>

                            <input
                                type="text"
                                name="subject"
                                value={formData.subject}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="question-form-group">
                            <label>Marks</label>

                            <input
                                type="number"
                                name="marks"
                                min="0.1"
                                step="any"
                                value={formData.marks}
                                onChange={handleChange}
                                required
                            />
                        </div>

                    </div>

                    <div className="question-form-group">
                        <label>Question Type</label>

                        <select
                            name="question_type"
                            value={formData.question_type}
                            onChange={handleTypeChange}
                        >
                            <option value="MCQ">Multiple Choice</option>
                            <option value="TRUE_FALSE">True / False</option>
                            <option value="FILL_IN_THE_BLANK">
                                Fill in the Blank
                            </option>
                        </select>
                    </div>

                    {(formData.question_type === "MCQ" ||
                      formData.question_type === "TRUE_FALSE") && (

                        <div className="answer-options-section">

                            <h3>Answer Options</h3>

                            <p className="question-help-text">
                                Select the radio button beside the correct answer.
                            </p>

                            {options.map((option, index) => (
                                <div
                                    className="question-option-row"
                                    key={index}
                                >

                                    <input
                                        className="option-text-input"
                                        type="text"
                                        value={option.option_text}
                                        onChange={event =>
                                            handleOptionChange(
                                                index,
                                                event.target.value
                                            )
                                        }
                                        placeholder={`Option ${index + 1}`}
                                        required
                                    />

                                    <label className="correct-answer-label">
                                        <input
                                            type="radio"
                                            name="correctOption"
                                            checked={option.is_correct}
                                            onChange={() =>
                                                handleCorrectOption(index)
                                            }
                                        />
                                        Correct
                                    </label>

                                    {formData.question_type === "MCQ" &&
                                     options.length > 2 && (
                                        <button
                                            type="button"
                                            className="remove-option-button"
                                            onClick={() => removeOption(index)}
                                        >
                                            Remove
                                        </button>
                                    )}

                                </div>
                            ))}

                            {formData.question_type === "MCQ" && (
                                <button
                                    type="button"
                                    className="add-option-button"
                                    onClick={addOption}
                                >
                                    + Add Option
                                </button>
                            )}

                        </div>
                    )}

                    {formData.question_type === "FILL_IN_THE_BLANK" && (
                        <div className="question-form-group answer-input-section">
                            <label>Correct Answer</label>

                            <input
                                type="text"
                                name="correct_answer"
                                value={formData.correct_answer}
                                onChange={handleChange}
                                required
                            />
                        </div>
                    )}

                    <button
                        className="save-question-button"
                        type="submit"
                        disabled={saving}
                    >
                        {saving ? "Updating..." : "Update Question"}
                    </button>

                    {onCancel && (
                        <button
                            type="button"
                            onClick={onCancel}
                        >
                            Cancel
                        </button>
                    )}

                </form>

                {message && (
                    <p className="question-success">{message}</p>
                )}

                {error && (
                    <p className="question-error">{error}</p>
                )}

            </div>
        </div>
    );
}

export default EditQuestion;

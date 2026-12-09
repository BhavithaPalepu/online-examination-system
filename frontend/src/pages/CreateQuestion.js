
import { useState } from "react";
import { createQuestion } from "../services/questionService";
import "./CreateQuestion.css";

function CreateQuestion({ onQuestionCreated }) {
    const [formData, setFormData] = useState({
        question_text: "",
        question_type: "MCQ",
        subject: "",
        marks: "",
        correct_answer: ""
    });

    const [options, setOptions] = useState([
        { option_text: "", is_correct: false },
        { option_text: "", is_correct: false }
    ]);

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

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

    async function handleSubmit(event) {
        event.preventDefault();

        setMessage("");
        setError("");

        if (!formData.question_text.trim()) {
            setError("Please enter the question.");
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
        }

        if (
            formData.question_type === "FILL_IN_THE_BLANK" &&
            !formData.correct_answer.trim()
        ) {
            setError("Enter the correct answer.");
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
            setLoading(true);

            const result = await createQuestion(questionData);

            setMessage(
                `Question created successfully! Question ID: ${result.question_id}`
            );

            setFormData({
                question_text: "",
                question_type: "MCQ",
                subject: "",
                marks: "",
                correct_answer: ""
            });

            setOptions([
                { option_text: "", is_correct: false },
                { option_text: "", is_correct: false }
            ]);

            if (onQuestionCreated) {
                onQuestionCreated(result);
            }

        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="create-question-page">

            <div className="create-question-card">

                <div className="create-question-heading">
                    <span className="create-question-icon">📚</span>
                    <h1>Create Question</h1>
                    <p>Add a question and configure its correct answer.</p>
                </div>

                <form
                    className="create-question-form"
                    onSubmit={handleSubmit}
                >

                    <div className="question-form-group">
                        <label>Question</label>

                        <textarea
                            name="question_text"
                            placeholder="Enter your question here..."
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
                                placeholder="Example: Mathematics"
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
                                placeholder="Enter marks"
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
                                placeholder="Enter the correct answer"
                                value={formData.correct_answer}
                                onChange={handleChange}
                                required
                            />
                        </div>
                    )}

                    <button
                        className="save-question-button"
                        type="submit"
                        disabled={loading}
                    >
                        {loading ? "Saving..." : "Save Question"}
                    </button>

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

export default CreateQuestion;

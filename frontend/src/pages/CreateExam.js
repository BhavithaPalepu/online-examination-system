
import { useEffect, useState } from "react";
import { apiRequest } from "../services/api";
import { createExam } from "../services/examService";
import "./CreateExam.css";

function CreateExam({ onExamCreated }) {
    const [classes, setClasses] = useState([]);
    const [sections, setSections] = useState([]);

    const [formData, setFormData] = useState({
        title: "",
        subject: "",
        duration_minutes: "",
        total_marks: "",
        passing_marks: "",
        start_time: "",
        end_time: "",
        class_id: "",
        section_id: ""
    });

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        async function fetchClasses() {
            try {
                const data = await apiRequest("/classes/");
                setClasses(data.filter(item => item.is_active));
            } catch (error) {
                setError(error.message);
            }
        }

        fetchClasses();
    }, []);

    async function handleClassChange(event) {
        const classId = event.target.value;

        setFormData(previous => ({
            ...previous,
            class_id: classId,
            section_id: ""
        }));

        setSections([]);

        if (!classId) return;

        try {
            const data = await apiRequest(
                `/sections/?class_id=${classId}`
            );

            setSections(data.filter(item => item.is_active));
        } catch (error) {
            setError(error.message);
        }
    }

    function handleChange(event) {
        const { name, value } = event.target;

        setFormData(previous => ({
            ...previous,
            [name]: value
        }));
    }

    async function handleSubmit(event) {
        event.preventDefault();

        setMessage("");
        setError("");

        if (formData.end_time <= formData.start_time) {
            setError("End time must be after start time.");
            return;
        }

        if (
            Number(formData.passing_marks) >
            Number(formData.total_marks)
        ) {
            setError("Passing marks cannot exceed total marks.");
            return;
        }

        try {
            setLoading(true);

            const examData = {
                title: formData.title,
                subject: formData.subject,
                duration_minutes: Number(formData.duration_minutes),
                total_marks: Number(formData.total_marks),
                passing_marks: Number(formData.passing_marks),
                start_time: formData.start_time,
                end_time: formData.end_time,
                class_id: Number(formData.class_id),
                section_id: formData.section_id
                    ? Number(formData.section_id)
                    : null
            };

            const result = await createExam(examData);

            setMessage(
                `Exam created successfully! Exam ID: ${result.exam_id}`
            );

            if (onExamCreated) {
                onExamCreated(result);
            }

        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="create-exam-page">

            <div className="create-exam-card">

                <div className="create-exam-heading">
                    <span className="create-exam-icon">📝</span>
                    <h1>Create Examination</h1>
                    <p>Enter the examination details below.</p>
                </div>

                <form
                    className="create-exam-form"
                    onSubmit={handleSubmit}
                >

                    <div className="create-exam-grid">

                        <div className="create-exam-group">
                            <label>Exam Title</label>
                            <input
                                type="text"
                                name="title"
                                placeholder="Enter exam title"
                                value={formData.title}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="create-exam-group">
                            <label>Subject</label>
                            <input
                                type="text"
                                name="subject"
                                placeholder="Enter subject"
                                value={formData.subject}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="create-exam-group">
                            <label>Duration (Minutes)</label>
                            <input
                                type="number"
                                name="duration_minutes"
                                min="1"
                                placeholder="Example: 60"
                                value={formData.duration_minutes}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="create-exam-group">
                            <label>Total Marks</label>
                            <input
                                type="number"
                                name="total_marks"
                                min="0.01"
                                step="any"
                                placeholder="Example: 100"
                                value={formData.total_marks}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="create-exam-group">
                            <label>Passing Marks</label>
                            <input
                                type="number"
                                name="passing_marks"
                                min="0.01"
                                step="any"
                                placeholder="Example: 35"
                                value={formData.passing_marks}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="create-exam-group">
                            <label>Start Date and Time</label>
                            <input
                                type="datetime-local"
                                name="start_time"
                                value={formData.start_time}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="create-exam-group">
                            <label>End Date and Time</label>
                            <input
                                type="datetime-local"
                                name="end_time"
                                value={formData.end_time}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="create-exam-group">
                            <label>Class</label>
                            <select
                                name="class_id"
                                value={formData.class_id}
                                onChange={handleClassChange}
                                required
                            >
                                <option value="">Select Class</option>

                                {classes.map(item => (
                                    <option
                                        key={item.class_id}
                                        value={item.class_id}
                                    >
                                        {item.class_name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="create-exam-group">
                            <label>Section (Optional)</label>
                            <select
                                name="section_id"
                                value={formData.section_id}
                                onChange={handleChange}
                                disabled={!formData.class_id}
                            >
                                <option value="">All Sections</option>

                                {sections.map(item => (
                                    <option
                                        key={item.section_id}
                                        value={item.section_id}
                                    >
                                        {item.section_name}
                                    </option>
                                ))}
                            </select>
                        </div>

                    </div>

                    <button
                        className="create-exam-submit"
                        type="submit"
                        disabled={loading}
                    >
                        {loading ? "Creating..." : "Create Examination"}
                    </button>

                </form>

                {message && (
                    <p className="create-exam-success">{message}</p>
                )}

                {error && (
                    <p className="create-exam-error">{error}</p>
                )}

            </div>
        </div>
    );
}

export default CreateExam;

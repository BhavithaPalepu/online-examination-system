
import { useEffect, useState } from "react";
import { apiRequest } from "../services/api";
import "./CreateExam.css";

function EditExam({ exam, onExamUpdated, onCancel }) {
    const [formData, setFormData] = useState({
        title: exam.title || "",
        subject: exam.subject || "",
        duration_minutes: exam.duration_minutes || "",
        total_marks: exam.total_marks || "",
        passing_marks: exam.passing_marks || "",
        start_time: exam.start_time
            ? exam.start_time.slice(0, 16)
            : "",
        end_time: exam.end_time
            ? exam.end_time.slice(0, 16)
            : "",
        class_id: exam.class_id || "",
        section_id: exam.section_id || ""
    });

    const [classes, setClasses] = useState([]);
    const [sections, setSections] = useState([]);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadClasses();

    if (exam.class_id) {
        loadSections(exam.class_id);
    }
}, []);

    async function loadClasses() {
        try {
            const data = await apiRequest("/classes/");
            setClasses(data);
        } catch (err) {
            setError(err.message);
        }
    }

    async function loadSections(classId) {
        if (!classId) {
            setSections([]);
            return;
        }

        try {
            const data = await apiRequest(
                `/sections/?class_id=${classId}`
            );
            setSections(data);
        } catch (err) {
            setError(err.message);
        }
    }

    function handleChange(event) {
        const { name, value } = event.target;

        setFormData(previous => ({
            ...previous,
            [name]: value
        }));
    }

    async function handleClassChange(event) {
        const classId = event.target.value;

        setFormData(previous => ({
            ...previous,
            class_id: classId,
            section_id: ""
        }));

        await loadSections(classId);
    }

    async function handleSubmit(event) {
        event.preventDefault();

        setError("");

        if (
            !formData.title.trim() ||
            !formData.subject.trim() ||
            !formData.class_id ||
            !formData.section_id
        ) {
            setError("Please fill in all required fields.");
            return;
        }

        if (
            new Date(formData.end_time) <=
            new Date(formData.start_time)
        ) {
            setError("End time must be after start time.");
            return;
        }

        setLoading(true);

        try {
            const payload = {
                title: formData.title,
                subject: formData.subject,
                duration_minutes: Number(formData.duration_minutes),
                total_marks: Number(formData.total_marks),
                passing_marks: Number(formData.passing_marks),
                start_time: formData.start_time,
                end_time: formData.end_time,
                class_id: Number(formData.class_id),
                section_id: Number(formData.section_id)
            };

            const updatedExam = await apiRequest(
                `/exams/${exam.exam_id}`,
                {
                    method: "PATCH",
                    body: JSON.stringify(payload)
                }
            );

            onExamUpdated(updatedExam);

        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="create-exam-container">
            <h2>Edit Examination</h2>

            {error && (
                <div className="dashboard-error">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit}>

                <label>Exam Title</label>
                <input
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    required
                />

                <label>Subject</label>
                <input
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    required
                />

                <label>Duration (Minutes)</label>
                <input
                    type="number"
                    name="duration_minutes"
                    value={formData.duration_minutes}
                    onChange={handleChange}
                    min="1"
                    required
                />

                <label>Total Marks</label>
                <input
                    type="number"
                    name="total_marks"
                    value={formData.total_marks}
                    onChange={handleChange}
                    min="1"
                    required
                />

                <label>Passing Marks</label>
                <input
                    type="number"
                    name="passing_marks"
                    value={formData.passing_marks}
                    onChange={handleChange}
                    min="0"
                    required
                />

                <label>Start Time</label>
                <input
                    type="datetime-local"
                    name="start_time"
                    value={formData.start_time}
                    onChange={handleChange}
                    required
                />

                <label>End Time</label>
                <input
                    type="datetime-local"
                    name="end_time"
                    value={formData.end_time}
                    onChange={handleChange}
                    required
                />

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

                <label>Section</label>
                <select
                    name="section_id"
                    value={formData.section_id}
                    onChange={handleChange}
                    required
                >
                    <option value="">Select Section</option>

                    {sections.map(item => (
                        <option
                            key={item.section_id}
                            value={item.section_id}
                        >
                            {item.section_name}
                        </option>
                    ))}
                </select>

                <button
                    type="submit"
                    className="primary-button"
                    disabled={loading}
                >
                    {loading ? "Updating..." : "Update Exam"}
                </button>

                <button
                    type="button"
                    className="secondary-button"
                    onClick={onCancel}
                >
                    Cancel
                </button>

            </form>
        </div>
    );
}

export default EditExam;

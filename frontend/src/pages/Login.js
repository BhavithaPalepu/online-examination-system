
import { useState } from "react";
import { apiRequest } from "../services/api";
import "./Login.css";

function Login({ onLogin }) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState("STUDENT");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    async function handleSubmit(event) {
        event.preventDefault();

        if (loading) return;

        setMessage("");
        setLoading(true);

        try {
            const loginEndpoint =
                role === "TEACHER"
                    ? "/auth/teacher/login"
                    : "/auth/login";

            const data = await apiRequest(loginEndpoint, {
                method: "POST",
                body: JSON.stringify({
                    email: email.trim(),
                    password
                })
            });

            localStorage.setItem("access_token", data.access_token);

            // Verify the logged-in user's details
            await apiRequest("/auth/me");

            setMessage("Login successful!");

            onLogin();

        } catch (error) {
            localStorage.removeItem("access_token");
            setMessage(
                error.message || "Unable to log in. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="login-container">
            <div className="login-card">

                <div className="login-icon">
                    <span>📝</span>
                </div>

                <h1>Online Examination</h1>

                <p className="login-subtitle">
                    Welcome back! Sign in to continue.
                </p>

                <form onSubmit={handleSubmit}>

                    <div className="login-form-group">
                        <label htmlFor="login-role">Login As</label>

                        <select
                            id="login-role"
                            value={role}
                            onChange={(event) => {
                                setRole(event.target.value);
                                setMessage("");
                            }}
                            disabled={loading}
                        >
                            <option value="STUDENT">Student</option>
                            <option value="TEACHER">Teacher</option>
                        </select>
                    </div>

                    <div className="login-form-group">
                        <label htmlFor="login-email">
                            Email Address
                        </label>

                        <input
                            id="login-email"
                            type="email"
                            placeholder="Enter your email"
                            value={email}
                            onChange={(event) =>
                                setEmail(event.target.value)
                            }
                            autoComplete="username"
                            required
                            disabled={loading}
                        />
                    </div>

                    <div className="login-form-group">
                        <label htmlFor="login-password">
                            Password
                        </label>

                        <div className="password-input-wrapper">
                            <input
                                id="login-password"
                                type={showPassword ? "text" : "password"}
                                placeholder="Enter your password"
                                value={password}
                                onChange={(event) =>
                                    setPassword(event.target.value)
                                }
                                autoComplete="current-password"
                                required
                                disabled={loading}
                            />

                            <button
                                type="button"
                                className="password-toggle"
                                onClick={() =>
                                    setShowPassword(previous => !previous)
                                }
                                disabled={loading}
                                aria-label={
                                    showPassword
                                        ? "Hide password"
                                        : "Show password"
                                }
                            >
                                {showPassword ? "Hide" : "Show"}
                            </button>
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="login-button"
                        disabled={loading}
                    >
                        {loading ? "Signing in..." : "Sign In"}
                    </button>

                </form>

                {message && (
                    <p
                        className={
                            message === "Login successful!"
                                ? "login-success"
                                : "login-error"
                        }
                        role="status"
                    >
                        {message}
                    </p>
                )}

                <div className="login-footer">
                    Online Examination System
                </div>

            </div>
        </div>
    );
}

export default Login;


import { useState, useEffect } from "react";

import Login from "./pages/Login";
import TeacherDashboard from "./pages/TeacherDashboard";
import StudentDashboard from "./pages/StudentDashboard";

import { apiRequest } from "./services/api";

function App() {
    const [user, setUser] = useState(null);

    const [isLoggedIn, setIsLoggedIn] = useState(
        Boolean(localStorage.getItem("access_token"))
    );

    const [loading, setLoading] = useState(true);

    // Restore the logged-in user when the application loads
    useEffect(() => {

        async function fetchUser() {

            const token = localStorage.getItem("access_token");

            if (!token) {
                setIsLoggedIn(false);
                setLoading(false);
                return;
            }

            try {

                const data = await apiRequest("/auth/me");

                setUser(data);
                setIsLoggedIn(true);

            } catch (error) {

                localStorage.removeItem("access_token");

                setUser(null);
                setIsLoggedIn(false);

            } finally {

                setLoading(false);

            }
        }

        fetchUser();

    }, []);


    // Logout
    function handleLogout() {

        localStorage.removeItem("access_token");

        setUser(null);
        setIsLoggedIn(false);

    }


    // Application loading screen
    if (loading) {

        return (
            <div
                style={{
                    minHeight: "100vh",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    flexDirection: "column",
                    background: "#f1f5f9",
                    color: "#1e3a8a"
                }}
            >
                <h2>Online Examination</h2>
                <p>Loading your dashboard...</p>
            </div>
        );

    }


    // Login screen
    if (!isLoggedIn) {

        return (
            <Login
                onLogin={() => {
                    window.location.reload();
                }}
            />
        );

    }


    // Role-based dashboard
    return (

        <div className="app">

            {user?.role === "TEACHER" ? (

                <TeacherDashboard
                    onLogout={handleLogout}
                />

            ) : (

                <StudentDashboard
                    onLogout={handleLogout}
                />

            )}

        </div>

    );
}

export default App;

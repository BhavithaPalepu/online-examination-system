
const API_URL = "http://127.0.0.1:8000";

export async function apiRequest(endpoint, options = {}) {
    const token = localStorage.getItem("access_token");

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
            ...options.headers,
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
        }
    });

    // Safely read the response
    const responseText = await response.text();

    let data = {};

    if (responseText) {
        try {
            data = JSON.parse(responseText);
        } catch {
            data = { detail: responseText };
        }
    }

    // Handle expired or invalid authentication
    if (response.status === 401) {
        localStorage.removeItem("access_token");
        window.location.reload();

        throw new Error("Session expired. Please log in again.");
    }

    // Handle API errors
    if (!response.ok) {
        throw new Error(
            data.detail || "API request failed"
        );
    }

    return data;
}

import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
    withCredentials: true, // Crucial for session cookies
    headers: {
        "Content-Type": "application/json"
    }
});

// Response interceptor to format errors cleanly
api.interceptors.response.use(
    (response) => response,
    (error) => {
        const errorData = error.response?.data?.error || {
            code: "NETWORK_ERROR",
            message: error.message || "An unexpected error occurred."
        };
        return Promise.reject(errorData);
    }
);

export default api;

import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
    withCredentials: true, // JWT stays in the HTTP-only cookie
    headers: {
        "Content-Type": "application/json"
    }
});

// Response interceptor to format errors cleanly
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401 && !/\/auth\/(login|register)$/.test(error.config?.url || "")) {
            window.dispatchEvent(new Event("feeltok:unauthorized"));
        }
        const errorData = error.response?.data?.error || {
            code: "NETWORK_ERROR",
            message: error.message || "An unexpected error occurred."
        };
        return Promise.reject({ ...errorData, status: error.response?.status });
    }
);

export default api;

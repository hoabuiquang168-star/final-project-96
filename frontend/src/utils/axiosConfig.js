import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// Add a request interceptor to inject the token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Optional: Add a response interceptor to handle global errors (like 401 Unauthorized)
api.interceptors.response.use(
  (response) => {
    // If backend uses { success, data, message }, you can unpack it here or in components
    return response;
  },
  (error) => {
    if (error.response && error.response.status === 401) {
      // Token might be expired, log out user
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      // Redirect to login if needed: window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default api;

import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5050", // ✅ Fixed: Backend runs on port 5050
  timeout: 600000, // 10 minutes - needed for ML model download + processing all files
});

// ✅ Add auth token to all requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("authToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;

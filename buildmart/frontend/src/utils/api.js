import axios from 'axios';

// In dev: proxy to localhost:5000 via vite proxy (baseURL = '/api')
// In prod: use VITE_API_URL env variable
const baseURL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL,
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('bm_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('bm_token');
      localStorage.removeItem('bm_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;

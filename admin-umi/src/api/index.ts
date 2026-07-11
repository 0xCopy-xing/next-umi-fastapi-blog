import axios from 'axios';

export const API_ORIGIN = process.env.UMI_APP_API_ORIGIN || 'http://127.0.0.1:9105';

const api = axios.create({
  baseURL: `${API_ORIGIN}/api`,
  timeout: 10000,
});

api.interceptors.request.use((config) => {
  const stored = localStorage.getItem('hzj_admin_token');
  if (stored) {
    config.headers.Authorization = `Bearer ${stored}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('hzj_admin_token');
      window.location.href = '/login';
    }
    return Promise.reject(err.response?.data || err);
  }
);

export default api;

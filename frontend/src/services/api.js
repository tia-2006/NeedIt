import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'needit-token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = window.localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error.config?.url || '';
    if (
      error.response?.status === 401 &&
      !requestUrl.startsWith('/auth/')
    ) {
      window.dispatchEvent(new Event('needit:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export function getApiErrorMessage(error) {
  if (error.response?.data?.message) {
    return error.response.data.message;
  }
  if (!error.response) {
    return 'Could not connect to the NeedIt backend. Check that it is running on port 5000.';
  }
  return error.message || 'The request could not be completed.';
}

export default api;

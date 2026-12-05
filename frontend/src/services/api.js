import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:8000',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor — attach token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor — redirect on 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth
export const register = (data) => api.post('/api/auth/register', data);
export const login = (data) => api.post('/api/auth/login', data);
export const getMe = () => api.get('/api/auth/me');

// Documents
export const getDocuments = () => api.get('/api/documents');
export const createDocument = (data) => api.post('/api/documents', data);
export const getDocument = (id) => api.get(`/api/documents/${id}`);
export const updateDocument = (id, data) => api.put(`/api/documents/${id}`, data);
export const deleteDocument = (id) => api.delete(`/api/documents/${id}`);

// Collaborators
export const addCollaborator = (docId, email) =>
  api.post(`/api/documents/${docId}/collaborators`, { email, permission: 'write' });
export const getCollaborators = (docId) =>
  api.get(`/api/documents/${docId}/collaborators`);

export default api;

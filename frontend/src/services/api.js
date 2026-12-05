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

// Rooms
export const getRooms = () => api.get('/api/rooms');
export const createRoom = (data) => api.post('/api/rooms', data);
export const getRoom = (roomId) => api.get(`/api/rooms/${roomId}`);
export const updateRoom = (roomId, data) => api.put(`/api/rooms/${roomId}`, data);
export const deleteRoom = (roomId) => api.delete(`/api/rooms/${roomId}`);
export const joinRoomByCode = (roomCode) => api.post(`/api/rooms/join/${roomCode}`);
export const saveRoomContent = (roomId, data) => api.put(`/api/rooms/${roomId}/save`, data);
export const getRoomParticipants = (roomId) => api.get(`/api/rooms/${roomId}/participants`);
export const getInviteLink = (roomId) => api.post(`/api/rooms/${roomId}/invite`);
export const removeParticipant = (roomId, userId) =>
  api.delete(`/api/rooms/${roomId}/participants/${userId}`);

// Version History
export const getVersions = (roomId) => api.get(`/api/rooms/${roomId}/versions`);
export const createVersion = (roomId, data) => api.post(`/api/rooms/${roomId}/versions`, data);
export const getVersion = (roomId, versionId) =>
  api.get(`/api/rooms/${roomId}/versions/${versionId}`);
export const restoreVersion = (roomId, versionId) =>
  api.post(`/api/rooms/${roomId}/versions/${versionId}/restore`);

export default api;

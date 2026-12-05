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
        const redirect = encodeURIComponent(window.location.pathname + window.location.search);
        window.location.href = `/login?redirect=${redirect}`;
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
export const getJoinStatus = (roomId) => api.get(`/api/rooms/${roomId}/join-status`);
export const saveRoomContent = (roomId, data) => api.put(`/api/rooms/${roomId}/save`, data);
export const getRoomParticipants = (roomId) => api.get(`/api/rooms/${roomId}/participants`);
export const getPendingParticipants = (roomId) => api.get(`/api/rooms/${roomId}/pending`);
export const approveParticipant = (roomId, userId) =>
  api.post(`/api/rooms/${roomId}/participants/${userId}/approve`);
export const rejectParticipant = (roomId, userId) =>
  api.post(`/api/rooms/${roomId}/participants/${userId}/reject`);
export const getInviteLink = (roomId) => api.post(`/api/rooms/${roomId}/invite`);
export const removeParticipant = (roomId, userId) =>
  api.delete(`/api/rooms/${roomId}/participants/${userId}`);

// Room Files & Folder Upload
export const getRoomFiles = (roomId) => api.get(`/api/rooms/${roomId}/files`);
export const createRoomFile = (roomId, data) => api.post(`/api/rooms/${roomId}/files`, data);
export const uploadRoomFolder = (roomId, files) =>
  api.post(`/api/rooms/${roomId}/files/upload-folder`, { files });
export const getRoomFile = (roomId, fileId) => api.get(`/api/rooms/${roomId}/files/${fileId}`);
export const saveRoomFile = (roomId, fileId, data) =>
  api.put(`/api/rooms/${roomId}/files/${fileId}`, data);
export const deleteRoomFile = (roomId, fileId) =>
  api.delete(`/api/rooms/${roomId}/files/${fileId}`);

// Email Invitations
export const sendEmailInvite = (roomId, data) => api.post(`/api/rooms/${roomId}/invite-email`, data);
export const getRoomInvitations = (roomId) => api.get(`/api/rooms/${roomId}/invitations`);
export const acceptInvitation = (token) => api.get(`/api/rooms/accept-invite/${token}`);

// Version History
export const getVersions = (roomId) => api.get(`/api/rooms/${roomId}/versions`);
export const createVersion = (roomId, data) => api.post(`/api/rooms/${roomId}/versions`, data);
export const getVersion = (roomId, versionId) =>
  api.get(`/api/rooms/${roomId}/versions/${versionId}`);
export const restoreVersion = (roomId, versionId) =>
  api.post(`/api/rooms/${roomId}/versions/${versionId}/restore`);

// Chat History
export const getChatHistory = (roomId, limit) =>
  api.get(`/api/rooms/${roomId}/chat${limit ? `?limit=${limit}` : ''}`);

// AI Request History
export const getAIHistory = (roomId, limit) =>
  api.get(`/api/rooms/${roomId}/ai-history${limit ? `?limit=${limit}` : ''}`);

// AI
export const aiSuggest = (data, roomId) =>
  api.post(`/api/ai/suggest${roomId ? `?room_id=${roomId}` : ''}`, data);
export const aiExplain = (data, roomId) =>
  api.post(`/api/ai/explain${roomId ? `?room_id=${roomId}` : ''}`, data);
export const aiDebug = (data, roomId) =>
  api.post(`/api/ai/debug${roomId ? `?room_id=${roomId}` : ''}`, data);
export const aiGenerateTests = (data, roomId) =>
  api.post(`/api/ai/generate-tests${roomId ? `?room_id=${roomId}` : ''}`, data);

// Code Execution
export const executeCode = (data) => api.post('/api/execute/run', data);

// GitHub
export const getGitHubOAuthUrl = () => api.get('/api/github/oauth/url');
export const gitHubCallback = (code, state) =>
  api.post(`/api/github/oauth/callback?code=${code}&state=${state}`);
export const getGitHubRepos = (ghToken, page) =>
  api.get(`/api/github/repos?github_token=${ghToken}&page=${page || 1}`);
export const getRepoContents = (ghToken, owner, repo, path, ref) => {
  const params = new URLSearchParams({ github_token: ghToken });
  if (path) params.set('path', path);
  if (ref) params.set('ref', ref);
  return api.get(`/api/github/repos/${owner}/${repo}/contents?${params}`);
};
export const getRepoFile = (ghToken, owner, repo, path, ref) => {
  const params = new URLSearchParams({ github_token: ghToken, path });
  if (ref) params.set('ref', ref);
  return api.get(`/api/github/repos/${owner}/${repo}/file?${params}`);
};
export const gitHubCommit = (ghToken, data) =>
  api.post(`/api/github/commit?github_token=${ghToken}`, data);
export const getRepoBranches = (ghToken, owner, repo) =>
  api.get(`/api/github/repos/${owner}/${repo}/branches?github_token=${ghToken}`);
export const createRepoBranch = (ghToken, data) =>
  api.post(`/api/github/repos/branch?github_token=${ghToken}`, data);

export default api;

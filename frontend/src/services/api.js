// frontend/src/services/api.js
import axios from 'axios';
import { getToken } from './auth.service';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Interceptor para agregar token
api.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// ========== WHATSAPP ==========

export const connectWhatsApp = async () => {
  const response = await api.post('/api/whatsapp/connect');
  return response.data;
};

export const disconnectWhatsApp = async () => {
  const response = await api.post('/api/whatsapp/disconnect');
  return response.data;
};

export const getWhatsAppStatus = async () => {
  const response = await api.get('/api/whatsapp/status');
  return response.data;
};

export const sendWhatsAppMessage = async (conversationId, content) => {
  const response = await api.post('/api/whatsapp/send', {
    conversationId,
    content
  });
  return response.data;
};

// ========== CONVERSATIONS ==========

export const getConversations = async (filters = {}) => {
  const params = new URLSearchParams();
  
  if (filters.status) params.append('status', filters.status);
  if (filters.search) params.append('search', filters.search);
  
  const response = await api.get(`/api/conversations?${params.toString()}`);
  return response.data;
};

export const getConversationById = async (id) => {
  const response = await api.get(`/api/conversations/${id}`);
  return response.data;
};

export const updateConversation = async (id, updates) => {
  const response = await api.patch(`/api/conversations/${id}`, updates);
  return response.data;
};

export const getDashboardStats = async () => {
  const response = await api.get('/api/conversations/stats');
  return response.data;
};

// ========== PLANS (PUBLIC) ==========

export const getPublicPlans = async () => {
  const response = await axios.get(`${API_URL}/api/business/plans`);
  return response.data.data;
};

export default api;
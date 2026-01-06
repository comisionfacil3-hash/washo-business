// frontend/src/services/knowledge.service.js
import axios from 'axios';
import { getToken } from './auth.service';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

/**
 * Obtener todos los items de conocimiento
 */
export const getKnowledge = async (type = 'all') => {
  const response = await axios.get(`${API_URL}/api/knowledge`, {
    headers: {
      Authorization: `Bearer ${getToken()}`
    },
    params: { type }
  });
  return response.data.data;
};

/**
 * Crear nuevo item de conocimiento
 */
export const createKnowledge = async (data) => {
  const response = await axios.post(`${API_URL}/api/knowledge`, data, {
    headers: {
      Authorization: `Bearer ${getToken()}`
    }
  });
  return response.data.data;
};

/**
 * Actualizar item de conocimiento
 */
export const updateKnowledge = async (id, data) => {
  const response = await axios.put(`${API_URL}/api/knowledge/${id}`, data, {
    headers: {
      Authorization: `Bearer ${getToken()}`
    }
  });
  return response.data.data;
};

/**
 * Eliminar item de conocimiento
 */
export const deleteKnowledge = async (id) => {
  const response = await axios.delete(`${API_URL}/api/knowledge/${id}`, {
    headers: {
      Authorization: `Bearer ${getToken()}`
    }
  });
  return response.data;
};

/**
 * Buscar en base de conocimiento
 */
export const searchKnowledge = async (query, limit = 5) => {
  const response = await axios.get(`${API_URL}/api/knowledge/search`, {
    headers: {
      Authorization: `Bearer ${getToken()}`
    },
    params: { query, limit }
  });
  return response.data.data;
};

/**
 * Obtener estadísticas
 */
export const getKnowledgeStats = async () => {
  const response = await axios.get(`${API_URL}/api/knowledge/stats`, {
    headers: {
      Authorization: `Bearer ${getToken()}`
    }
  });
  return response.data.data;
};
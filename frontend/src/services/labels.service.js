// frontend/src/services/labels.service.js
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// Helper para obtener headers con token
const getAuthHeader = () => {
  const token = localStorage.getItem('token');
  return {
    headers: {
      Authorization: `Bearer ${token}`
    }
  };
};

/**
 * Obtener todas las etiquetas
 */
export const getLabels = async () => {
  const response = await axios.get(
    `${API_URL}/api/labels`,
    getAuthHeader()
  );
  return response.data.data;
};

/**
 * Obtener configuración de notificaciones
 */
export const getNotificationSettings = async () => {
  const response = await axios.get(
    `${API_URL}/api/labels/notification-settings`,
    getAuthHeader()
  );
  return response.data.data;
};

/**
 * Actualizar configuración de notificaciones
 */
export const updateNotificationSettings = async (settings) => {
  const response = await axios.put(
    `${API_URL}/api/labels/notification-settings`,
    settings,
    getAuthHeader()
  );
  return response.data;
};

/**
 * Obtener estadísticas de etiquetas
 */
export const getLabelsStats = async () => {
  const response = await axios.get(
    `${API_URL}/api/labels/stats`,
    getAuthHeader()
  );
  return response.data.data;
};

/**
 * Actualizar etiqueta (solo campos permitidos)
 */
export const updateLabel = async (labelId, data) => {
  const response = await axios.put(
    `${API_URL}/api/labels/${labelId}`,
    data,
    getAuthHeader()
  );
  return response.data;
};
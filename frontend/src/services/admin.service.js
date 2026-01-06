// frontend/src/services/admin.service.js
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

/**
 * Obtener token de autenticación
 */
const getAuthHeader = () => {
  const token = localStorage.getItem('token');
  return {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  };
};

/**
 * DASHBOARD ADMIN
 */
export const getAdminStats = async () => {
  const response = await axios.get(`${API_URL}/api/admin/stats`, getAuthHeader());
  return response.data.data;
};

/**
 * GESTIÓN DE NEGOCIOS
 */
export const getBusinesses = async (filter = 'all', search = '') => {
  const params = new URLSearchParams();
  if (filter && filter !== 'all') params.append('filter', filter);
  if (search) params.append('search', search);
  
  const response = await axios.get(
    `${API_URL}/api/admin/businesses?${params.toString()}`,
    getAuthHeader()
  );
  return response.data.data;
};

export const updateBusiness = async (businessId, updates) => {
  const response = await axios.put(
    `${API_URL}/api/admin/businesses/${businessId}`,
    updates,
    getAuthHeader()
  );
  return response.data.data;
};

export const deleteBusiness = async (businessId) => {
  const response = await axios.delete(
    `${API_URL}/api/admin/businesses/${businessId}`,
    getAuthHeader()
  );
  return response.data;
};

export const extendDemo = async (businessId, days) => {
  const response = await axios.post(
    `${API_URL}/api/admin/businesses/${businessId}/extend-demo`,
    { days },
    getAuthHeader()
  );
  return response.data;
};

export const changePlan = async (businessId, planType) => {
  const response = await axios.post(
    `${API_URL}/api/admin/businesses/${businessId}/change-plan`,
    { plan_type: planType },
    getAuthHeader()
  );
  return response.data;
};

/**
 * GESTIÓN DE PLANES
 */
export const getPlans = async () => {
  const response = await axios.get(`${API_URL}/api/admin/plans`, getAuthHeader());
  return response.data.data;
};

export const createPlan = async (planData) => {
  const response = await axios.post(
    `${API_URL}/api/admin/plans`,
    planData,
    getAuthHeader()
  );
  return response.data.data;
};

export const updatePlan = async (planId, updates) => {
  const response = await axios.put(
    `${API_URL}/api/admin/plans/${planId}`,
    updates,
    getAuthHeader()
  );
  return response.data.data;
};

export const deletePlan = async (planId) => {
  const response = await axios.delete(
    `${API_URL}/api/admin/plans/${planId}`,
    getAuthHeader()
  );
  return response.data;
};

/**
 * GESTIÓN DE PAGOS
 */
export const getPayments = async (status = null) => {
  const params = status ? `?status=${status}` : '';
  const response = await axios.get(
    `${API_URL}/api/admin/payments${params}`,
    getAuthHeader()
  );
  return response.data.data;
};

export const verifyPayment = async (paymentId, notes = '') => {
  const response = await axios.put(
    `${API_URL}/api/admin/payments/${paymentId}/verify`,
    { admin_notes: notes },
    getAuthHeader()
  );
  return response.data;
};

export const rejectPayment = async (paymentId, reason) => {
  const response = await axios.put(
    `${API_URL}/api/admin/payments/${paymentId}/reject`,
    { admin_notes: reason },
    getAuthHeader()
  );
  return response.data;
};

/**
 * CONFIGURACIÓN DEL SISTEMA
 */
export const getSystemConfig = async () => {
  const response = await axios.get(`${API_URL}/api/admin/config`, getAuthHeader());
  return response.data.data;
};

export const updateSystemConfig = async (config) => {
  const response = await axios.put(
    `${API_URL}/api/admin/config`,
    config,
    getAuthHeader()
  );
  return response.data;
};

/**
 * GESTIÓN DE USUARIOS
 */
export const getUsers = async (role = 'all', search = '') => {
  const params = new URLSearchParams();
  if (role && role !== 'all') params.append('role', role);
  if (search) params.append('search', search);
  
  const response = await axios.get(
    `${API_URL}/api/admin/users?${params.toString()}`,
    getAuthHeader()
  );
  return response.data.data;
};

export const createUser = async (userData) => {
  const response = await axios.post(
    `${API_URL}/api/admin/users`,
    userData,
    getAuthHeader()
  );
  return response.data;
};

export const createAdmin = async (adminData) => {
  const response = await axios.post(
    `${API_URL}/api/admin/users/create-admin`,
    adminData,
    getAuthHeader()
  );
  return response.data;
};

export const deleteUser = async (userId) => {
  const response = await axios.delete(
    `${API_URL}/api/admin/users/${userId}`,
    getAuthHeader()
  );
  return response.data;
};


// Cambiar contraseña de usuario
export const resetUserPassword = async (userId, newPassword) => {
  const response = await axios.post(
    `${API_URL}/api/admin/users/${userId}/reset-password`,
    { newPassword },
    getAuthHeader()
  );
  return response.data;
};

/**
 * Obtener analytics detallados para el admin dashboard
 * @param {string} period - '7d', '30d', '90d', 'all'
 */
export const getAdminAnalytics = async (period = '30d') => {
  const response = await axios.get(
    `${API_URL}/api/admin/analytics?period=${period}`,
    getAuthHeader()
  );
  return response.data.data;
};

/**
 * Obtener métricas de actividad de usuarios
 */
export const getUserActivity = async () => {
  const response = await axios.get(
    `${API_URL}/api/admin/analytics/users`,
    getAuthHeader()
  );
  return response.data.data;
};

/**
 * Obtener métricas de crecimiento
 */
export const getGrowthMetrics = async () => {
  const response = await axios.get(
    `${API_URL}/api/admin/analytics/growth`,
    getAuthHeader()
  );
  return response.data.data;
};
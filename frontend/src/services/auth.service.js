// frontend/src/services/auth.service.js
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// Crear instancia de axios con configuración base
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Interceptor para agregar token a todas las peticiones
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

/**
 * Login con email y contraseña
 */
export const loginWithEmail = async (email, password) => {
  try {
    const response = await api.post('/api/auth/login', {
      email,
      password
    });

    // Guardar token y usuario en localStorage
    localStorage.setItem('token', response.data.token);
    localStorage.setItem('user', JSON.stringify(response.data.user));

    return response.data;
  } catch (error) {
    throw error.response?.data || { error: 'Error al iniciar sesión' };
  }
};

/**
 * Login con Google
 */
export const loginWithGoogle = () => {
  window.location.href = `${API_URL}/api/auth/google`;
};

/**
 * Registro con email y contraseña
 */
export const register = async (email, password, fullName, businessName) => {
  try {
    const response = await api.post('/api/auth/register', {
      email,
      password,
      full_name: fullName,
      business_name: businessName
    });

    // Guardar token y usuario en localStorage
    localStorage.setItem('token', response.data.token);
    localStorage.setItem('user', JSON.stringify(response.data.user));

    return response.data;
  } catch (error) {
    throw error.response?.data || { error: 'Error al registrar' };
  }
};

/**
 * Verificar token y obtener usuario actual del servidor
 */
export const verifyToken = async () => {
  try {
    const token = getToken();
    if (!token) {
      throw new Error('No token found');
    }

    const response = await api.get('/api/auth/me');

    // La respuesta viene como { user: {...} }
    // Actualizar usuario en localStorage con datos frescos
    localStorage.setItem('user', JSON.stringify(response.data.user));

    return response.data.user;
  } catch (error) {
    console.error('Error verifying token:', error);
    // Si el token es inválido, limpiar localStorage
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    throw error;
  }
};

/**
 * Logout
 */
export const logout = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = '/login';
};

/**
 * Obtener usuario actual
 */
export const getCurrentUser = () => {
  const userStr = localStorage.getItem('user');
  return userStr ? JSON.parse(userStr) : null;
};

/**
 * Obtener token
 */
export const getToken = () => {
  return localStorage.getItem('token');
};

/**
 * Verificar si el usuario está autenticado
 */
export const isAuthenticated = () => {
  return !!getToken();
};
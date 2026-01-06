// frontend/src/context/AuthContext.jsx
import { createContext, useContext, useState, useEffect } from 'react';
import { 
  loginWithEmail, 
  loginWithGoogle, 
  register, 
  logout, 
  getCurrentUser, 
  getToken,
  verifyToken
} from '../services/auth.service';

// Crear el contexto
const AuthContext = createContext(null);

// Provider del contexto
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Verificar si hay usuario al cargar la aplicación
useEffect(() => {
  const loadUser = async () => {
    try {
      console.log('🔍 AuthContext: Iniciando carga de usuario...');
      const token = getToken();
      console.log('🔍 Token encontrado:', !!token);
      
      if (token) {
        console.log('🔍 Llamando a verifyToken()...');
        const userData = await verifyToken();
        console.log('✅ Usuario verificado:', userData);
        setUser(userData);
        console.log('✅ Usuario guardado en estado');
      }
    } catch (error) {
      console.error('❌ Error loading user:', error);
      console.error('❌ Error completo:', error.message, error.response);
      // Si hay error, limpiar sesión
      logout();
    } finally {
      console.log('🏁 Loading finalizado');
      setLoading(false);
    }
  };

  loadUser();
}, []);

  // Función para login
  const handleLogin = async (email, password) => {
    const data = await loginWithEmail(email, password);
    setUser(data.user);
    return data;
  };

  // Función para registro
  const handleRegister = async (email, password, fullName, businessName) => {
    const data = await register(email, password, fullName, businessName);
    setUser(data.user);
    return data;
  };

  // Función para logout
  const handleLogout = () => {
    logout();
    setUser(null);
  };

  // Valor del contexto
  const value = {
    user,
    loading,
    login: handleLogin,
    register: handleRegister,
    logout: handleLogout,
    loginWithGoogle,
    setUser
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// Hook personalizado para usar el contexto
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return context;
}

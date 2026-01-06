// frontend/src/pages/auth/GoogleCallback.jsx
import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function GoogleCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setUser } = useAuth();

  useEffect(() => {
    const token = searchParams.get('token');
    
    if (token) {
      // Guardar token
      localStorage.setItem('token', token);
      
      // Decodificar token para obtener datos del usuario (simplificado)
      // En producción deberías hacer una llamada al backend para obtener el usuario completo
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(window.atob(base64));
      
      // Redirigir al dashboard
      navigate('/dashboard');
    } else {
      // Si no hay token, redirigir al login con error
      navigate('/login?error=google_auth_failed');
    }
  }, [searchParams, navigate, setUser]);

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center">
      <div className="text-center">
        <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-cyan-500 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4 animate-pulse">
          🚀
        </div>
        <h2 className="text-2xl font-bold text-slate-100 mb-2">
          Procesando autenticación...
        </h2>
        <p className="text-slate-400">
          Serás redirigido en un momento
        </p>
      </div>
    </div>
  );
}
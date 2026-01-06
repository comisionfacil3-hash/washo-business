// frontend/src/pages/Landing.jsx
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useEffect, useState } from 'react';
import { getPublicPlans } from '../services/api';

export default function Landing() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [plans, setPlans] = useState([]);

  // Ya NO redirige automáticamente si hay usuario
  // Ahora pueden ver el Landing estando logueados

  useEffect(() => {
    loadPlans();
  }, []);

  const loadPlans = async () => {
    try {
      const data = await getPublicPlans();
      setPlans(data);
    } catch (error) {
      console.error('Error loading plans:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900/20 to-slate-900">
      <nav className="bg-slate-900/80 backdrop-blur-sm border-b border-slate-700/50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-cyan-500 rounded-xl flex items-center justify-center text-xl shadow-lg shadow-purple-500/30">
                🚀
              </div>
              <span className="text-xl font-bold text-slate-100">Washo Business</span>
            </div>
            <div className="flex items-center gap-4">
              {user ? (
                // Si está logueado, mostrar botón al dashboard
                <a 
                  href={user.role === 'admin' ? '/admin' : '/dashboard'} 
                  className="px-6 py-2 bg-gradient-to-r from-purple-600 to-purple-500 text-white rounded-lg font-semibold hover:from-purple-700 hover:to-purple-600 shadow-lg shadow-purple-500/40 transition-all"
                >
                  Ir al Dashboard
                </a>
              ) : (
                // Si NO está logueado, mostrar Login y Registro
                <>
                  <a href="/login" className="px-4 py-2 text-slate-300 hover:text-white font-medium transition-colors">
                    Iniciar Sesión
                  </a>
                  <a href="/register" className="px-6 py-2 bg-gradient-to-r from-purple-600 to-purple-500 text-white rounded-lg font-semibold hover:from-purple-700 hover:to-purple-600 shadow-lg shadow-purple-500/40 transition-all">
                    Prueba Gratis
                  </a>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-6 py-20">
        {/* Hero Section */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-purple-900/30 border border-purple-500/30 rounded-full mb-8">
            <span className="text-2xl">🤖</span>
            <span className="text-sm font-semibold text-purple-400">IA 24/7 para WhatsApp</span>
          </div>

          <h1 className="text-5xl md:text-6xl font-bold text-slate-100 mb-6">
            Automatiza tus ventas
            <br />
            <span className="bg-gradient-to-r from-purple-400 to-cyan-400 text-transparent bg-clip-text">
              por WhatsApp
            </span>
          </h1>

          <p className="text-xl text-slate-400 mb-10 max-w-2xl mx-auto">
            CRM con IA que atiende a tus clientes las 24 horas, califica leads automáticamente
            y aumenta tus ventas sin esfuerzo.
          </p>

          <div className="flex items-center justify-center gap-4 mb-16">
            {user ? (
              <a 
                href={user.role === 'admin' ? '/admin' : '/dashboard'} 
                className="px-8 py-4 bg-gradient-to-r from-purple-600 to-purple-500 text-white rounded-xl font-bold text-lg hover:from-purple-700 hover:to-purple-600 shadow-2xl shadow-purple-500/40 transition-all transform hover:scale-105"
              >
                Ir al Dashboard
              </a>
            ) : (
              <>
                <a href="/register" className="px-8 py-4 bg-gradient-to-r from-purple-600 to-purple-500 text-white rounded-xl font-bold text-lg hover:from-purple-700 hover:to-purple-600 shadow-2xl shadow-purple-500/40 transition-all transform hover:scale-105">
                  Prueba Gratis 15 Días
                </a>
                <a href="/login" className="px-8 py-4 bg-slate-800 text-slate-100 rounded-xl font-bold text-lg hover:bg-slate-700 transition-all">
                  Ya tengo cuenta
                </a>
              </>
            )}
          </div>

          {/* Features */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-20">
            <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-2xl p-8 border border-slate-700/50 shadow-xl">
              <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-purple-500 rounded-xl flex items-center justify-center text-3xl mb-4 mx-auto">
                💬
              </div>
              <h3 className="text-xl font-bold text-slate-100 mb-3">WhatsApp 24/7</h3>
              <p className="text-slate-400">
                Conecta tu número de WhatsApp y deja que la IA responda automáticamente a tus clientes.
              </p>
            </div>

            <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-2xl p-8 border border-slate-700/50 shadow-xl">
              <div className="w-16 h-16 bg-gradient-to-br from-cyan-600 to-cyan-500 rounded-xl flex items-center justify-center text-3xl mb-4 mx-auto">
                🎯
              </div>
              <h3 className="text-xl font-bold text-slate-100 mb-3">Calificación de Leads</h3>
              <p className="text-slate-400">
                La IA detecta automáticamente clientes listos para comprar y los etiqueta.
              </p>
            </div>

            <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-2xl p-8 border border-slate-700/50 shadow-xl">
              <div className="w-16 h-16 bg-gradient-to-br from-emerald-600 to-emerald-500 rounded-xl flex items-center justify-center text-3xl mb-4 mx-auto">
                📊
              </div>
              <h3 className="text-xl font-bold text-slate-100 mb-3">Analytics en Tiempo Real</h3>
              <p className="text-slate-400">
                Dashboard con métricas, gráficas y reportes para tomar mejores decisiones.
              </p>
            </div>
          </div>
        </div>

        {/* Pricing Section */}
        <div className="mt-32">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-slate-100 mb-4">
              Planes y Precios
            </h2>
            <p className="text-lg text-slate-400">
              Elige el plan perfecto para tu negocio
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className={`bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-2xl p-6 border shadow-xl hover:shadow-2xl transition-all ${
                  plan.name.toLowerCase() === 'pro'
                    ? 'border-purple-500/50 ring-2 ring-purple-500/30'
                    : 'border-slate-700/50'
                }`}
              >
                {plan.name.toLowerCase() === 'pro' && (
                  <div className="bg-purple-600 text-white text-xs font-bold px-3 py-1 rounded-full inline-block mb-4">
                    🌟 RECOMENDADO
                  </div>
                )}

                <h3 className="text-2xl font-bold text-slate-100 mb-2">{plan.name}</h3>
                <p className="text-sm text-slate-400 mb-4 min-h-[40px]">{plan.description}</p>

                <div className="mb-6">
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-bold text-purple-400">
                      Bs. {plan.price_monthly}
                    </span>
                    <span className="text-slate-500">/mes</span>
                  </div>
                </div>

                <div className="space-y-3 mb-6">
                  <div className="flex items-start gap-2 text-sm">
                    <span className="text-purple-400 mt-0.5">✓</span>
                    <span className="text-slate-300">
                      {plan.max_messages_per_day === -1
                        ? 'Mensajes ilimitados'
                        : `${plan.max_messages_per_day} mensajes IA/día`}
                    </span>
                  </div>
                  <div className="flex items-start gap-2 text-sm">
                    <span className="text-purple-400 mt-0.5">✓</span>
                    <span className="text-slate-300">
                      {plan.max_conversations === -1
                        ? 'Conversaciones ilimitadas'
                        : `${plan.max_conversations} conversaciones`}
                    </span>
                  </div>
                  <div className="flex items-start gap-2 text-sm">
                    <span className="text-purple-400 mt-0.5">✓</span>
                    <span className="text-slate-300">
                      {plan.max_knowledge_items === -1
                        ? 'Base de conocimiento ilimitada'
                        : `${plan.max_knowledge_items} items en base conocimiento`}
                    </span>
                  </div>
                  <div className="flex items-start gap-2 text-sm">
                    <span className="text-purple-400 mt-0.5">✓</span>
                    <span className="text-slate-300">
                      {plan.max_users === -1
                        ? 'Usuarios ilimitados'
                        : `${plan.max_users} usuario${plan.max_users > 1 ? 's' : ''}`}
                    </span>
                  </div>
                </div>

                <a
                  href="/register"
                  className={`block w-full py-3 rounded-lg font-semibold text-center transition-all ${
                    plan.name.toLowerCase() === 'pro'
                      ? 'bg-gradient-to-r from-purple-600 to-purple-500 text-white hover:from-purple-700 hover:to-purple-600 shadow-lg shadow-purple-500/40'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  }`}
                >
                  {plan.name.toLowerCase() === 'demo' ? 'Probar Gratis' : 'Comenzar'}
                </a>
              </div>
            ))}
          </div>

          <div className="text-center mt-8">
            <p className="text-sm text-slate-500">
              💳 Todos los planes incluyen 15 días de prueba gratis
            </p>
          </div>
        </div>

        {/* Social Proof */}
        <div className="mt-20 text-center">
          <p className="text-sm text-slate-500 mb-4">Confiado por empresas en Bolivia</p>
          <div className="flex items-center justify-center gap-8">
            <div className="text-2xl">🏢</div>
            <div className="text-2xl">🛒</div>
            <div className="text-2xl">🍕</div>
            <div className="text-2xl">🏡</div>
            <div className="text-2xl">🎓</div>
          </div>
        </div>
      </div>

      <footer className="border-t border-slate-800 mt-20">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-purple-600 to-cyan-500 rounded-lg flex items-center justify-center text-lg">
                🚀
              </div>
              <span className="text-sm text-slate-400">© 2025 WASHO SRL. Todos los derechos reservados.</span>
            </div>
            <div className="flex items-center gap-6">
              <a href="#" className="text-sm text-slate-400 hover:text-slate-300">Términos</a>
              <a href="#" className="text-sm text-slate-400 hover:text-slate-300">Privacidad</a>
              <a href="#" className="text-sm text-slate-400 hover:text-slate-300">Contacto</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
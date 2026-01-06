// frontend/src/pages/client/Dashboard.jsx
import { useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useBusiness } from '../../context/BusinessContext';
import { useNavigate } from 'react-router-dom';
import WhatsAppConnect from '../../components/dashboard/WhatsAppConnect';

export default function Dashboard() {
  const { user } = useAuth();
  const { stats, loading, refreshStats } = useBusiness();
  const navigate = useNavigate();

  useEffect(() => {
    refreshStats();
  }, []);

  // Calcular días restantes del demo
  const daysLeft = user?.planExpiresAt 
    ? Math.ceil((new Date(user.planExpiresAt) - new Date()) / (1000 * 60 * 60 * 24))
    : 0;
  
  const isDemo = user?.planType === 'demo';
  const isPlanExpiring = daysLeft <= 5;

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-cyan-500 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4 animate-pulse">
            🚀
          </div>
          <p className="text-slate-400">Cargando dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto">
        
        {/* Demo Warning */}
        {isDemo && isPlanExpiring && (
          <div className="mb-6 bg-gradient-to-r from-amber-900/20 to-orange-900/20 rounded-xl p-4 border-2 border-amber-500/40">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-3xl">⚠️</span>
                <div>
                  <h3 className="text-lg font-bold text-amber-400">
                    Tu demo expira en {daysLeft} {daysLeft === 1 ? 'día' : 'días'}
                  </h3>
                  <p className="text-sm text-amber-200">
                    Contacta con nosotros para continuar usando Washo Business
                  </p>
                </div>
              </div>
              <button
                onClick={() => navigate('/dashboard/plans')}
                className="px-6 py-2.5 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-lg font-semibold hover:from-amber-700 hover:to-orange-700 transition-all shadow-lg"
              >
                Contratar Ahora
              </button>
            </div>
          </div>
        )}

        {/* Header with Plan Badge */}
        <div className="mb-8 flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-100 mb-2">
              ¡Bienvenido, {user?.full_name}! 🎉
            </h1>
            <p className="text-slate-400">
              Panel de control de {user?.businessName || 'tu negocio'}
            </p>
          </div>
          
          {/* Plan Badge */}
          <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-4 border border-slate-700/50 shadow-xl">
            <div className="flex items-center gap-3">
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                user?.planType === 'demo' ? 'bg-amber-900/30 text-amber-400' :
                user?.planType === 'basic' ? 'bg-blue-900/30 text-blue-400' :
                user?.planType === 'pro' ? 'bg-purple-900/30 text-purple-400' :
                'bg-emerald-900/30 text-emerald-400'
              }`}>
                {user?.planType?.toUpperCase() || 'DEMO'}
              </span>
              {user?.planExpiresAt && (
                <div className="text-right">
                  <p className="text-xs text-slate-500">
                    {isDemo ? 'Demo expira' : 'Renueva'}
                  </p>
                  <p className="text-sm font-semibold text-slate-300">
                    {new Date(user.planExpiresAt).toLocaleDateString('es-BO')}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* WhatsApp Connection Card */}
        <div className="mb-8">
          <WhatsAppConnect />
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          
          {/* Total Conversaciones */}
          <div className="bg-gradient-to-br from-purple-900/20 to-slate-800/30 rounded-xl p-6 border border-purple-500/30 shadow-xl">
            <div className="flex items-start justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-purple-600 flex items-center justify-center text-2xl">
                💬
              </div>
              <span className="text-xs text-purple-400 font-semibold">
                {stats?.conversations_growth > 0 ? `+${stats.conversations_growth}%` : '—'}
              </span>
            </div>
            <h3 className="text-2xl font-bold text-slate-100 mb-1">
              {stats?.total_conversations || 0}
            </h3>
            <p className="text-sm text-slate-400">Total Conversaciones</p>
          </div>

          {/* Mensajes IA */}
          <div className="bg-gradient-to-br from-cyan-900/20 to-slate-800/30 rounded-xl p-6 border border-cyan-500/30 shadow-xl">
            <div className="flex items-start justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-cyan-600 flex items-center justify-center text-2xl">
                🤖
              </div>
              <span className="text-xs text-cyan-400 font-semibold">
                Hoy: {stats?.ai_messages_today || 0}/{stats?.ai_messages_limit || 15}
              </span>
            </div>
            <h3 className="text-2xl font-bold text-slate-100 mb-1">
              {stats?.total_ai_messages || 0}
            </h3>
            <p className="text-sm text-slate-400">Respuestas con IA</p>
          </div>

          {/* Leads Calificados */}
          <div className="bg-gradient-to-br from-emerald-900/20 to-slate-800/30 rounded-xl p-6 border border-emerald-500/30 shadow-xl">
            <div className="flex items-start justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-emerald-600 flex items-center justify-center text-2xl">
                🔥
              </div>
              <span className="text-xs text-emerald-400 font-semibold">
                {stats?.leads_growth > 0 ? `+${stats.leads_growth}%` : '—'}
              </span>
            </div>
            <h3 className="text-2xl font-bold text-slate-100 mb-1">
              {stats?.qualified_leads || 0}
            </h3>
            <p className="text-sm text-slate-400">Leads Calificados</p>
          </div>

          {/* Ventas */}
          <div className="bg-gradient-to-br from-amber-900/20 to-slate-800/30 rounded-xl p-6 border border-amber-500/30 shadow-xl">
            <div className="flex items-start justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-amber-600 flex items-center justify-center text-2xl">
                💰
              </div>
              <span className="text-xs text-amber-400 font-semibold">Este mes</span>
            </div>
            <h3 className="text-2xl font-bold text-slate-100 mb-1">
              {stats?.sales_count || 0}
            </h3>
            <p className="text-sm text-slate-400">Ventas Generadas</p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          
          {/* Analytics */}
          <button
            onClick={() => navigate('/dashboard/analytics')}
            className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-6 border border-slate-700/50 shadow-xl hover:shadow-2xl transition-all group text-left"
          >
            <div className="flex items-center gap-4 mb-3">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-purple-600 to-purple-500 flex items-center justify-center text-2xl shadow-lg group-hover:scale-110 transition-transform">
                📈
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-100">Analytics</h3>
                <p className="text-sm text-slate-400">Métricas y reportes</p>
              </div>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-500">Ver estadísticas</span>
              <span className="text-purple-400 group-hover:translate-x-1 transition-transform">→</span>
            </div>
          </button>

          {/* Ver Conversaciones */}
          <button
            onClick={() => navigate('/dashboard/conversations')}
            className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-6 border border-slate-700/50 shadow-xl hover:shadow-2xl transition-all group text-left"
          >
            <div className="flex items-center gap-4 mb-3">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-cyan-600 to-cyan-500 flex items-center justify-center text-2xl shadow-lg group-hover:scale-110 transition-transform">
                💬
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-100">Conversaciones</h3>
                <p className="text-sm text-slate-400">Ver todas las conversaciones</p>
              </div>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-500">Administrar chats</span>
              <span className="text-cyan-400 group-hover:translate-x-1 transition-transform">→</span>
            </div>
          </button>

          {/* Base de Conocimiento */}
          <button
            onClick={() => navigate('/dashboard/knowledge')}
            className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-6 border border-slate-700/50 shadow-xl hover:shadow-2xl transition-all group text-left"
          >
            <div className="flex items-center gap-4 mb-3">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-emerald-600 to-emerald-500 flex items-center justify-center text-2xl shadow-lg group-hover:scale-110 transition-transform">
                📚
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-100">Conocimiento</h3>
                <p className="text-sm text-slate-400">FAQs, productos y políticas</p>
              </div>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-500">Entrenar la IA</span>
              <span className="text-emerald-400 group-hover:translate-x-1 transition-transform">→</span>
            </div>
          </button>

          {/* Configuración */}
          <button
            onClick={() => navigate('/dashboard/settings')}
            className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-6 border border-slate-700/50 shadow-xl hover:shadow-2xl transition-all group text-left"
          >
            <div className="flex items-center gap-4 mb-3">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-amber-600 to-amber-500 flex items-center justify-center text-2xl shadow-lg group-hover:scale-110 transition-transform">
                ⚙️
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-100">Configuración</h3>
                <p className="text-sm text-slate-400">Personaliza tu negocio</p>
              </div>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-500">Ajustes del sistema</span>
              <span className="text-amber-400 group-hover:translate-x-1 transition-transform">→</span>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
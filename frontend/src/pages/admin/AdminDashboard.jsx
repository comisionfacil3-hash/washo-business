// frontend/src/pages/admin/AdminDashboard.jsx
import { useState, useEffect } from 'react';
import { getAdminStats, getAdminAnalytics } from '../../services/admin.service';
import { 
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('30d'); // 7d, 30d, 90d, all

  useEffect(() => {
    loadData();
  }, [period]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [statsData, analyticsData] = await Promise.all([
        getAdminStats(),
        getAdminAnalytics(period)
      ]);
      setStats(statsData);
      setAnalytics(analyticsData);
    } catch (error) {
      console.error('Error loading admin data:', error);
      alert('Error al cargar datos del dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-900">
        <div className="text-slate-400 text-lg">⏳ Cargando dashboard...</div>
      </div>
    );
  }

  const COLORS = ['#a855f7', '#06b6d4', '#10b981', '#f59e0b', '#ef4444'];

  return (
    <div className="min-h-[calc(100vh-73px)] bg-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-100 mb-2">🎛️ Panel Administrador</h1>
            <p className="text-slate-400">Vista global del sistema Washo Business</p>
          </div>
          
          {/* Period Selector */}
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="px-4 py-2 bg-slate-700/50 border-2 border-slate-600/50 rounded-lg text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            <option value="7d">Últimos 7 días</option>
            <option value="30d">Últimos 30 días</option>
            <option value="90d">Últimos 90 días</option>
            <option value="all">Todo el tiempo</option>
          </select>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          
          {/* Total Negocios */}
          <div className="bg-gradient-to-br from-purple-900/20 to-slate-800/30 rounded-xl p-6 border border-purple-500/30 shadow-xl hover:shadow-2xl transition-all">
            <div className="flex items-center justify-between mb-4">
              <span className="text-3xl">💼</span>
              <span className="text-xs text-purple-400 font-semibold bg-purple-900/30 px-2 py-1 rounded">
                +{stats.new_businesses_this_month} este mes
              </span>
            </div>
            <h3 className="text-3xl font-bold text-slate-100 mb-1">{stats.total_businesses}</h3>
            <p className="text-sm text-slate-400 mb-3">Negocios Totales</p>
            <div className="flex items-center gap-4 text-xs">
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span className="text-slate-500">Activos: <span className="text-emerald-400 font-semibold">{stats.active_businesses}</span></span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                <span className="text-slate-500">Demo: <span className="text-amber-400 font-semibold">{stats.demo_businesses}</span></span>
              </div>
            </div>
          </div>

          {/* Ingresos Mensuales */}
          <div className="bg-gradient-to-br from-emerald-900/20 to-slate-800/30 rounded-xl p-6 border border-emerald-500/30 shadow-xl hover:shadow-2xl transition-all">
            <div className="flex items-center justify-between mb-4">
              <span className="text-3xl">💰</span>
              <span className="text-xs text-emerald-400 font-semibold bg-emerald-900/30 px-2 py-1 rounded">
                Este mes
              </span>
            </div>
            <h3 className="text-3xl font-bold text-slate-100 mb-1">Bs. {stats.monthly_revenue?.toLocaleString() || 0}</h3>
            <p className="text-sm text-slate-400 mb-3">Ingresos Mensuales</p>
            <div className="text-xs text-slate-500">
              MRR: <span className="text-emerald-400 font-semibold">Bs. {stats.mrr?.toLocaleString() || 0}</span>
            </div>
          </div>

          {/* Mensajes IA */}
          <div className="bg-gradient-to-br from-cyan-900/20 to-slate-800/30 rounded-xl p-6 border border-cyan-500/30 shadow-xl hover:shadow-2xl transition-all">
            <div className="flex items-center justify-between mb-4">
              <span className="text-3xl">🤖</span>
              <span className="text-xs text-cyan-400 font-semibold bg-cyan-900/30 px-2 py-1 rounded">
                Hoy: {stats.total_ai_messages_today || 0}
              </span>
            </div>
            <h3 className="text-3xl font-bold text-slate-100 mb-1">{stats.total_ai_messages?.toLocaleString() || 0}</h3>
            <p className="text-sm text-slate-400 mb-3">Mensajes IA Total</p>
            <div className="text-xs text-slate-500">
              Costo estimado: <span className="text-cyan-400 font-semibold">Bs. 0 (Groq FREE)</span>
            </div>
          </div>

          {/* Tasa de Conversión */}
          <div className="bg-gradient-to-br from-amber-900/20 to-slate-800/30 rounded-xl p-6 border border-amber-500/30 shadow-xl hover:shadow-2xl transition-all">
            <div className="flex items-center justify-between mb-4">
              <span className="text-3xl">📈</span>
              <span className="text-xs text-amber-400 font-semibold bg-amber-900/30 px-2 py-1 rounded">
                30 días
              </span>
            </div>
            <h3 className="text-3xl font-bold text-slate-100 mb-1">{stats.conversion_rate || 0}%</h3>
            <p className="text-sm text-slate-400 mb-3">Tasa de Conversión</p>
            <div className="text-xs text-slate-500">
              Demo → Pago: <span className="text-amber-400 font-semibold">{stats.demos_converted || 0}/{stats.total_demos || 0}</span>
            </div>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          
          {/* Revenue Over Time */}
          <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-6 border border-slate-700/50 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-100 mb-4 flex items-center gap-2">
              💵 Ingresos en el Tiempo
              <span className="text-xs text-slate-500 font-normal">(Últimos 6 meses)</span>
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={stats.revenue_chart || []}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="month" stroke="#94a3b8" style={{ fontSize: 12 }} />
                <YAxis stroke="#94a3b8" style={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #475569',
                    borderRadius: '8px'
                  }}
                  labelStyle={{ color: '#e2e8f0' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="revenue" 
                  stroke="#10b981" 
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill="url(#colorRevenue)" 
                  name="Bs."
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Plans Distribution */}
          <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-6 border border-slate-700/50 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-100 mb-4 flex items-center gap-2">
              📊 Distribución de Planes
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={stats.plans_distribution || []}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(entry) => `${entry.name}: ${entry.value}`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {(stats.plans_distribution || []).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #475569',
                    borderRadius: '8px'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* User Activity */}
          <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-6 border border-slate-700/50 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-100 mb-4 flex items-center gap-2">
              👥 Actividad de Usuarios
              <span className="text-xs text-slate-500 font-normal">(Últimos 7 días)</span>
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analytics?.user_activity || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="date" stroke="#94a3b8" style={{ fontSize: 12 }} />
                <YAxis stroke="#94a3b8" style={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #475569',
                    borderRadius: '8px'
                  }}
                />
                <Bar dataKey="logins" fill="#a855f7" name="Logins" />
                <Bar dataKey="messages" fill="#06b6d4" name="Mensajes" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Growth Metrics */}
          <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-6 border border-slate-700/50 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-100 mb-4">📈 Métricas de Crecimiento</h3>
            <div className="space-y-4">
              
              {/* New Signups Trend */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-slate-400">Nuevos Registros</span>
                  <span className="text-lg font-bold text-purple-400">
                    +{analytics?.growth?.new_signups || 0}%
                  </span>
                </div>
                <div className="w-full bg-slate-700/50 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-purple-600 to-purple-500 h-2 rounded-full transition-all" 
                    style={{width: `${Math.min(analytics?.growth?.new_signups || 0, 100)}%`}}
                  ></div>
                </div>
              </div>

              {/* Revenue Growth */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-slate-400">Crecimiento Ingresos</span>
                  <span className="text-lg font-bold text-emerald-400">
                    +{analytics?.growth?.revenue || 0}%
                  </span>
                </div>
                <div className="w-full bg-slate-700/50 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-emerald-600 to-emerald-500 h-2 rounded-full transition-all" 
                    style={{width: `${Math.min(analytics?.growth?.revenue || 0, 100)}%`}}
                  ></div>
                </div>
              </div>

              {/* AI Usage Growth */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-slate-400">Uso de IA</span>
                  <span className="text-lg font-bold text-cyan-400">
                    +{analytics?.growth?.ai_usage || 0}%
                  </span>
                </div>
                <div className="w-full bg-slate-700/50 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-cyan-600 to-cyan-500 h-2 rounded-full transition-all" 
                    style={{width: `${Math.min(analytics?.growth?.ai_usage || 0, 100)}%`}}
                  ></div>
                </div>
              </div>

              {/* Churn Rate */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-slate-400">Tasa de Abandono</span>
                  <span className="text-lg font-bold text-red-400">
                    {analytics?.growth?.churn_rate || 0}%
                  </span>
                </div>
                <div className="w-full bg-slate-700/50 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-red-600 to-red-500 h-2 rounded-full transition-all" 
                    style={{width: `${Math.min(analytics?.growth?.churn_rate || 0, 100)}%`}}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity & Alerts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Recent Signups */}
          <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-6 border border-slate-700/50 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-100">🆕 Últimos Registros</h3>
              <a 
                href="/admin/businesses" 
                className="text-xs text-purple-400 hover:text-purple-300 font-semibold"
              >
                Ver todos →
              </a>
            </div>
            
            <div className="space-y-3">
              {(stats.recent_signups || []).map(signup => (
                <div 
                  key={signup.id} 
                  className="flex items-center justify-between p-3 bg-slate-700/30 rounded-lg hover:bg-slate-700/50 transition-all cursor-pointer"
                  onClick={() => window.location.href = `/admin/businesses?id=${signup.id}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center text-sm font-bold text-white">
                      {signup.business_name?.charAt(0) || '?'}
                    </div>
                    <div>
                      <h4 className="font-semibold text-slate-100">{signup.business_name}</h4>
                      <p className="text-xs text-slate-400">{signup.owner_email}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${
                      signup.plan_type === 'demo' ? 'bg-amber-900/30 text-amber-400' : 
                      signup.plan_type === 'basic' ? 'bg-blue-900/30 text-blue-400' :
                      signup.plan_type === 'pro' ? 'bg-purple-900/30 text-purple-400' :
                      'bg-emerald-900/30 text-emerald-400'
                    }`}>
                      {signup.plan_type}
                    </span>
                    <p className="text-xs text-slate-500 mt-1">{signup.created_at_relative}</p>
                  </div>
                </div>
              ))}
              
              {(!stats.recent_signups || stats.recent_signups.length === 0) && (
                <div className="text-center py-8 text-slate-500">
                  No hay registros recientes
                </div>
              )}
            </div>
          </div>

          {/* Alerts & Notifications */}
          <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-6 border border-slate-700/50 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-100">🔔 Alertas Recientes</h3>
              <span className="text-xs text-slate-500">{(stats.alerts || []).length} alertas</span>
            </div>
            
            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              {(stats.alerts || []).map(alert => (
                <div 
                  key={alert.id} 
                  className={`p-3 rounded-lg border-l-4 ${
                    alert.type.includes('payment') ? 'bg-emerald-900/20 border-emerald-500' :
                    alert.type.includes('demo') ? 'bg-amber-900/20 border-amber-500' :
                    alert.type.includes('error') ? 'bg-red-900/20 border-red-500' :
                    'bg-purple-900/20 border-purple-500'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className="text-2xl flex-shrink-0">{alert.icon}</span>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-slate-100 truncate">{alert.title}</h4>
                      <p className="text-sm text-slate-400 mt-1 line-clamp-2">{alert.message}</p>
                      <p className="text-xs text-slate-500 mt-2">{alert.time}</p>
                    </div>
                  </div>
                </div>
              ))}
              
              {(!stats.alerts || stats.alerts.length === 0) && (
                <div className="text-center py-8 text-slate-500">
                  ✅ No hay alertas pendientes
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
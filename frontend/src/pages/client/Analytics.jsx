// frontend/src/pages/client/Analytics.jsx
import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getAnalyticsDashboard, exportToExcel, exportToPDF } from '../../services/analytics.service';
import { 
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';

export default function Analytics() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [period, setPeriod] = useState('30d'); // 7d, 30d, 90d, all

  useEffect(() => {
    loadData();
  }, [period]);

  const loadData = async () => {
    try {
      setLoading(true);
      const analytics = await getAnalyticsDashboard(period);
      setData(analytics);
    } catch (error) {
      console.error('Error loading analytics:', error);
      alert('Error al cargar analytics');
    } finally {
      setLoading(false);
    }
  };

  const handleExportExcel = async () => {
    try {
      setExporting(true);
      await exportToExcel();
      alert('✅ Archivo Excel descargado');
    } catch (error) {
      console.error('Error exporting:', error);
      alert('Error al exportar: ' + (error.response?.data?.error || error.message));
    } finally {
      setExporting(false);
    }
  };

  const handleExportPDF = async () => {
    try {
      setExporting(true);
      await exportToPDF(period);
      alert('✅ Reporte PDF descargado');
    } catch (error) {
      console.error('Error exporting PDF:', error);
      alert('Error al exportar PDF: ' + (error.response?.data?.error || error.message));
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-900">
        <div className="text-slate-400 text-lg">⏳ Cargando analytics...</div>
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
            <h1 className="text-3xl font-bold text-slate-100 mb-2">📊 Analytics</h1>
            <p className="text-slate-400">Métricas y estadísticas de tu negocio</p>
          </div>
          
          <div className="flex gap-3">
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

            {/* Export Buttons */}
            <button
              onClick={handleExportExcel}
              disabled={exporting}
              className="px-6 py-2 bg-gradient-to-r from-emerald-600 to-emerald-500 text-white rounded-lg font-semibold hover:from-emerald-700 hover:to-emerald-600 disabled:opacity-50 shadow-xl flex items-center gap-2"
            >
              {exporting ? '⏳' : '📊'} Exportar Excel
            </button>

            <button
              onClick={handleExportPDF}
              disabled={exporting}
              className="px-6 py-2 bg-gradient-to-r from-red-600 to-red-500 text-white rounded-lg font-semibold hover:from-red-700 hover:to-red-600 disabled:opacity-50 shadow-xl flex items-center gap-2"
            >
              {exporting ? '⏳' : '📄'} Exportar PDF
            </button>
          </div>
        </div>

        {/* KPIs Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          
          {/* Total Conversaciones */}
          <div className="bg-gradient-to-br from-purple-900/20 to-slate-800/30 rounded-xl p-6 border border-purple-500/30 shadow-xl">
            <span className="text-3xl mb-3 block">💬</span>
            <h3 className="text-3xl font-bold text-slate-100 mb-1">{data.total_conversations || 0}</h3>
            <p className="text-sm text-slate-400">Conversaciones</p>
          </div>

          {/* Leads Calificados */}
          <div className="bg-gradient-to-br from-orange-900/20 to-slate-800/30 rounded-xl p-6 border border-orange-500/30 shadow-xl">
            <span className="text-3xl mb-3 block">🔥</span>
            <h3 className="text-3xl font-bold text-slate-100 mb-1">{data.qualified_leads || 0}</h3>
            <p className="text-sm text-slate-400">Leads Calificados</p>
          </div>

          {/* Ventas */}
          <div className="bg-gradient-to-br from-emerald-900/20 to-slate-800/30 rounded-xl p-6 border border-emerald-500/30 shadow-xl">
            <span className="text-3xl mb-3 block">💰</span>
            <h3 className="text-3xl font-bold text-slate-100 mb-1">{data.sales || 0}</h3>
            <p className="text-sm text-slate-400">Ventas</p>
          </div>

          {/* Tasa Conversión */}
          <div className="bg-gradient-to-br from-cyan-900/20 to-slate-800/30 rounded-xl p-6 border border-cyan-500/30 shadow-xl">
            <span className="text-3xl mb-3 block">📈</span>
            <h3 className="text-3xl font-bold text-slate-100 mb-1">{data.conversion_rate || 0}%</h3>
            <p className="text-sm text-slate-400">Tasa Conversión</p>
          </div>

          {/* Satisfacción */}
          <div className="bg-gradient-to-br from-amber-900/20 to-slate-800/30 rounded-xl p-6 border border-amber-500/30 shadow-xl">
            <span className="text-3xl mb-3 block">⭐</span>
            <h3 className="text-3xl font-bold text-slate-100 mb-1">{data.satisfaction_rate || 0}%</h3>
            <p className="text-sm text-slate-400">Satisfacción</p>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          
          {/* Messages Over Time */}
          <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-6 border border-slate-700/50 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-100 mb-4">📈 Mensajes en el Tiempo</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={data.messages_over_time || []}>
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
                <Legend />
                <Line type="monotone" dataKey="customer" stroke="#a855f7" strokeWidth={2} name="Cliente" />
                <Line type="monotone" dataKey="ai" stroke="#06b6d4" strokeWidth={2} name="IA" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Intent Distribution */}
          <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-6 border border-slate-700/50 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-100 mb-4">🎯 Intenciones Detectadas</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={data.intent_distribution || []}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(entry) => `${entry.name}: ${entry.value}`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {(data.intent_distribution || []).map((entry, index) => (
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

          {/* Response Times by Hour */}
          <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-6 border border-slate-700/50 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-100 mb-4">⏱️ Tiempos de Respuesta por Hora</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data.response_times || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="hour" stroke="#94a3b8" style={{ fontSize: 12 }} />
                <YAxis stroke="#94a3b8" style={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #475569',
                    borderRadius: '8px'
                  }}
                />
                <Bar dataKey="avg_seconds" fill="#10b981" name="Promedio (seg)" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* AI Performance */}
          <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-6 border border-slate-700/50 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-100 mb-4">🤖 Rendimiento de IA</h3>
            <div className="space-y-4">
              
              {/* Precisión */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-slate-400">Precisión de Respuestas</span>
                  <span className="text-lg font-bold text-emerald-400">{data.ai_accuracy || 0}%</span>
                </div>
                <div className="w-full bg-slate-700/50 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-emerald-600 to-emerald-500 h-2 rounded-full transition-all" 
                    style={{width: `${data.ai_accuracy || 0}%`}}
                  ></div>
                </div>
              </div>

              {/* Confianza */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-slate-400">Confianza Promedio</span>
                  <span className="text-lg font-bold text-purple-400">{data.ai_confidence || 0}%</span>
                </div>
                <div className="w-full bg-slate-700/50 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-purple-600 to-purple-500 h-2 rounded-full transition-all" 
                    style={{width: `${data.ai_confidence || 0}%`}}
                  ></div>
                </div>
              </div>

              {/* Tokens */}
              <div className="pt-4 border-t border-slate-700/50">
                <h4 className="text-sm font-semibold text-slate-300 mb-2">Tokens Consumidos</h4>
                <p className="text-2xl font-bold text-slate-100">
                  {(data.total_tokens || 0).toLocaleString()}
                </p>
                <p className="text-xs text-slate-500">
                  Costo: Bs. 0 (Groq FREE)
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Sales Funnel */}
        <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-6 border border-slate-700/50 shadow-2xl">
          <h3 className="text-lg font-bold text-slate-100 mb-6">🔄 Embudo de Ventas</h3>
          <div className="space-y-4">
            {(data.sales_funnel || []).map((stage, index) => (
              <div key={index}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold text-slate-300">{stage.stage}</span>
                  <span className="text-sm text-slate-400">
                    {stage.count} ({stage.percentage}%)
                  </span>
                </div>
                <div className="w-full bg-slate-700/50 rounded-full h-3">
                  <div
                    className={`h-3 rounded-full transition-all ${
                      index === 0 ? 'bg-gradient-to-r from-purple-600 to-purple-500' :
                      index === 1 ? 'bg-gradient-to-r from-cyan-600 to-cyan-500' :
                      index === 2 ? 'bg-gradient-to-r from-amber-600 to-amber-500' :
                      'bg-gradient-to-r from-emerald-600 to-emerald-500'
                    }`}
                    style={{width: `${stage.percentage}%`}}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
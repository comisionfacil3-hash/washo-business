// frontend/src/pages/admin/SystemConfig.jsx
import { useState, useEffect } from 'react';
import { getSystemConfig, updateSystemConfig } from '../../services/admin.service';

export default function SystemConfig() {
  const [config, setConfig] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      const data = await getSystemConfig();
      setConfig(data);
    } catch (error) {
      console.error('Error loading config:', error);
      alert('Error al cargar configuración');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      await updateSystemConfig(config);
      alert('Configuración actualizada');
    } catch (error) {
      alert('Error al guardar: ' + (error.response?.data?.error || error.message));
    } finally {
      setSaving(false);
    }
  };

  const updateValue = (key, value) => {
    setConfig(prev => ({
      ...prev,
      [key]: value
    }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-900">
        <div className="text-slate-400">Cargando configuración...</div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-73px)] bg-slate-900 p-6">
      <div className="max-w-4xl mx-auto">
        
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-100 mb-2">Configuración del Sistema</h1>
          <p className="text-slate-400">Ajustes globales de Washo Business</p>
        </div>

        <div className="space-y-6">
          
          {/* Demo Settings */}
          <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-6 border border-slate-700/50 shadow-xl">
            <h2 className="text-xl font-bold text-slate-100 mb-4">⏱️ Configuración de Demo</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Duración del Demo (días)
                </label>
                <input
                  type="number"
                  value={config.demo_duration_days || 15}
                  onChange={(e) => updateValue('demo_duration_days', e.target.value)}
                  min="1"
                  className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                <p className="text-xs text-slate-500 mt-1">Días que dura el periodo de prueba gratuito</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Mensajes IA por día (Demo)
                </label>
                <input
                  type="number"
                  value={config.demo_messages_per_day || 15}
                  onChange={(e) => updateValue('demo_messages_per_day', e.target.value)}
                  min="1"
                  className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                <p className="text-xs text-slate-500 mt-1">Cantidad de respuestas IA permitidas por día en demo</p>
              </div>
            </div>
          </div>

          {/* Data Retention */}
          <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-6 border border-slate-700/50 shadow-xl">
            <h2 className="text-xl font-bold text-slate-100 mb-4">🗄️ Retención de Datos</h2>
            
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Días para borrar mensajes antiguos
              </label>
              <input
                type="number"
                value={config.data_retention_days || 30}
                onChange={(e) => updateValue('data_retention_days', e.target.value)}
                min="1"
                className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <p className="text-xs text-slate-500 mt-1">
                Los mensajes más antiguos que esta cantidad de días serán eliminados automáticamente
              </p>
            </div>
          </div>

          {/* Admin Contact */}
          <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-6 border border-slate-700/50 shadow-xl">
            <h2 className="text-xl font-bold text-slate-100 mb-4">📞 Contacto Administrador</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  WhatsApp del Admin
                </label>
                <input
                  type="text"
                  value={config.admin_whatsapp?.number || ''}
                  onChange={(e) => updateValue('admin_whatsapp', { number: e.target.value })}
                  placeholder="+591XXXXXXXXX"
                  className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Número para recibir notificaciones importantes
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Email del Admin
                </label>
                <input
                  type="email"
                  value={config.admin_email?.email || ''}
                  onChange={(e) => updateValue('admin_email', { email: e.target.value })}
                  placeholder="admin@washo.com"
                  className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Email para notificaciones y alertas
                </p>
              </div>
            </div>
          </div>

          {/* IA Settings */}
          <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-6 border border-slate-700/50 shadow-xl">
            <h2 className="text-xl font-bold text-slate-100 mb-4">🤖 Configuración de IA</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  API Key de Groq (por defecto)
                </label>
                <input
                  type="password"
                  value={config.groq_default_api_key || ''}
                  onChange={(e) => updateValue('groq_default_api_key', e.target.value)}
                  placeholder="gsk_..."
                  className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Se usa si el negocio no tiene su propia API key
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Prompt Global por Defecto
                </label>
                <textarea
                  value={config.default_business_prompt || ''}
                  onChange={(e) => updateValue('default_business_prompt', e.target.value)}
                  rows={4}
                  placeholder="Eres un asistente de ventas profesional y amigable..."
                  className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Prompt base que se usa para nuevos negocios
                </p>
              </div>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end">
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-8 py-3 bg-gradient-to-r from-purple-600 to-purple-500 text-white rounded-xl font-bold hover:from-purple-700 hover:to-purple-600 disabled:opacity-50 shadow-xl shadow-purple-500/40 transition-all"
            >
              {saving ? '💾 Guardando...' : '💾 Guardar Configuración'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
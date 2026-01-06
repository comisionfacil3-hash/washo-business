// frontend/src/pages/client/Labels.jsx
import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getLabels, getNotificationSettings, updateNotificationSettings, getLabelsStats, updateLabel } from '../../services/labels.service';

export default function Labels() {
  const { user } = useAuth();
  const [labels, setLabels] = useState([]);
  const [stats, setStats] = useState([]);
  const [notificationWhatsApp, setNotificationWhatsApp] = useState('');
  const [selectedLabels, setSelectedLabels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingLabel, setEditingLabel] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [labelsData, settingsData, statsData] = await Promise.all([
        getLabels(),
        getNotificationSettings(),
        getLabelsStats()
      ]);

      setLabels(labelsData);
      setNotificationWhatsApp(settingsData.notification_whatsapp || '');
      setSelectedLabels(settingsData.notification_labels || []);
      setStats(statsData);
      
      // 🐛 DEBUG: Ver qué IDs tenemos
      console.log('📋 Etiquetas cargadas:', labelsData.map(l => ({ id: l.id, name: l.name })));
      console.log('✅ Etiquetas seleccionadas:', settingsData.notification_labels);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleLabel = (labelId) => {
    console.log('🔄 Toggle label:', labelId);
    if (selectedLabels.includes(labelId)) {
      const newSelected = selectedLabels.filter(id => id !== labelId);
      console.log('❌ Removiendo, nuevo array:', newSelected);
      setSelectedLabels(newSelected);
    } else {
      const newSelected = [...selectedLabels, labelId];
      console.log('✅ Agregando, nuevo array:', newSelected);
      setSelectedLabels(newSelected);
    }
  };

  const handleEditLabel = (label) => {
    setEditingLabel({
      id: label.id,
      name: label.name,
      icon: label.icon,
      priority: label.priority,
      auto_assign_on_keywords: label.auto_assign_on_keywords || [],
      is_active: label.is_active !== false,
      notify_on_assign: label.notify_on_assign || false
    });
    setShowEditModal(true);
  };

  const handleSaveEdit = async () => {
    try {
      setSaving(true);

      await updateLabel(editingLabel.id, {
        priority: editingLabel.priority,
        auto_assign_on_keywords: editingLabel.auto_assign_on_keywords,
        is_active: editingLabel.is_active,
        notify_on_assign: editingLabel.notify_on_assign
      });

      alert('✅ Etiqueta actualizada correctamente');
      setShowEditModal(false);
      setEditingLabel(null);
      await loadData();
    } catch (error) {
      console.error('Error saving label:', error);
      alert('❌ Error al actualizar: ' + (error.response?.data?.error || error.message));
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);

      console.log('💾 Guardando configuración:', {
        notification_whatsapp: notificationWhatsApp,
        notification_labels: selectedLabels
      });

      await updateNotificationSettings({
        notification_whatsapp: notificationWhatsApp,
        notification_labels: selectedLabels
      });

      alert('✅ Configuración guardada correctamente');
    } catch (error) {
      console.error('Error saving:', error);
      alert('❌ Error al guardar: ' + (error.response?.data?.error || error.message));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-cyan-500 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4 animate-pulse">
            🏷️
          </div>
          <p className="text-slate-400">Cargando etiquetas...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-100 mb-2">
            🏷️ Etiquetas y Notificaciones
          </h1>
          <p className="text-slate-400">
            Configura qué etiquetas te notificarán por WhatsApp
          </p>
        </div>

        {/* Configuración de WhatsApp */}
        <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-6 border border-slate-700/50 shadow-xl mb-8">
          <div className="flex items-center gap-3 mb-4">
            <span className="text-3xl">📱</span>
            <div>
              <h2 className="text-xl font-bold text-slate-100">Número para Notificaciones</h2>
              <p className="text-sm text-slate-400">Tu WhatsApp personal donde recibirás alertas</p>
            </div>
          </div>

          <div className="mt-4">
            <label className="block text-sm font-medium text-slate-300 mb-2">
              WhatsApp Personal
            </label>
            <input
              type="tel"
              value={notificationWhatsApp}
              onChange={(e) => setNotificationWhatsApp(e.target.value)}
              placeholder="+59179662811"
              className="w-full max-w-md px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <p className="text-xs text-slate-500 mt-2">
              ⚠️ Incluye el código de país (ej: +591 para Bolivia)
            </p>
          </div>
        </div>

        {/* Etiquetas */}
        <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-6 border border-slate-700/50 shadow-xl mb-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <span className="text-3xl">🏷️</span>
              <div>
                <h2 className="text-xl font-bold text-slate-100">Etiquetas del Sistema</h2>
                <p className="text-sm text-slate-400">Click en las cards para seleccionar cuáles te notificarán</p>
              </div>
            </div>

            <div className="text-right">
              <p className="text-sm text-slate-400">Etiquetas seleccionadas</p>
              <p className="text-2xl font-bold text-purple-400">{selectedLabels.length}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {labels.map((label) => {
              const isSelected = selectedLabels.includes(label.id);
              const labelStats = stats.find(s => s.label_id === label.id);
              const isActive = label.is_active !== false;
              
              return (
                <div
                  key={label.id}
                  onClick={() => handleToggleLabel(label.id)}
                  className={`p-4 rounded-xl border-2 transition-all relative cursor-pointer hover:scale-[1.02] ${
                    isSelected
                      ? 'border-purple-500 bg-purple-900/20 shadow-lg shadow-purple-500/20'
                      : 'border-slate-700 bg-slate-700/30 hover:border-slate-600'
                  } ${!isActive ? 'opacity-50' : ''}`}
                >
                  {/* Badge de inactivo */}
                  {!isActive && (
                    <div className="absolute top-2 right-2">
                      <span className="px-2 py-1 bg-red-900/30 text-red-400 rounded text-xs font-semibold">
                        Inactiva
                      </span>
                    </div>
                  )}

                  {/* Header con ícono, nombre y checkbox */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3 flex-1">
                      <span className="text-3xl">{label.icon}</span>
                      <div className="text-left">
                        <h3 className="font-bold text-slate-100">{label.name}</h3>
                        <p className="text-xs text-slate-500">
                          {labelStats?.conversations_count || 0} conversaciones
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {/* ✅ ARREGLADO: Checkbox ahora es visual y funcional */}
                      <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                        isSelected
                          ? 'border-purple-500 bg-purple-500 scale-110'
                          : 'border-slate-600 bg-slate-700/30'
                      }`}>
                        {isSelected && <span className="text-white text-sm font-bold">✓</span>}
                      </div>

                      {/* Botón editar */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation(); // Prevenir que el click active el toggle
                          handleEditLabel(label);
                        }}
                        className="w-8 h-8 rounded-lg bg-cyan-600 hover:bg-cyan-700 flex items-center justify-center transition-all hover:scale-110"
                        title="Editar etiqueta"
                      >
                        <span className="text-white text-sm">✏️</span>
                      </button>
                    </div>
                  </div>

                  {/* Info de prioridad y keywords */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-500">Prioridad:</span>
                      <span className="text-slate-300 font-semibold">{label.priority}/9</span>
                    </div>

                    {label.auto_assign_on_keywords && label.auto_assign_on_keywords.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {label.auto_assign_on_keywords.slice(0, 3).map((keyword, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 bg-slate-600/50 text-slate-300 rounded text-xs"
                          >
                            {keyword}
                          </span>
                        ))}
                        {label.auto_assign_on_keywords.length > 3 && (
                          <span className="px-2 py-0.5 text-slate-500 text-xs">
                            +{label.auto_assign_on_keywords.length - 3}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Badge de notificación activa */}
                  {isSelected && (
                    <div className="mt-3 pt-3 border-t border-slate-700/50">
                      <span className="text-xs text-purple-400 font-semibold">
                        🔔 Notificaciones activadas
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Info Box */}
        <div className="bg-gradient-to-r from-cyan-900/20 to-slate-800/30 rounded-xl p-6 border border-cyan-500/30 mb-8">
          <div className="flex gap-4">
            <span className="text-4xl">💡</span>
            <div>
              <h3 className="text-lg font-bold text-cyan-400 mb-2">¿Cómo funciona?</h3>
              <ul className="space-y-2 text-sm text-slate-300">
                <li className="flex items-start gap-2">
                  <span className="text-cyan-400">1.</span>
                  <span>La IA detecta palabras clave en los mensajes de tus clientes</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-cyan-400">2.</span>
                  <span>Asigna automáticamente la etiqueta correspondiente</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-cyan-400">3.</span>
                  <span>Si la etiqueta está seleccionada (con ✓), te envía una notificación a tu WhatsApp personal</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-cyan-400">4.</span>
                  <span>Puedes personalizar cada etiqueta usando el botón ✏️</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Botón Guardar */}
        <div className="flex justify-end">
          <button
            onClick={handleSave}
            disabled={saving || !notificationWhatsApp.trim()}
            className="px-8 py-4 bg-gradient-to-r from-purple-600 to-purple-500 text-white rounded-xl font-bold hover:from-purple-700 hover:to-purple-600 disabled:opacity-50 disabled:cursor-not-allowed shadow-xl shadow-purple-500/40 transition-all"
          >
            {saving ? '⏳ Guardando...' : '💾 Guardar Configuración'}
          </button>
          </div>

        {/* Modal de Edición */}
        {showEditModal && editingLabel && (
          <EditLabelModal
            label={editingLabel}
            onSave={handleSaveEdit}
            onCancel={() => {
              setShowEditModal(false);
              setEditingLabel(null);
            }}
            onChange={setEditingLabel}
            saving={saving}
          />
        )}
      </div>
    </div>
  );
}

// Modal de Edición de Etiqueta
function EditLabelModal({ label, onSave, onCancel, onChange, saving }) {
  const [newKeyword, setNewKeyword] = useState('');

  const handleAddKeyword = () => {
    if (newKeyword.trim()) {
      onChange({
        ...label,
        auto_assign_on_keywords: [...label.auto_assign_on_keywords, newKeyword.trim()]
      });
      setNewKeyword('');
    }
  };

  const handleRemoveKeyword = (index) => {
    onChange({
      ...label,
      auto_assign_on_keywords: label.auto_assign_on_keywords.filter((_, i) => i !== index)
    });
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-6 z-50 animate-fade-in">
      <div className="bg-slate-800 rounded-2xl p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border-2 border-cyan-500/50">
        <div className="flex items-center gap-3 mb-6">
          <span className="text-4xl">{label.icon}</span>
          <div>
            <h2 className="text-2xl font-bold text-cyan-400">Editar Etiqueta</h2>
            <p className="text-sm text-slate-400">{label.name} (no editable)</p>
          </div>
        </div>

        <div className="space-y-6">
          
          {/* Prioridad */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Prioridad (1-9)
            </label>
            <input
              type="number"
              min="1"
              max="9"
              value={label.priority}
              onChange={(e) => onChange({...label, priority: parseInt(e.target.value) || 1})}
              className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />
            <p className="text-xs text-slate-500 mt-1">
              Mayor prioridad = reemplaza etiquetas con menor prioridad
            </p>
            <div className="mt-2 p-3 bg-cyan-900/20 border border-cyan-500/30 rounded-lg">
              <p className="text-xs text-cyan-300">
                <strong>Escala de prioridades:</strong><br/>
                9 = Pagó, 8 = Solicitó Pago, 7 = Lead Caliente, 5 = Interesado/VIP, 4 = Envío Pendiente, 2 = Consulta, 1 = Spam
              </p>
            </div>
          </div>

          {/* Keywords */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Palabras Clave
            </label>
            <div className="flex gap-2 mb-3">
              <input
                type="text"
                value={newKeyword}
                onChange={(e) => setNewKeyword(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddKeyword())}
                placeholder="Agregar palabra..."
                className="flex-1 px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
              <button
                type="button"
                onClick={handleAddKeyword}
                className="px-6 py-3 bg-cyan-600 text-white rounded-xl font-semibold hover:bg-cyan-700 transition-all"
              >
                + Agregar
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {label.auto_assign_on_keywords.map((keyword, idx) => (
                <div
                  key={idx}
                  className="px-3 py-2 bg-slate-700 text-slate-100 rounded-lg flex items-center gap-2"
                >
                  <span>{keyword}</span>
                  <button
                    onClick={() => handleRemoveKeyword(idx)}
                    className="text-red-400 hover:text-red-300"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Toggles */}
          <div className="space-y-3">
            {/* Activo */}
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={label.is_active}
                onChange={(e) => onChange({...label, is_active: e.target.checked})}
                className="w-5 h-5"
              />
              <div>
                <span className="text-slate-100 font-semibold">Etiqueta Activa</span>
                <p className="text-xs text-slate-500">Si está desactivada, no se asignará automáticamente</p>
              </div>
            </label>

            {/* Notificar */}
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={label.notify_on_assign}
                onChange={(e) => onChange({...label, notify_on_assign: e.target.checked})}
                className="w-5 h-5"
              />
              <div>
                <span className="text-slate-100 font-semibold">Notificar al Asignar</span>
                <p className="text-xs text-slate-500">Enviar notificación automática cuando se asigne esta etiqueta</p>
              </div>
            </label>
          </div>
        </div>

        {/* Botones */}
        <div className="flex gap-3 pt-6 mt-6 border-t border-slate-700">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="flex-1 px-6 py-3 bg-slate-700 text-slate-300 rounded-xl font-semibold hover:bg-slate-600 transition-all disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="flex-1 px-6 py-3 bg-gradient-to-r from-cyan-600 to-cyan-500 text-white rounded-xl font-bold hover:from-cyan-700 hover:to-cyan-600 transition-all disabled:opacity-50"
          >
            {saving ? '⏳ Guardando...' : '💾 Guardar Cambios'}
          </button>
        </div>
      </div>
    </div>
  );
}
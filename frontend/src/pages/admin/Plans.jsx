// frontend/src/pages/admin/Plans.jsx
import { useState, useEffect } from 'react';
import { getPlans, createPlan, updatePlan, deletePlan } from '../../services/admin.service';

export default function Plans() {
  const [plans, setPlans] = useState([]);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    loadPlans();
  }, []);

  const loadPlans = async () => {
    try {
      const data = await getPlans();
      setPlans(data);
    } catch (error) {
      console.error('Error loading plans:', error);
      showNotification('Error al cargar planes', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleSubmit = async (formData) => {
    try {
      if (editing) {
        await updatePlan(editing.id, formData);
        showNotification('Plan actualizado correctamente', 'success');
      } else {
        await createPlan(formData);
        showNotification('Plan creado correctamente', 'success');
      }
      setShowForm(false);
      setEditing(null);
      loadPlans();
    } catch (error) {
      showNotification('Error: ' + (error.response?.data?.error || error.message), 'error');
    }
  };

  const handleDelete = (plan) => {
    setSelectedPlan(plan);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    try {
      await deletePlan(selectedPlan.id);
      showNotification('Plan eliminado correctamente', 'success');
      setShowDeleteModal(false);
      setSelectedPlan(null);
      loadPlans();
    } catch (error) {
      showNotification('Error: ' + (error.response?.data?.error || error.message), 'error');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-900">
        <div className="text-slate-400">Cargando planes...</div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-73px)] bg-slate-900 p-6">
      <div className="max-w-6xl mx-auto">
        
        {/* Notification */}
        {notification && (
          <div className={`fixed top-4 right-4 z-50 px-6 py-4 rounded-xl shadow-2xl animate-slide-in ${
            notification.type === 'success' 
              ? 'bg-emerald-600 text-white' 
              : 'bg-red-600 text-white'
          }`}>
            <div className="flex items-center gap-3">
              <span className="text-2xl">
                {notification.type === 'success' ? '✅' : '❌'}
              </span>
              <span className="font-semibold">{notification.message}</span>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-100 mb-2">Planes de Suscripción</h1>
            <p className="text-slate-400">Configura los planes que ofrecerás a tus clientes</p>
          </div>
          <button
            onClick={() => {
              setEditing(null);
              setShowForm(true);
            }}
            className="px-6 py-3 bg-gradient-to-r from-purple-600 to-purple-500 text-white rounded-xl font-bold hover:from-purple-700 hover:to-purple-600 shadow-xl shadow-purple-500/40 transition-all"
          >
            ➕ Crear Plan
          </button>
        </div>

        {/* Plans Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {plans.map(plan => (
            <div
              key={plan.id}
              className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-6 border border-slate-700/50 shadow-xl hover:shadow-2xl transition-all"
            >
              <div className="flex items-start justify-between mb-4">
                <h3 className="text-2xl font-bold text-slate-100">{plan.name}</h3>
                <span className={`px-2 py-1 rounded text-xs font-semibold ${
                  plan.is_active ? 'bg-emerald-900/30 text-emerald-400' : 'bg-red-900/30 text-red-400'
                }`}>
                  {plan.is_active ? 'Activo' : 'Inactivo'}
                </span>
              </div>

              <div className="mb-6">
                <div className="flex items-baseline gap-2 mb-2">
                  <span className="text-4xl font-bold text-purple-400">Bs. {plan.price_monthly}</span>
                  <span className="text-slate-500">/mes</span>
                </div>
                <p className="text-sm text-slate-400">{plan.description}</p>
              </div>

              <div className="space-y-2 mb-6">
                <div className="flex items-center gap-2 text-sm text-slate-300">
                  <span className="text-purple-400">✓</span>
                  {plan.max_messages_per_day} mensajes IA por día
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-300">
                  <span className="text-purple-400">✓</span>
                  {plan.max_conversations} conversaciones
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-300">
                  <span className="text-purple-400">✓</span>
                  {plan.max_knowledge_items} items en base de conocimiento
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-300">
                  <span className="text-purple-400">✓</span>
                  {plan.max_users} usuario(s)
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setEditing(plan);
                    setShowForm(true);
                  }}
                  className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 transition-all"
                >
                  ✏️ Editar
                </button>
                <button
                  onClick={() => handleDelete(plan)}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-all"
                >
                  🗑️
                </button>
              </div>
            </div>
          ))}
        </div>

        {plans.length === 0 && (
          <div className="text-center py-12 text-slate-400">
            No hay planes configurados. Crea el primero.
          </div>
        )}

        {/* Form Modal */}
        {showForm && (
          <PlanForm
            plan={editing}
            onSubmit={handleSubmit}
            onCancel={() => {
              setShowForm(false);
              setEditing(null);
            }}
          />
        )}

        {/* Delete Modal */}
        {showDeleteModal && selectedPlan && (
          <DeletePlanModal
            plan={selectedPlan}
            onConfirm={confirmDelete}
            onCancel={() => setShowDeleteModal(false)}
          />
        )}
      </div>
    </div>
  );
}

// Plan Form Component
function PlanForm({ plan, onSubmit, onCancel }) {
  const [formData, setFormData] = useState(plan || {
    name: '',
    description: '',
    price_monthly: 0,
    max_messages_per_day: 100,
    max_conversations: 100,
    max_knowledge_items: 50,
    max_users: 1,
    is_active: true,
    display_order: 0
  });

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-6 z-50 animate-fade-in">
      <div className="bg-slate-800 rounded-2xl p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl animate-scale-in">
        <h2 className="text-2xl font-bold text-slate-100 mb-6">
          {plan ? '✏️ Editar Plan' : '➕ Crear Plan'}
        </h2>

        <form onSubmit={(e) => {
          e.preventDefault();
          onSubmit(formData);
        }} className="space-y-4">
          
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Nombre *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              required
              placeholder="Básico, Pro, Enterprise..."
              className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Descripción</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              rows={3}
              placeholder="Descripción del plan..."
              className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Precio Mensual (Bs.) *</label>
            <input
              type="number"
              value={formData.price_monthly}
              onChange={(e) => setFormData({...formData, price_monthly: parseFloat(e.target.value)})}
              required
              min="0"
              step="0.01"
              className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Mensajes IA/día</label>
              <input
                type="number"
                value={formData.max_messages_per_day}
                onChange={(e) => setFormData({...formData, max_messages_per_day: parseInt(e.target.value)})}
                min="1"
                className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Max Conversaciones</label>
              <input
                type="number"
                value={formData.max_conversations}
                onChange={(e) => setFormData({...formData, max_conversations: parseInt(e.target.value)})}
                min="1"
                className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Items Base Conocimiento</label>
              <input
                type="number"
                value={formData.max_knowledge_items}
                onChange={(e) => setFormData({...formData, max_knowledge_items: parseInt(e.target.value)})}
                min="1"
                className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Usuarios</label>
              <input
                type="number"
                value={formData.max_users}
                onChange={(e) => setFormData({...formData, max_users: parseInt(e.target.value)})}
                min="1"
                className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Orden de Visualización</label>
            <input
              type="number"
              value={formData.display_order}
              onChange={(e) => setFormData({...formData, display_order: parseInt(e.target.value)})}
              min="0"
              className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <p className="text-xs text-slate-500 mt-1">Menor número = aparece primero en la lista</p>
          </div>

          <div className="flex items-center gap-3 bg-slate-700/30 rounded-lg p-4">
            <input
              type="checkbox"
              id="is_active"
              checked={formData.is_active}
              onChange={(e) => setFormData({...formData, is_active: e.target.checked})}
              className="w-5 h-5 rounded border-slate-600 text-purple-600 focus:ring-2 focus:ring-purple-500"
            />
            <label htmlFor="is_active" className="text-sm text-slate-300 cursor-pointer">
              Plan activo (visible para nuevos clientes)
            </label>
          </div>

          <div className="flex gap-3 pt-4 border-t border-slate-700">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 px-6 py-3 bg-slate-700 text-slate-300 rounded-xl font-semibold hover:bg-slate-600 transition-all"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-600 to-purple-500 text-white rounded-xl font-bold hover:from-purple-700 hover:to-purple-600 transition-all"
            >
              {plan ? 'Actualizar Plan' : 'Crear Plan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Delete Plan Modal
function DeletePlanModal({ plan, onConfirm, onCancel }) {
  const [confirmText, setConfirmText] = useState('');
  const isConfirmed = confirmText.toLowerCase() === 'eliminar';

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-6 z-50 animate-fade-in">
      <div className="bg-slate-800 rounded-2xl p-8 max-w-md w-full shadow-2xl animate-scale-in border-2 border-red-500/50">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-4xl">⚠️</span>
          <h2 className="text-2xl font-bold text-red-400">Eliminar Plan</h2>
        </div>
        
        <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-4 mb-6">
          <p className="text-red-300 font-semibold mb-3">Plan a eliminar:</p>
          <div className="bg-slate-900 rounded-lg p-3 mb-3">
            <p className="text-lg font-bold text-slate-100">{plan.name}</p>
            <p className="text-sm text-slate-400">{plan.description}</p>
            <p className="text-xl font-bold text-purple-400 mt-2">Bs. {plan.price_monthly}/mes</p>
          </div>
          <p className="text-sm text-red-300">
            ⚠️ <strong>Advertencia:</strong> Si hay negocios usando este plan, no se podrá eliminar.
          </p>
        </div>

        <p className="text-slate-300 mb-3">
          Para confirmar, escribe: <span className="font-mono font-bold text-red-400">eliminar</span>
        </p>

        <input
          type="text"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          placeholder="Escribe 'eliminar'..."
          className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-red-500 mb-6"
        />

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 px-6 py-3 bg-slate-700 text-slate-300 rounded-xl font-semibold hover:bg-slate-600 transition-all"
          >
            Cancelar
          </button>
          <button
            onClick={onConfirm}
            disabled={!isConfirmed}
            className="flex-1 px-6 py-3 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            Eliminar Plan
          </button>
        </div>
      </div>
    </div>
  );
}
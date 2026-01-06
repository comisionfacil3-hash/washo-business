// frontend/src/pages/client/Plans.jsx
import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getPublicPlans } from '../../services/api';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const WHATSAPP_CONTACT = '+59179662811';

export default function Plans() {
  const { user } = useAuth();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    loadPlans();
  }, []);

  const loadPlans = async () => {
    try {
      const data = await getPublicPlans();
      setPlans(data);
    } catch (error) {
      console.error('Error loading plans:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRequestPlan = (plan) => {
    if (plan.name.toLowerCase() === user?.planType?.toLowerCase()) {
      showNotification('Ya tienes este plan activo', 'error');
      return;
    }
    setSelectedPlan(plan);
    setShowRequestModal(true);
  };

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const confirmRequest = async (months, whatsapp) => {
  try {
    const token = localStorage.getItem('token');
    await axios.post(
      `${API_URL}/api/business/request-plan`,
      {
        plan_id: selectedPlan.id,
        duration_months: months,
        customer_whatsapp: whatsapp
      },
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    );

    showNotification('¡Solicitud enviada! Te contactaremos pronto por WhatsApp', 'success');
    setShowRequestModal(false);
    setSelectedPlan(null);
  } catch (error) {
    showNotification('Error al enviar solicitud', 'error');
  }
};

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-slate-400">Cargando planes...</div>
      </div>
    );
  }

  const currentPlanName = user?.planType?.toLowerCase();

  return (
    <div className="min-h-screen bg-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        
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
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-100 mb-2">Planes y Precios</h1>
          <p className="text-slate-400">
            Elige el plan que mejor se adapte a tu negocio
          </p>
        </div>

        {/* Current Plan Badge */}
        <div className="bg-gradient-to-br from-purple-900/20 to-slate-800/30 rounded-xl p-6 border border-purple-500/30 mb-8 shadow-xl">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-purple-600 flex items-center justify-center text-2xl">
                📋
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-100">Tu Plan Actual</h3>
                <p className="text-sm text-slate-400">
                  <span className="font-semibold text-purple-400">
                    {user?.planType?.toUpperCase()}
                  </span>
                  {user?.planExpiresAt && (
                    <span className="text-slate-500 ml-2">
                      • Expira: {new Date(user.planExpiresAt).toLocaleDateString('es-BO')}
                    </span>
                  )}
                </p>
              </div>
            </div>
            <a
              href={`https://wa.me/${WHATSAPP_CONTACT.replace('+', '')}?text=Hola, necesito ayuda con mi plan de Washo Business`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3 bg-gradient-to-r from-emerald-600 to-emerald-500 text-white rounded-lg font-semibold hover:from-emerald-700 hover:to-emerald-600 transition-all shadow-lg flex items-center gap-2"
            >
              <span className="text-xl">📞</span>
              Contactar por WhatsApp
            </a>
          </div>
        </div>

        {/* Plans Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {plans.map((plan) => {
            const isCurrent = plan.name.toLowerCase() === currentPlanName;
            const isPro = plan.name.toLowerCase() === 'pro';

            return (
              <div
                key={plan.id}
                className={`bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-2xl p-6 border shadow-xl hover:shadow-2xl transition-all ${
                  isPro
                    ? 'border-purple-500/50 ring-2 ring-purple-500/30'
                    : isCurrent
                    ? 'border-emerald-500/50 ring-2 ring-emerald-500/30'
                    : 'border-slate-700/50'
                }`}
              >
                {/* Badges */}
                <div className="flex flex-wrap gap-2 mb-4">
                  {isPro && (
                    <div className="bg-purple-600 text-white text-xs font-bold px-3 py-1 rounded-full">
                      🌟 RECOMENDADO
                    </div>
                  )}
                  {isCurrent && (
                    <div className="bg-emerald-600 text-white text-xs font-bold px-3 py-1 rounded-full">
                      ✓ PLAN ACTUAL
                    </div>
                  )}
                </div>
                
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
                        ? 'Base ilimitada' 
                        : `${plan.max_knowledge_items} items conocimiento`}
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

                <button
                  onClick={() => handleRequestPlan(plan)}
                  disabled={isCurrent}
                  className={`block w-full py-3 rounded-lg font-semibold text-center transition-all ${
                    isCurrent
                      ? 'bg-slate-700 text-slate-500 cursor-not-allowed'
                      : isPro
                      ? 'bg-gradient-to-r from-purple-600 to-purple-500 text-white hover:from-purple-700 hover:to-purple-600 shadow-lg shadow-purple-500/40'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  }`}
                >
                  {isCurrent ? 'Plan Actual' : 'Solicitar Plan'}
                </button>
              </div>
            );
          })}
        </div>

        {/* Contact Info */}
        <div className="mt-12 bg-gradient-to-br from-cyan-900/20 to-slate-800/30 rounded-xl p-6 border border-cyan-500/30 shadow-xl">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-lg bg-cyan-600 flex items-center justify-center text-2xl flex-shrink-0">
              💬
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-100 mb-2">¿Necesitas ayuda?</h3>
              <p className="text-slate-400 mb-3">
                Nuestro equipo está listo para ayudarte a elegir el mejor plan para tu negocio.
              </p>
              <div className="flex items-center gap-2 text-cyan-400 font-semibold">
                <span className="text-xl">📱</span>
                <span>WhatsApp: {WHATSAPP_CONTACT}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Request Modal */}
        {showRequestModal && selectedPlan && (
          <RequestPlanModal
            plan={selectedPlan}
            onConfirm={confirmRequest}
            onCancel={() => setShowRequestModal(false)}
          />
        )}
      </div>
    </div>
  );
}

// Request Plan Modal - CON WHATSAPP
function RequestPlanModal({ plan, onConfirm, onCancel }) {
  const [months, setMonths] = useState(1);
  const [whatsapp, setWhatsapp] = useState('');

  const handleSubmit = () => {
    if (!whatsapp || whatsapp.length < 8) {
      alert('Por favor ingresa un número de WhatsApp válido');
      return;
    }
    onConfirm(months, whatsapp);
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className="bg-slate-800 rounded-xl p-6 max-w-md w-full shadow-2xl animate-scale-in border-2 border-purple-500/50">
        <h2 className="text-2xl font-bold text-slate-100 mb-4">Solicitar Plan {plan.name}</h2>

        <div className="bg-purple-900/20 border border-purple-500/30 rounded-lg p-4 mb-6">
          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-3xl font-bold text-purple-400">
              Bs. {plan.price_monthly * months}
            </span>
            <span className="text-slate-400">total</span>
          </div>
          <p className="text-sm text-slate-400">
            {months} {months === 1 ? 'mes' : 'meses'} × Bs. {plan.price_monthly}
          </p>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Duración (meses)
          </label>
          <select
            value={months}
            onChange={(e) => setMonths(parseInt(e.target.value))}
            className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-lg text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            <option value="1">1 mes</option>
            <option value="3">3 meses (ahorra 5%)</option>
            <option value="6">6 meses (ahorra 10%)</option>
            <option value="12">12 meses (ahorra 15%)</option>
          </select>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Tu número de WhatsApp *
          </label>
          <input
            type="tel"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="591 79662811"
            className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
          <p className="text-xs text-slate-500 mt-1">
            Incluye código de país (ej: 591 para Bolivia)
          </p>
        </div>

        <div className="bg-cyan-900/20 border border-cyan-500/30 rounded-lg p-4 mb-6">
          <p className="text-sm text-cyan-300">
            📞 Nos contactaremos a este número para confirmar tu plan
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 px-4 py-3 bg-slate-700 text-slate-300 rounded-lg font-semibold hover:bg-slate-600 transition-all"
          >
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            className="flex-1 px-4 py-3 bg-gradient-to-r from-purple-600 to-purple-500 text-white rounded-lg font-bold hover:from-purple-700 hover:to-purple-600 transition-all"
          >
            Enviar Solicitud
          </button>
        </div>
      </div>
    </div>
  );
}
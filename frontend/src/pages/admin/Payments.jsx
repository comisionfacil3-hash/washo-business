// frontend/src/pages/admin/Payments.jsx
import { useState, useEffect } from 'react';
import { getPayments, verifyPayment, rejectPayment } from '../../services/admin.service';

export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [filter, setFilter] = useState('pending');
  const [loading, setLoading] = useState(true);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    loadPayments();
  }, [filter]);

  const loadPayments = async () => {
    try {
      setLoading(true);
      const data = await getPayments(filter === 'all' ? null : filter);
      setPayments(data);
    } catch (error) {
      console.error('Error loading payments:', error);
      showNotification('Error al cargar pagos', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleVerify = (payment) => {
    setSelectedPayment(payment);
    setShowVerifyModal(true);
  };

  const confirmVerify = async (notes) => {
    try {
      await verifyPayment(selectedPayment.id, notes);
      showNotification('Pago verificado y plan activado', 'success');
      setShowVerifyModal(false);
      setSelectedPayment(null);
      loadPayments();
    } catch (error) {
      showNotification('Error: ' + (error.response?.data?.error || error.message), 'error');
    }
  };

  const handleReject = (payment) => {
    setSelectedPayment(payment);
    setShowRejectModal(true);
  };

  const confirmReject = async (reason) => {
    try {
      await rejectPayment(selectedPayment.id, reason);
      showNotification('Pago rechazado', 'success');
      setShowRejectModal(false);
      setSelectedPayment(null);
      loadPayments();
    } catch (error) {
      showNotification('Error: ' + (error.response?.data?.error || error.message), 'error');
    }
  };

  const viewReceipt = (payment) => {
    setSelectedPayment(payment);
    setShowReceiptModal(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-900">
        <div className="text-slate-400">Cargando pagos...</div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-73px)] bg-slate-900 p-6">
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
          <h1 className="text-3xl font-bold text-slate-100 mb-2">Gestión de Pagos</h1>
          <p className="text-slate-400">Verifica y administra los pagos de tus clientes</p>
        </div>

        {/* Filters */}
        <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-6 border border-slate-700/50 mb-6 shadow-xl">
          <div className="flex gap-2">
            {[
              { key: 'all', label: '📊 Todos', color: 'purple' },
              { key: 'pending', label: '⏳ Pendientes', color: 'amber' },
              { key: 'verified', label: '✅ Verificados', color: 'emerald' },
              { key: 'rejected', label: '❌ Rechazados', color: 'red' }
            ].map(f => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                  filter === f.key
                    ? 'bg-purple-600 text-white'
                    : 'bg-slate-700/50 text-slate-400 hover:bg-slate-700'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Stats Bar */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-gradient-to-br from-amber-900/20 to-slate-800/30 rounded-lg p-4 border border-amber-500/30">
            <div className="text-2xl font-bold text-amber-400">
              {payments.filter(p => p.status === 'pending').length}
            </div>
            <div className="text-sm text-slate-400">Pendientes</div>
          </div>
          <div className="bg-gradient-to-br from-emerald-900/20 to-slate-800/30 rounded-lg p-4 border border-emerald-500/30">
            <div className="text-2xl font-bold text-emerald-400">
              {payments.filter(p => p.status === 'verified').length}
            </div>
            <div className="text-sm text-slate-400">Verificados</div>
          </div>
          <div className="bg-gradient-to-br from-red-900/20 to-slate-800/30 rounded-lg p-4 border border-red-500/30">
            <div className="text-2xl font-bold text-red-400">
              {payments.filter(p => p.status === 'rejected').length}
            </div>
            <div className="text-sm text-slate-400">Rechazados</div>
          </div>
          <div className="bg-gradient-to-br from-purple-900/20 to-slate-800/30 rounded-lg p-4 border border-purple-500/30">
            <div className="text-2xl font-bold text-purple-400">
              Bs. {payments
                .filter(p => p.status === 'verified')
                .reduce((sum, p) => sum + parseFloat(p.amount), 0)
                .toFixed(2)}
            </div>
            <div className="text-sm text-slate-400">Total Verificado</div>
          </div>
        </div>

        {/* Table */}
        <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl border border-slate-700/50 overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-700/50 border-b border-slate-700">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase">Tipo</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase">Negocio</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase">Monto</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase">Plan</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase">Método</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase">Período</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase">Estado</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {payments.map(payment => (
                  <tr key={payment.id} className="hover:bg-slate-700/30 transition-colors">
                    <td className="px-6 py-4">
                      {payment.is_plan_request ? (
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-purple-900/30 text-purple-400">
                          📋 Solicitud Plan
                        </span>
                      ) : (
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-cyan-900/30 text-cyan-400">
                          💳 Pago Manual
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <h4 className="font-semibold text-slate-100">
                          {payment.businesses?.business_name || 'N/A'}
                        </h4>
                        <p className="text-xs text-slate-400">
                          {payment.businesses?.owner_email || 'N/A'}
                        </p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-lg font-bold text-emerald-400">
                        Bs. {parseFloat(payment.amount).toFixed(2)}
                      </div>
                      <p className="text-xs text-slate-500">
                        {new Date(payment.created_at).toLocaleDateString('es-BO')}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 bg-purple-900/30 text-purple-400 rounded text-xs font-semibold">
                        {payment.plan_name || 'N/A'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-slate-300">
                        {payment.payment_method === 'qr_transfer' ? '📱 QR/Transferencia' :
                         payment.payment_method === 'bank' ? '🏦 Banco' :
                         payment.payment_method === 'cash' ? '💵 Efectivo' :
                         payment.payment_method}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-slate-300">
                        <div>{new Date(payment.period_start).toLocaleDateString('es-BO')}</div>
                        <div className="text-slate-500">↓</div>
                        <div>{new Date(payment.period_end).toLocaleDateString('es-BO')}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        payment.status === 'pending' ? 'bg-amber-900/30 text-amber-400' :
                        payment.status === 'verified' ? 'bg-emerald-900/30 text-emerald-400' :
                        'bg-red-900/30 text-red-400'
                      }`}>
                        {payment.status === 'pending' ? '⏳ Pendiente' :
                         payment.status === 'verified' ? '✅ Verificado' :
                         '❌ Rechazado'}
                      </span>
                      {payment.admin_notes && (
                        <div className="mt-2 space-y-1">
                          <p className="text-xs text-slate-400">
                            📝 {payment.admin_notes}
                          </p>
                          {payment.is_plan_request && payment.admin_notes.includes('WhatsApp:') && (
                            <p className="text-xs text-emerald-400 font-semibold">
                              📱 {payment.admin_notes.match(/WhatsApp: ([\d\s+]+)/)?.[1] || 'No disponible'}
                            </p>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-2">
                        {payment.receipt_url && (
                          <button
                            onClick={() => viewReceipt(payment)}
                            className="px-3 py-1.5 bg-cyan-600 text-white rounded-lg text-xs font-semibold hover:bg-cyan-700 transition-all"
                          >
                            👁️ Ver Comprobante
                          </button>
                        )}
                        
                        {payment.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleVerify(payment)}
                              className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-700 transition-all"
                            >
                              ✅ Verificar
                            </button>
                            <button
                              onClick={() => handleReject(payment)}
                              className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700 transition-all"
                            >
                              ❌ Rechazar
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {payments.length === 0 && (
          <div className="text-center py-12 text-slate-400">
            No hay pagos {filter !== 'all' ? filter : ''} por mostrar
          </div>
        )}

        {/* Receipt Modal */}
        {showReceiptModal && selectedPayment && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-6 z-50 animate-fade-in">
            <div className="bg-slate-800 rounded-2xl p-8 max-w-3xl w-full shadow-2xl animate-scale-in">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-slate-100">Comprobante de Pago</h2>
                <button
                  onClick={() => setShowReceiptModal(false)}
                  className="text-slate-400 hover:text-slate-200 text-2xl"
                >
                  ✕
                </button>
              </div>
              
              <div className="mb-4">
                <p className="text-sm text-slate-400">Negocio: {selectedPayment.businesses?.business_name}</p>
                <p className="text-sm text-slate-400">Monto: Bs. {selectedPayment.amount}</p>
              </div>

              {selectedPayment.receipt_url ? (
                <div className="bg-slate-900 rounded-lg p-4">
                  <img
                    src={selectedPayment.receipt_url}
                    alt="Comprobante"
                    className="w-full h-auto rounded"
                    onError={(e) => {
                      e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300"%3E%3Crect fill="%23334155" width="400" height="300"/%3E%3Ctext fill="%23cbd5e1" x="50%25" y="50%25" text-anchor="middle" dy=".3em"%3EError cargando imagen%3C/text%3E%3C/svg%3E';
                    }}
                  />
                </div>
              ) : (
                <div className="bg-slate-900 rounded-lg p-8 text-center text-slate-400">
                  No hay comprobante adjunto
                </div>
              )}

              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => setShowReceiptModal(false)}
                  className="flex-1 px-6 py-3 bg-slate-700 text-slate-300 rounded-xl font-semibold hover:bg-slate-600 transition-all"
                >
                  Cerrar
                </button>
                {selectedPayment.receipt_url && (
                  <a
                    href={selectedPayment.receipt_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 px-6 py-3 bg-purple-600 text-white rounded-xl font-semibold hover:bg-purple-700 transition-all text-center"
                  >
                    Abrir en nueva pestaña
                  </a>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Verify Modal */}
        {showVerifyModal && selectedPayment && (
          <VerifyPaymentModal
            payment={selectedPayment}
            onConfirm={confirmVerify}
            onCancel={() => setShowVerifyModal(false)}
          />
        )}

        {/* Reject Modal */}
        {showRejectModal && selectedPayment && (
          <RejectPaymentModal
            payment={selectedPayment}
            onConfirm={confirmReject}
            onCancel={() => setShowRejectModal(false)}
          />
        )}
      </div>
    </div>
  );
}

// Verify Payment Modal
function VerifyPaymentModal({ payment, onConfirm, onCancel }) {
  const [notes, setNotes] = useState('');

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-6 z-50 animate-fade-in">
      <div className="bg-slate-800 rounded-2xl p-8 max-w-md w-full shadow-2xl animate-scale-in border-2 border-emerald-500/50">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-4xl">✅</span>
          <h2 className="text-2xl font-bold text-emerald-400">Verificar Pago</h2>
        </div>
        
        <div className="bg-emerald-900/20 border border-emerald-500/30 rounded-lg p-4 mb-6">
          <p className="text-slate-300 mb-2">
            <span className="font-semibold">Negocio:</span> {payment.businesses?.business_name}
          </p>
          <p className="text-slate-300 mb-2">
            <span className="font-semibold">Monto:</span> Bs. {payment.amount}
          </p>
          <p className="text-slate-300">
            <span className="font-semibold">Método:</span> {payment.payment_method}
          </p>
        </div>

        <div className="bg-purple-900/20 border border-purple-500/30 rounded-lg p-4 mb-6">
          <p className="text-sm text-purple-300 font-semibold mb-2">⚡ Al verificar se activará:</p>
          <ul className="text-sm text-slate-300 space-y-1 list-disc list-inside">
            <li>Plan del pago para el negocio</li>
            <li>Fecha de expiración según período</li>
            <li>Notificación al cliente</li>
          </ul>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Notas del administrador (opcional):
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="Ejemplo: Pago verificado vía QR transferencia..."
            className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 px-6 py-3 bg-slate-700 text-slate-300 rounded-xl font-semibold hover:bg-slate-600 transition-all"
          >
            Cancelar
          </button>
          <button
            onClick={() => onConfirm(notes)}
            className="flex-1 px-6 py-3 bg-emerald-600 text-white rounded-xl font-semibold hover:bg-emerald-700 transition-all"
          >
            Verificar Pago
          </button>
        </div>
      </div>
    </div>
  );
}

// Reject Payment Modal
function RejectPaymentModal({ payment, onConfirm, onCancel }) {
  const [reason, setReason] = useState('');

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-6 z-50 animate-fade-in">
      <div className="bg-slate-800 rounded-2xl p-8 max-w-md w-full shadow-2xl animate-scale-in border-2 border-red-500/50">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-4xl">❌</span>
          <h2 className="text-2xl font-bold text-red-400">Rechazar Pago</h2>
        </div>
        
        <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-4 mb-6">
          <p className="text-slate-300 mb-2">
            <span className="font-semibold">Negocio:</span> {payment.businesses?.business_name}
          </p>
          <p className="text-slate-300 mb-2">
            <span className="font-semibold">Monto:</span> Bs. {payment.amount}
          </p>
          <p className="text-red-300 text-sm mt-3">
            El cliente recibirá una notificación con el motivo del rechazo.
          </p>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Motivo del rechazo (requerido):
          </label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={4}
            required
            placeholder="Ejemplo: El comprobante no coincide con el monto solicitado..."
            className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-500"
          />
          <p className="text-xs text-slate-500 mt-2">Sé específico para que el cliente pueda corregir el pago.</p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 px-6 py-3 bg-slate-700 text-slate-300 rounded-xl font-semibold hover:bg-slate-600 transition-all"
          >
            Cancelar
          </button>
          <button
            onClick={() => onConfirm(reason)}
            disabled={!reason.trim()}
            className="flex-1 px-6 py-3 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            Rechazar
          </button>
        </div>
      </div>
    </div>
  );
}
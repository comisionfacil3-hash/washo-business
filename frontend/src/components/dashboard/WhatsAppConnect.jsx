// frontend/src/components/dashboard/WhatsAppConnect.jsx
import { useState, useEffect } from 'react';
import { connectWhatsApp, disconnectWhatsApp, getWhatsAppStatus } from '../../services/api';
import websocketService from '../../services/websocket.service';
import { useAuth } from '../../context/AuthContext';

export default function WhatsAppConnect() {
  const { user } = useAuth();
  const [status, setStatus] = useState('disconnected');
  const [qrCode, setQrCode] = useState(null);
  const [phoneNumber, setPhoneNumber] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadStatus();
    setupWebSocket();

    return () => {
      websocketService.off('whatsapp:qr');
      websocketService.off('whatsapp:connected');
      websocketService.off('whatsapp:disconnected');
    };
  }, []);

  const loadStatus = async () => {
    try {
      const data = await getWhatsAppStatus();
      setStatus(data.isConnected ? 'connected' : 'disconnected');
      setPhoneNumber(data.phoneNumber);
      setQrCode(data.qr);
    } catch (error) {
      console.error('Error cargando estado WhatsApp:', error);
    }
  };

  const setupWebSocket = () => {
    // Escuchar evento de QR
    websocketService.on('whatsapp:qr', (data) => {
      console.log('QR recibido');
      setQrCode(data.qr);
      setStatus('qr_pending');
    });

    // Escuchar evento de conexión exitosa
    websocketService.on('whatsapp:connected', (data) => {
      console.log('WhatsApp conectado:', data.phoneNumber);
      setStatus('connected');
      setPhoneNumber(data.phoneNumber);
      setQrCode(null);
    });

    // Escuchar evento de desconexión
    websocketService.on('whatsapp:disconnected', () => {
      console.log('WhatsApp desconectado');
      setStatus('disconnected');
      setPhoneNumber(null);
      setQrCode(null);
    });
  };

  const handleConnect = async () => {
    setLoading(true);
    try {
      await connectWhatsApp();
      setStatus('connecting');
    } catch (error) {
      console.error('Error conectando WhatsApp:', error);
      alert('Error al conectar WhatsApp');
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = async () => {
    if (!confirm('¿Seguro que quieres desconectar WhatsApp?')) return;

    setLoading(true);
    try {
      await disconnectWhatsApp();
      setStatus('disconnected');
      setPhoneNumber(null);
      setQrCode(null);
    } catch (error) {
      console.error('Error desconectando WhatsApp:', error);
      alert('Error al desconectar WhatsApp');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-6 border border-slate-700/50 shadow-xl">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-500 flex items-center justify-center text-2xl shadow-lg">
            📱
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-100">WhatsApp Business</h3>
            <p className="text-sm text-slate-400">
              {status === 'connected' && phoneNumber ? `Conectado: ${phoneNumber}` :
               status === 'connecting' ? 'Conectando...' :
               status === 'qr_pending' ? 'Escanea el QR' :
               'No conectado'}
            </p>
          </div>
        </div>

        {/* Status Indicator */}
        <div className="flex items-center gap-2">
          <div className={`w-3 h-3 rounded-full ${
            status === 'connected' ? 'bg-emerald-500 animate-pulse' :
            status === 'connecting' || status === 'qr_pending' ? 'bg-amber-500 animate-pulse' :
            'bg-red-500'
          }`}></div>
          <span className="text-sm text-slate-400">
            {status === 'connected' ? 'Online' :
             status === 'connecting' || status === 'qr_pending' ? 'Conectando' :
             'Offline'}
          </span>
        </div>
      </div>

      {/* QR Code Display */}
      {qrCode && (
        <div className="mb-6">
          <div className="bg-white rounded-xl p-4 text-center">
            <img src={qrCode} alt="WhatsApp QR Code" className="mx-auto w-64 h-64" />
            <p className="text-sm text-slate-700 mt-4 font-semibold">
              Escanea este código QR con WhatsApp
            </p>
            <p className="text-xs text-slate-500 mt-1">
              WhatsApp → Configuración → Dispositivos vinculados → Vincular dispositivo
            </p>
          </div>
        </div>
      )}

      {/* Connection Instructions */}
      {status === 'disconnected' && !qrCode && (
        <div className="mb-6 p-4 bg-slate-700/30 rounded-lg">
          <h4 className="text-sm font-semibold text-slate-100 mb-2">📋 Instrucciones:</h4>
          <ol className="text-xs text-slate-400 space-y-1 list-decimal list-inside">
            <li>Haz clic en "Conectar WhatsApp"</li>
            <li>Aparecerá un código QR en pantalla</li>
            <li>Abre WhatsApp en tu teléfono</li>
            <li>Ve a Configuración → Dispositivos vinculados</li>
            <li>Escanea el código QR</li>
          </ol>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-3">
        {status === 'connected' ? (
          <button
            onClick={handleDisconnect}
            disabled={loading}
            className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 disabled:opacity-50 transition-all"
          >
            {loading ? 'Desconectando...' : 'Desconectar'}
          </button>
        ) : (
          <button
            onClick={handleConnect}
            disabled={loading || status === 'connecting' || status === 'qr_pending'}
            className="flex-1 px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-500 text-white rounded-lg font-semibold hover:from-emerald-700 hover:to-emerald-600 disabled:opacity-50 shadow-lg transition-all"
          >
            {loading ? 'Conectando...' :
             status === 'connecting' ? 'Generando QR...' :
             status === 'qr_pending' ? 'Esperando escaneo...' :
             'Conectar WhatsApp'}
          </button>
        )}
      </div>
    </div>
  );
}
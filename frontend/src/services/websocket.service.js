// frontend/src/services/websocket.service.js
import { io } from 'socket.io-client';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

class WebSocketService {
  constructor() {
    this.socket = null;
    this.listeners = new Map();
  }

  connect(businessId) {
    if (this.socket?.connected) {
      console.log('WebSocket ya conectado');
      return;
    }

    this.socket = io(API_URL, {
      transports: ['websocket'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5
    });

    this.socket.on('connect', () => {
      console.log('✅ WebSocket conectado');
      
      // Unirse al room del negocio
      this.socket.emit('join-business', businessId);
    });

    this.socket.on('disconnect', () => {
      console.log('❌ WebSocket desconectado');
    });

    this.socket.on('connect_error', (error) => {
      console.error('Error de conexión WebSocket:', error);
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  on(event, callback) {
    if (!this.socket) {
      console.warn('Socket no inicializado');
      return;
    }

    this.socket.on(event, callback);
    
    // Guardar referencia para poder remover después
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);
  }

  off(event, callback) {
    if (!this.socket) return;

    if (callback) {
      this.socket.off(event, callback);
    } else {
      this.socket.off(event);
    }

    this.listeners.delete(event);
  }

  emit(event, data) {
    if (!this.socket) {
      console.warn('Socket no inicializado');
      return;
    }

    this.socket.emit(event, data);
  }
}

// Exportar instancia única
export default new WebSocketService();
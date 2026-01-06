// frontend/src/context/BusinessContext.jsx
import { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { getDashboardStats } from '../services/api';
import websocketService from '../services/websocket.service';

const BusinessContext = createContext(null);

export function BusinessProvider({ children }) {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.businessId) {
      loadStats();
      connectWebSocket();
    }

    return () => {
      websocketService.disconnect();
    };
  }, [user]);

  const loadStats = async () => {
    try {
      const data = await getDashboardStats();
      setStats(data);
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const connectWebSocket = () => {
    websocketService.connect(user.businessId);
  };

  const refreshStats = () => {
    loadStats();
  };

  const value = {
    stats,
    loading,
    refreshStats
  };

  return (
    <BusinessContext.Provider value={value}>
      {children}
    </BusinessContext.Provider>
  );
}

export function useBusiness() {
  const context = useContext(BusinessContext);
  if (!context) {
    throw new Error('useBusiness debe usarse dentro de BusinessProvider');
  }
  return context;
}
// frontend/src/components/layout/ClientLayout.jsx
// VERSIÓN CORREGIDA CON OUTLET (usar esta versión)

import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, useLocation, Outlet } from 'react-router-dom'; // ← Agregado Outlet
import { logout as logoutService } from '../../services/auth.service';

export default function ClientLayout() { // ← Sin children
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const menuItems = [
    {
      icon: '📊',
      label: 'Dashboard',
      path: '/dashboard',
      badge: null
    },
    {
      icon: '💬',
      label: 'Conversaciones',
      path: '/dashboard/conversations',
      badge: null
    },
    {
      icon: '📈',
      label: 'Analytics',
      path: '/dashboard/analytics',
      badge: null
    },
    {
      icon: '🏷️',
      label: 'Etiquetas',
      path: '/dashboard/labels',
      badge: null
    },
    {
      icon: '💎',
      label: 'Planes',
      path: '/dashboard/plans',
      badge: null
    },
    {
      icon: '📚',
      label: 'Conocimiento',
      path: '/dashboard/knowledge',
      badge: null
    },
    {
      icon: '⚙️',
      label: 'Configuración',
      path: '/dashboard/settings',
      badge: null
    }
  ];

  const handleLogout = () => {
    if (confirm('¿Cerrar sesión?')) {
      logoutService();
    }
  };

  const isActive = (path) => {
    return location.pathname === path;
  };

  return (
    <div className="flex h-screen bg-slate-900 overflow-hidden">
      
      {/* Sidebar */}
      <aside
        className={`${
          sidebarCollapsed ? 'w-20' : 'w-64'
        } bg-gradient-to-b from-slate-800 to-slate-900 border-r border-slate-700 flex flex-col transition-all duration-300 flex-shrink-0`}
      >
        
        {/* Logo */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-700">
          {!sidebarCollapsed && (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-cyan-500 rounded-xl flex items-center justify-center text-xl shadow-lg shadow-purple-500/30">
                🚀
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-100">Washo</h2>
                <p className="text-xs text-slate-400">Business</p>
              </div>
            </div>
          )}
          
          {sidebarCollapsed && (
            <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-cyan-500 rounded-xl flex items-center justify-center text-xl shadow-lg shadow-purple-500/30 mx-auto">
              🚀
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 overflow-y-auto">
          <div className="space-y-1">
            {menuItems.map((item) => (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg transition-all ${
                  isActive(item.path)
                    ? 'bg-gradient-to-r from-purple-600 to-purple-500 text-white shadow-lg shadow-purple-500/40'
                    : 'text-slate-400 hover:bg-slate-700/50 hover:text-slate-100'
                }`}
              >
                <span className="text-xl">{item.icon}</span>
                {!sidebarCollapsed && (
                  <>
                    <span className="flex-1 text-left text-sm font-semibold">
                      {item.label}
                    </span>
                    {item.badge && (
                      <span className="px-2 py-0.5 bg-purple-500 text-white text-xs rounded-full">
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </button>
            ))}
          </div>
        </nav>

        {/* User Section */}
        <div className="border-t border-slate-700 p-3">
          {!sidebarCollapsed ? (
            <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-slate-700/30">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center text-white font-bold">
                {user?.full_name?.charAt(0) || 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-100 truncate">
                  {user?.full_name || 'Usuario'}
                </p>
                <p className="text-xs text-slate-400 truncate">
                  {user?.email}
                </p>
              </div>
            </div>
          ) : (
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center text-white font-bold mx-auto">
              {user?.full_name?.charAt(0) || 'U'}
            </div>
          )}

          {/* Collapse Button */}
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="w-full mt-3 px-3 py-2 text-slate-400 hover:text-slate-100 hover:bg-slate-700/50 rounded-lg transition-all text-sm font-semibold"
          >
            {sidebarCollapsed ? '→' : '←'}
          </button>

          {/* Logout Button */}
          {!sidebarCollapsed && (
            <button
              onClick={handleLogout}
              className="w-full mt-2 px-3 py-2 text-red-400 hover:text-red-300 hover:bg-red-900/20 rounded-lg transition-all text-sm font-semibold"
            >
              🚪 Cerrar Sesión
            </button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        
        {/* Top Bar */}
        <header className="h-16 bg-slate-800/50 border-b border-slate-700 flex items-center justify-between px-6 flex-shrink-0">
          <div>
            <h1 className="text-lg font-bold text-slate-100">
              {menuItems.find(item => isActive(item.path))?.label || 'Washo Business'}
            </h1>
            <p className="text-xs text-slate-400">
              Plan: <span className="text-purple-400 font-semibold">{user?.planType || 'demo'}</span>
            </p>
          </div>

          <div className="flex items-center gap-4">
            {/* Notifications */}
            <button className="relative p-2 text-slate-400 hover:text-slate-100 transition-colors">
              <span className="text-xl">🔔</span>
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
            </button>

            {/* Help */}
            <button className="p-2 text-slate-400 hover:text-slate-100 transition-colors">
              <span className="text-xl">❓</span>
            </button>
          </div>
        </header>

        {/* Page Content - USANDO OUTLET */}
        <main className="flex-1 overflow-y-auto bg-slate-900">
          <Outlet /> {/* ← ESTO RENDERIZA LAS PÁGINAS HIJAS */}
        </main>
      </div>
    </div>
  );
}
// frontend/src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { BusinessProvider } from './context/BusinessContext';
import Labels from './pages/client/Labels';

// Auth Pages
import Landing from './pages/Landing';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import GoogleCallback from './pages/auth/GoogleCallback';

// Client Pages
import Dashboard from './pages/client/Dashboard';
import ClientLayout from './components/layout/ClientLayout';
import Conversations from './pages/client/Conversations';
import Knowledge from './pages/client/Knowledge';
import Settings from './pages/client/Settings';
import ClientPlans from './pages/client/Plans';
import Analytics from './pages/client/Analytics';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import Businesses from './pages/admin/Businesses';
import Plans from './pages/admin/Plans';
import Payments from './pages/admin/Payments';
import SystemConfig from './pages/admin/SystemConfig';
import AdminUsers from './pages/admin/AdminUsers';

// ============================================
// PROTECTED ROUTE WRAPPER
// ============================================
function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-cyan-500 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4 animate-pulse">
            🚀
          </div>
          <p className="text-slate-400">Cargando...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (adminOnly && user.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  if (!adminOnly && user.role === 'admin') {
    return <Navigate to="/admin" replace />;
  }

  return children;
}

// ============================================
// ADMIN LAYOUT
// ============================================
function AdminLayout({ children }) {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-900">
      <nav className="bg-gradient-to-r from-purple-900/90 to-slate-900/90 border-b border-purple-700/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-cyan-500 rounded-xl flex items-center justify-center text-xl shadow-lg shadow-purple-500/30">
                👑
              </div>
              <span className="text-xl font-bold text-slate-100">Admin Panel</span>
            </div>
            <div className="flex items-center gap-6">
              <a href="/admin" className="text-slate-300 hover:text-purple-400 font-medium transition-colors">
                📊 Dashboard
              </a>
              <a href="/admin/businesses" className="text-slate-300 hover:text-purple-400 font-medium transition-colors">
                💼 Negocios
              </a>
              <a href="/admin/plans" className="text-slate-300 hover:text-purple-400 font-medium transition-colors">
                💳 Planes
              </a>
              <a href="/admin/payments" className="text-slate-300 hover:text-purple-400 font-medium transition-colors">
                💰 Pagos
              </a>
              <a href="/admin/users" className="text-slate-300 hover:text-purple-400 font-medium transition-colors">
                👥 Usuarios
              </a>
              <a href="/admin/config" className="text-slate-300 hover:text-purple-400 font-medium transition-colors">
                ⚙️ Config
              </a>
              <div className="flex items-center gap-4 border-l border-purple-700 pl-6">
                <div className="text-right">
                  <p className="text-sm font-semibold text-slate-100">{user?.full_name || user?.email}</p>
                  <p className="text-xs text-purple-400">Administrador</p>
                </div>
                <button 
                  onClick={logout} 
                  className="px-4 py-2 bg-red-600/20 text-red-400 rounded-lg font-semibold hover:bg-red-600/30 transition-all"
                >
                  Salir
                </button>
              </div>
            </div>
          </div>
        </div>
      </nav>
      <div>{children}</div>
    </div>
  );
}

// ============================================
// APP COMPONENT
// ============================================
function App() {
  return (
    <AuthProvider>
      <BusinessProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/auth/google/callback" element={<GoogleCallback />} />
            
            {/* Client Routes - WITH SIDEBAR */}
            <Route element={
              <ProtectedRoute>
                <ClientLayout />
              </ProtectedRoute>
            }>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/dashboard/conversations" element={<Conversations />} />
              <Route path="/dashboard/knowledge" element={<Knowledge />} />
              <Route path="/dashboard/settings" element={<Settings />} />
              <Route path="/dashboard/analytics" element={<Analytics />} />
              <Route path="/dashboard/labels" element={<Labels />} />
              <Route path="/dashboard/plans" element={<ClientPlans />} />
            </Route>
            
            {/* Admin Routes */}
            <Route path="/admin" element={
              <ProtectedRoute adminOnly>
                <AdminLayout>
                  <AdminDashboard />
                </AdminLayout>
              </ProtectedRoute>
            } />
            
            <Route path="/admin/businesses" element={
              <ProtectedRoute adminOnly>
                <AdminLayout>
                  <Businesses />
                </AdminLayout>
              </ProtectedRoute>
            } />
            
            <Route path="/admin/plans" element={
              <ProtectedRoute adminOnly>
                <AdminLayout>
                  <Plans />
                </AdminLayout>
              </ProtectedRoute>
            } />
            
            <Route path="/admin/payments" element={
              <ProtectedRoute adminOnly>
                <AdminLayout>
                  <Payments />
                </AdminLayout>
              </ProtectedRoute>
            } />
            
            <Route path="/admin/users" element={
              <ProtectedRoute adminOnly>
                <AdminLayout>
                  <AdminUsers />
                </AdminLayout>
              </ProtectedRoute>
            } />
            
            <Route path="/admin/config" element={
              <ProtectedRoute adminOnly>
                <AdminLayout>
                  <SystemConfig />
                </AdminLayout>
              </ProtectedRoute>
            } />
            
            {/* 404 */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </BusinessProvider>
    </AuthProvider>
  );
}

export default App;
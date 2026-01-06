// frontend/src/pages/admin/AdminUsers.jsx
import { useState, useEffect } from 'react';
import { getUsers, createUser, createAdmin, deleteUser, getPlans, resetUserPassword } from '../../services/admin.service';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [showCreateAdminModal, setShowCreateAdminModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showResetPasswordModal, setShowResetPasswordModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    loadData();
  }, [filter]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [usersData, plansData] = await Promise.all([
        getUsers(filter, search),
        getPlans()
      ]);
      setUsers(usersData);
      setPlans(plansData);
    } catch (error) {
      console.error('Error loading data:', error);
      showNotification('Error al cargar datos', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleSearch = () => {
    loadData();
  };

  const handleCreateUser = async (userData) => {
    try {
      await createUser(userData);
      showNotification('Usuario creado correctamente', 'success');
      setShowCreateUserModal(false);
      loadData();
    } catch (error) {
      showNotification('Error: ' + (error.response?.data?.error || error.message), 'error');
    }
  };

  const handleCreateAdmin = async (adminData) => {
    try {
      await createAdmin(adminData);
      showNotification('Administrador creado correctamente', 'success');
      setShowCreateAdminModal(false);
      loadData();
    } catch (error) {
      showNotification('Error: ' + (error.response?.data?.error || error.message), 'error');
    }
  };

  const handleDelete = (user) => {
    setSelectedUser(user);
    setShowDeleteModal(true);
  };

  const handleResetPassword = (user) => {
    setSelectedUser(user);
    setShowResetPasswordModal(true);
  };

  const confirmDelete = async () => {
    try {
      await deleteUser(selectedUser.id);
      showNotification('Usuario eliminado correctamente', 'success');
      setShowDeleteModal(false);
      setSelectedUser(null);
      loadData();
    } catch (error) {
      showNotification('Error: ' + (error.response?.data?.error || error.message), 'error');
    }
  };

  const confirmResetPassword = async (newPassword) => {
    try {
      await resetUserPassword(selectedUser.id, newPassword);
      showNotification('Contraseña actualizada correctamente', 'success');
      setShowResetPasswordModal(false);
      setSelectedUser(null);
    } catch (error) {
      showNotification('Error: ' + (error.response?.data?.error || error.message), 'error');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-900">
        <div className="text-slate-400">Cargando usuarios...</div>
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
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-100 mb-2">Gestión de Usuarios</h1>
            <p className="text-slate-400">Administra usuarios y administradores del sistema</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setShowCreateAdminModal(true)}
              className="px-6 py-3 bg-gradient-to-r from-amber-600 to-amber-500 text-white rounded-xl font-bold hover:from-amber-700 hover:to-amber-600 shadow-xl transition-all"
            >
              👑 Crear Admin
            </button>
            <button
              onClick={() => setShowCreateUserModal(true)}
              className="px-6 py-3 bg-gradient-to-r from-purple-600 to-purple-500 text-white rounded-xl font-bold hover:from-purple-700 hover:to-purple-600 shadow-xl shadow-purple-500/40 transition-all"
            >
              ➕ Crear Usuario
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-6 border border-slate-700/50 mb-6 shadow-xl">
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex gap-2">
              {['all', 'admin', 'client'].map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                    filter === f
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-700/50 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  {f === 'all' ? '👥 Todos' :
                   f === 'admin' ? '👑 Admins' :
                   '👤 Clientes'}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Buscar por email o nombre..."
              className="flex-1 px-4 py-2 bg-slate-700/50 border-2 border-slate-600/50 rounded-lg text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />

            <button
              onClick={handleSearch}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 transition-all"
            >
              🔍 Buscar
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-gradient-to-br from-purple-900/20 to-slate-800/30 rounded-lg p-4 border border-purple-500/30">
            <div className="text-2xl font-bold text-purple-400">{users.length}</div>
            <div className="text-sm text-slate-400">Total Usuarios</div>
          </div>
          <div className="bg-gradient-to-br from-amber-900/20 to-slate-800/30 rounded-lg p-4 border border-amber-500/30">
            <div className="text-2xl font-bold text-amber-400">
              {users.filter(u => u.role === 'admin').length}
            </div>
            <div className="text-sm text-slate-400">Administradores</div>
          </div>
          <div className="bg-gradient-to-br from-cyan-900/20 to-slate-800/30 rounded-lg p-4 border border-cyan-500/30">
            <div className="text-2xl font-bold text-cyan-400">
              {users.filter(u => u.role === 'client').length}
            </div>
            <div className="text-sm text-slate-400">Clientes</div>
          </div>
        </div>

        {/* Table */}
        <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl border border-slate-700/50 overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-700/50 border-b border-slate-700">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase">Usuario</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase">Rol</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase">Negocio</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase">Plan</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase">Creado</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {users.map(user => (
                  <tr key={user.id} className="hover:bg-slate-700/30 transition-colors">
                    <td className="px-6 py-4">
                      <div>
                        <h4 className="font-semibold text-slate-100">{user.full_name || 'Sin nombre'}</h4>
                        <p className="text-sm text-slate-400">{user.email}</p>
                        {user.email_verified && (
                          <span className="text-xs text-emerald-400">✓ Verificado</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        user.role === 'admin'
                          ? 'bg-amber-900/30 text-amber-400'
                          : 'bg-cyan-900/30 text-cyan-400'
                      }`}>
                        {user.role === 'admin' ? '👑 Admin' : '👤 Cliente'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {user.businesses ? (
                        <div>
                          <p className="text-sm text-slate-300">{user.businesses.business_name}</p>
                          <span className={`text-xs ${
                            user.businesses.is_active ? 'text-emerald-400' : 'text-red-400'
                          }`}>
                            {user.businesses.is_active ? '✓ Activo' : '✕ Inactivo'}
                          </span>
                        </div>
                      ) : (
                        <span className="text-sm text-slate-500">N/A</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {user.businesses ? (
                        <span className={`px-2 py-1 rounded text-xs font-semibold ${
                          user.businesses.plan_type === 'demo' ? 'bg-amber-900/30 text-amber-400' :
                          user.businesses.plan_type === 'basic' ? 'bg-blue-900/30 text-blue-400' :
                          user.businesses.plan_type === 'pro' ? 'bg-purple-900/30 text-purple-400' :
                          'bg-emerald-900/30 text-emerald-400'
                        }`}>
                          {user.businesses.plan_type}
                        </span>
                      ) : (
                        <span className="text-sm text-slate-500">N/A</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm text-slate-400">
                        {new Date(user.created_at).toLocaleDateString('es-BO')}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleResetPassword(user)}
                          className="px-3 py-1.5 bg-cyan-600 text-white rounded-lg text-xs font-semibold hover:bg-cyan-700 transition-all"
                          title="Cambiar contraseña"
                        >
                          🔑
                        </button>
                        <button
                          onClick={() => handleDelete(user)}
                          className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700 transition-all"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {users.length === 0 && (
          <div className="text-center py-12 text-slate-400">
            No se encontraron usuarios
          </div>
        )}

        {/* Modals */}
        {showCreateUserModal && (
          <CreateUserModal
            plans={plans}
            onConfirm={handleCreateUser}
            onCancel={() => setShowCreateUserModal(false)}
          />
        )}

        {showCreateAdminModal && (
          <CreateAdminModal
            onConfirm={handleCreateAdmin}
            onCancel={() => setShowCreateAdminModal(false)}
          />
        )}

        {showDeleteModal && selectedUser && (
          <DeleteUserModal
            user={selectedUser}
            onConfirm={confirmDelete}
            onCancel={() => setShowDeleteModal(false)}
          />
        )}

        {showResetPasswordModal && selectedUser && (
          <ResetPasswordModal
            user={selectedUser}
            onConfirm={confirmResetPassword}
            onCancel={() => setShowResetPasswordModal(false)}
          />
        )}
      </div>
    </div>
  );
}

// Reset Password Modal
function ResetPasswordModal({ user, onConfirm, onCancel }) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      alert('Las contraseñas no coinciden');
      return;
    }
    if (newPassword.length < 6) {
      alert('La contraseña debe tener al menos 6 caracteres');
      return;
    }
    onConfirm(newPassword);
  };

  const generatePassword = () => {
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%&*';
    let password = '';
    for (let i = 0; i < 12; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setNewPassword(password);
    setConfirmPassword(password);
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-6 z-50 animate-fade-in">
      <div className="bg-slate-800 rounded-2xl p-8 max-w-md w-full shadow-2xl animate-scale-in border-2 border-cyan-500/50">
        <div className="flex items-center gap-3 mb-6">
          <span className="text-4xl">🔑</span>
          <div>
            <h2 className="text-2xl font-bold text-cyan-400">Cambiar Contraseña</h2>
            <p className="text-sm text-slate-400">Usuario: {user.email}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Nueva Contraseña
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={6}
                className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500 pr-10"
                placeholder="Mínimo 6 caracteres"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-300"
              >
                {showPassword ? '🙈' : '👁️'}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Confirmar Contraseña
            </label>
            <input
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={6}
              className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
              placeholder="Repite la contraseña"
            />
          </div>

          <button
            type="button"
            onClick={generatePassword}
            className="w-full px-4 py-2 bg-slate-700 text-slate-300 rounded-lg font-semibold hover:bg-slate-600 transition-all text-sm"
          >
            🎲 Generar Contraseña Segura
          </button>

          {newPassword && newPassword === confirmPassword && (
            <div className="bg-emerald-900/20 border border-emerald-500/30 rounded-lg p-3">
              <p className="text-sm text-emerald-300">✓ Las contraseñas coinciden</p>
            </div>
          )}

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
              className="flex-1 px-6 py-3 bg-gradient-to-r from-cyan-600 to-cyan-500 text-white rounded-xl font-bold hover:from-cyan-700 hover:to-cyan-600 transition-all"
            >
              Cambiar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// (Mantén los otros modales: CreateUserModal, CreateAdminModal, DeleteUserModal igual que antes)
// frontend/src/pages/admin/Businesses.jsx
import { useState, useEffect } from 'react';
import { getBusinesses, updateBusiness, deleteBusiness } from '../../services/admin.service';

export default function Businesses() {
  const [businesses, setBusinesses] = useState([]);
  const [filteredBusinesses, setFilteredBusinesses] = useState([]);
  const [filter, setFilter] = useState('all'); // all, demo, active, inactive, paid
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Filtros avanzados
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState({
    planType: '',
    dateFrom: '',
    dateTo: '',
    hasWhatsApp: '',
    sortBy: 'created_at',
    sortOrder: 'desc'
  });

  useEffect(() => {
    loadBusinesses();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [businesses, filter, search, advancedFilters]);

  const loadBusinesses = async () => {
    try {
      setLoading(true);
      const data = await getBusinesses();
      setBusinesses(data);
    } catch (error) {
      console.error('Error loading businesses:', error);
      alert('Error al cargar negocios');
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...businesses];

    // Filtro básico
    if (filter === 'demo') {
      filtered = filtered.filter(b => b.plan_type === 'demo');
    } else if (filter === 'active') {
      filtered = filtered.filter(b => b.is_active === true);
    } else if (filter === 'inactive') {
      filtered = filtered.filter(b => b.is_active === false);
    } else if (filter === 'paid') {
      filtered = filtered.filter(b => b.plan_type !== 'demo');
    }

    // Búsqueda
    if (search) {
      const searchLower = search.toLowerCase();
      filtered = filtered.filter(b => 
        b.business_name?.toLowerCase().includes(searchLower) ||
        b.owner_email?.toLowerCase().includes(searchLower) ||
        b.whatsapp_number?.includes(search)
      );
    }

    // Filtros avanzados
    if (advancedFilters.planType) {
      filtered = filtered.filter(b => b.plan_type === advancedFilters.planType);
    }

    if (advancedFilters.hasWhatsApp !== '') {
      const hasWA = advancedFilters.hasWhatsApp === 'true';
      filtered = filtered.filter(b => b.is_whatsapp_connected === hasWA);
    }

    if (advancedFilters.dateFrom) {
      filtered = filtered.filter(b => 
        new Date(b.created_at) >= new Date(advancedFilters.dateFrom)
      );
    }

    if (advancedFilters.dateTo) {
      filtered = filtered.filter(b => 
        new Date(b.created_at) <= new Date(advancedFilters.dateTo)
      );
    }

    // Ordenar
    filtered.sort((a, b) => {
      const { sortBy, sortOrder } = advancedFilters;
      let compareA = a[sortBy];
      let compareB = b[sortBy];

      if (sortBy === 'created_at') {
        compareA = new Date(compareA);
        compareB = new Date(compareB);
      }

      if (sortOrder === 'asc') {
        return compareA > compareB ? 1 : -1;
      } else {
        return compareA < compareB ? 1 : -1;
      }
    });

    setFilteredBusinesses(filtered);
    setCurrentPage(1); // Reset a primera página al filtrar
  };

  const handleToggleActive = async (businessId, currentStatus) => {
    if (!confirm(`¿${currentStatus ? 'Desactivar' : 'Activar'} este negocio?`)) return;
    
    try {
      await updateBusiness(businessId, { is_active: !currentStatus });
      await loadBusinesses();
      alert('Negocio actualizado');
    } catch (error) {
      alert('Error: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleExtendDemo = async (businessId) => {
    const days = prompt('¿Cuántos días extender el demo?', '7');
    if (!days) return;
    
    try {
      const daysNum = parseInt(days);
      if (isNaN(daysNum) || daysNum < 1) {
        alert('Cantidad de días inválida');
        return;
      }

      const newExpiration = new Date();
      newExpiration.setDate(newExpiration.getDate() + daysNum);

      await updateBusiness(businessId, {
        plan_expires_at: newExpiration.toISOString()
      });
      
      await loadBusinesses();
      alert(`Demo extendido ${days} días`);
    } catch (error) {
      alert('Error: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleChangePlan = async (businessId) => {
    const plan = prompt('Nuevo plan (demo/basic/pro/enterprise):', 'basic');
    if (!plan) return;
    
    const validPlans = ['demo', 'basic', 'pro', 'enterprise'];
    if (!validPlans.includes(plan.toLowerCase())) {
      alert('Plan inválido');
      return;
    }

    try {
      await updateBusiness(businessId, {
        plan_type: plan.toLowerCase(),
        plan_expires_at: plan === 'demo' ? 
          new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString() : 
          null
      });
      
      await loadBusinesses();
      alert('Plan actualizado');
    } catch (error) {
      alert('Error: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleDelete = async (businessId) => {
    if (!confirm('⚠️ ¿ELIMINAR este negocio? Esta acción NO se puede deshacer.')) return;
    if (!confirm('¿Estás SEGURO? Se borrarán TODOS los datos del negocio.')) return;

    try {
      await deleteBusiness(businessId);
      await loadBusinesses();
      alert('Negocio eliminado');
    } catch (error) {
      alert('Error: ' + (error.response?.data?.error || error.message));
    }
  };

  // Paginación
  const totalPages = Math.ceil(filteredBusinesses.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedBusinesses = filteredBusinesses.slice(startIndex, startIndex + itemsPerPage);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-900">
        <div className="text-slate-400">⏳ Cargando negocios...</div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-73px)] bg-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-100 mb-2">🏢 Gestión de Negocios</h1>
          <p className="text-slate-400">
            Administra todos los negocios registrados ({filteredBusinesses.length} encontrados)
          </p>
        </div>

        {/* Filters Bar */}
        <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-6 border border-slate-700/50 mb-6 shadow-xl">
          
          {/* Basic Filters */}
          <div className="flex flex-wrap gap-4 items-center mb-4">
            
            {/* Filter Buttons */}
            <div className="flex gap-2">
              {[
                { key: 'all', label: 'Todos', icon: '📋' },
                { key: 'demo', label: 'Demo', icon: '🎯' },
                { key: 'paid', label: 'Pagos', icon: '💎' },
                { key: 'active', label: 'Activos', icon: '✅' },
                { key: 'inactive', label: 'Inactivos', icon: '❌' }
              ].map(f => (
                <button
                  key={f.key}
                  onClick={() => setFilter(f.key)}
                  className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-2 ${
                    filter === f.key
                      ? 'bg-purple-600 text-white shadow-lg'
                      : 'bg-slate-700/50 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  <span>{f.icon}</span>
                  {f.label}
                </button>
              ))}
            </div>

            {/* Search */}
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="🔍 Buscar por nombre, email o WhatsApp..."
              className="flex-1 min-w-[300px] px-4 py-2 bg-slate-700/50 border-2 border-slate-600/50 rounded-lg text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500 placeholder:text-slate-500"
            />

            {/* Advanced Filters Toggle */}
            <button
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className="px-4 py-2 bg-cyan-600 text-white rounded-lg font-semibold hover:bg-cyan-700 transition-all flex items-center gap-2"
            >
              🎛️ Filtros {showAdvancedFilters ? '▲' : '▼'}
            </button>
          </div>

          {/* Advanced Filters Panel */}
          {showAdvancedFilters && (
            <div className="pt-4 border-t border-slate-700 grid grid-cols-1 md:grid-cols-3 gap-4">
              
              {/* Plan Type */}
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-2">Plan</label>
                <select
                  value={advancedFilters.planType}
                  onChange={(e) => setAdvancedFilters({...advancedFilters, planType: e.target.value})}
                  className="w-full px-3 py-2 bg-slate-700/50 border border-slate-600/50 rounded-lg text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  <option value="">Todos los planes</option>
                  <option value="demo">Demo</option>
                  <option value="basic">Básico</option>
                  <option value="pro">Pro</option>
                  <option value="enterprise">Enterprise</option>
                </select>
              </div>

              {/* WhatsApp Connected */}
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-2">WhatsApp</label>
                <select
                  value={advancedFilters.hasWhatsApp}
                  onChange={(e) => setAdvancedFilters({...advancedFilters, hasWhatsApp: e.target.value})}
                  className="w-full px-3 py-2 bg-slate-700/50 border border-slate-600/50 rounded-lg text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  <option value="">Todos</option>
                  <option value="true">Conectado</option>
                  <option value="false">No conectado</option>
                </select>
              </div>

              {/* Sort By */}
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-2">Ordenar por</label>
                <div className="flex gap-2">
                  <select
                    value={advancedFilters.sortBy}
                    onChange={(e) => setAdvancedFilters({...advancedFilters, sortBy: e.target.value})}
                    className="flex-1 px-3 py-2 bg-slate-700/50 border border-slate-600/50 rounded-lg text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  >
                    <option value="created_at">Fecha creación</option>
                    <option value="business_name">Nombre</option>
                    <option value="plan_type">Plan</option>
                  </select>
                  <button
                    onClick={() => setAdvancedFilters({
                      ...advancedFilters, 
                      sortOrder: advancedFilters.sortOrder === 'asc' ? 'desc' : 'asc'
                    })}
                    className="px-3 py-2 bg-slate-700 text-slate-300 rounded-lg hover:bg-slate-600 transition-all"
                    title={advancedFilters.sortOrder === 'asc' ? 'Ascendente' : 'Descendente'}
                  >
                    {advancedFilters.sortOrder === 'asc' ? '⬆️' : '⬇️'}
                  </button>
                </div>
              </div>

              {/* Date From */}
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-2">Desde</label>
                <input
                  type="date"
                  value={advancedFilters.dateFrom}
                  onChange={(e) => setAdvancedFilters({...advancedFilters, dateFrom: e.target.value})}
                  className="w-full px-3 py-2 bg-slate-700/50 border border-slate-600/50 rounded-lg text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              {/* Date To */}
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-2">Hasta</label>
                <input
                  type="date"
                  value={advancedFilters.dateTo}
                  onChange={(e) => setAdvancedFilters({...advancedFilters, dateTo: e.target.value})}
                  className="w-full px-3 py-2 bg-slate-700/50 border border-slate-600/50 rounded-lg text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              {/* Reset Filters */}
              <div className="flex items-end">
                <button
                  onClick={() => {
                    setAdvancedFilters({
                      planType: '',
                      dateFrom: '',
                      dateTo: '',
                      hasWhatsApp: '',
                      sortBy: 'created_at',
                      sortOrder: 'desc'
                    });
                    setSearch('');
                    setFilter('all');
                  }}
                  className="w-full px-3 py-2 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-all"
                >
                  🔄 Limpiar Filtros
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Table */}
        <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl border border-slate-700/50 overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-700/50 border-b border-slate-700">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase">Negocio</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase">Plan</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase">WhatsApp</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase">Mensajes</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase">Estado</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {paginatedBusinesses.map(business => (
                  <tr key={business.id} className="hover:bg-slate-700/30 transition-colors">
                    <td className="px-6 py-4">
                      <div>
                        <h4 className="font-semibold text-slate-100">{business.business_name}</h4>
                        <p className="text-sm text-slate-400">{business.owner_email}</p>
                        <p className="text-xs text-slate-500">
                          Creado: {new Date(business.created_at).toLocaleDateString('es-ES')}
                        </p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        business.plan_type === 'demo' ? 'bg-amber-900/30 text-amber-400' :
                        business.plan_type === 'basic' ? 'bg-blue-900/30 text-blue-400' :
                        business.plan_type === 'pro' ? 'bg-purple-900/30 text-purple-400' :
                        'bg-emerald-900/30 text-emerald-400'
                      }`}>
                        {business.plan_type}
                      </span>
                      {business.plan_expires_at && (
                        <p className="text-xs text-slate-500 mt-1">
                          Expira: {new Date(business.plan_expires_at).toLocaleDateString('es-ES')}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${
                          business.is_whatsapp_connected ? 'bg-emerald-500' : 'bg-red-500'
                        }`}></span>
                        <span className="text-sm text-slate-300">
                          {business.is_whatsapp_connected ? 
                            (business.whatsapp_number || 'Conectado') : 
                            'No conectado'
                          }
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm">
                        <p className="text-slate-300">
                          Hoy: {business.demo_messages_today || 0}/{business.demo_messages_limit || '∞'}
                        </p>
                        <p className="text-slate-500">Total: {business.total_messages || 0}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        business.is_active ? 'bg-emerald-900/30 text-emerald-400' : 'bg-red-900/30 text-red-400'
                      }`}>
                        {business.is_active ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2 flex-wrap">
                        <button
                          onClick={() => handleToggleActive(business.id, business.is_active)}
                          className="px-3 py-1.5 bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold hover:bg-slate-600 transition-all"
                          title={business.is_active ? 'Desactivar' : 'Activar'}
                        >
                          {business.is_active ? '⏸️' : '▶️'}
                        </button>
                        
                        {business.plan_type === 'demo' && (
                          <button
                            onClick={() => handleExtendDemo(business.id)}
                            className="px-3 py-1.5 bg-amber-600 text-white rounded-lg text-xs font-semibold hover:bg-amber-700 transition-all"
                            title="Extender Demo"
                          >
                            ⏰
                          </button>
                        )}
                        
                        <button
                          onClick={() => handleChangePlan(business.id)}
                          className="px-3 py-1.5 bg-purple-600 text-white rounded-lg text-xs font-semibold hover:bg-purple-700 transition-all"
                          title="Cambiar Plan"
                        >
                          💎
                        </button>

                        <button
                          onClick={() => handleDelete(business.id)}
                          className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700 transition-all"
                          title="Eliminar"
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

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="bg-slate-700/30 px-6 py-4 flex items-center justify-between border-t border-slate-700">
              <div className="text-sm text-slate-400">
                Mostrando {startIndex + 1} - {Math.min(startIndex + itemsPerPage, filteredBusinesses.length)} de {filteredBusinesses.length}
              </div>
              
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-1.5 bg-slate-700 text-slate-300 rounded-lg text-sm font-semibold hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  ← Anterior
                </button>
                
                <div className="flex gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter(page => {
                      // Mostrar solo páginas cercanas a la actual
                      return page === 1 || 
                             page === totalPages || 
                             Math.abs(page - currentPage) <= 1;
                    })
                    .map((page, index, array) => {
                      // Agregar "..." si hay salto
                      const prevPage = array[index - 1];
                      const showEllipsis = prevPage && page - prevPage > 1;
                      
                      return (
                        <div key={page} className="flex gap-1">
                          {showEllipsis && (
                            <span className="px-3 py-1.5 text-slate-500">...</span>
                          )}
                          <button
                            onClick={() => setCurrentPage(page)}
                            className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-all ${
                              currentPage === page
                                ? 'bg-purple-600 text-white'
                                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                            }`}
                          >
                            {page}
                          </button>
                        </div>
                      );
                    })}
                </div>
                
                <button
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1.5 bg-slate-700 text-slate-300 rounded-lg text-sm font-semibold hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  Siguiente →
                </button>
              </div>
            </div>
          )}

          {/* No Results */}
          {filteredBusinesses.length === 0 && (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">🔍</div>
              <h3 className="text-xl font-bold text-slate-300 mb-2">No se encontraron negocios</h3>
              <p className="text-slate-500">Intenta con otros filtros o búsqueda</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
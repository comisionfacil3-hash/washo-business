// frontend/src/pages/client/Knowledge.jsx
import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  getKnowledge,
  createKnowledge,
  updateKnowledge,
  deleteKnowledge,
  getKnowledgeStats
} from '../../services/knowledge.service';

export default function Knowledge() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    loadData();
  }, [filter]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [itemsData, statsData] = await Promise.all([
        getKnowledge(filter),
        getKnowledgeStats()
      ]);
      setItems(itemsData);
      setStats(statsData);
    } catch (error) {
      console.error('Error loading knowledge:', error);
      alert('Error al cargar base de conocimiento');
    } finally {
      setLoading(false);
    }
  };

  const handleUploadFile = async (file) => {
    if (!file.name.endsWith('.md')) {
      alert('Solo archivos .md permitidos');
      return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        await createKnowledge({
          type: 'prompt_file',
          title: file.name,
          content: e.target.result
        });
        loadData();
        alert('Archivo subido correctamente');
      } catch (error) {
        console.error('Error uploading file:', error);
        alert(error.response?.data?.error || 'Error al subir archivo');
      }
    };
    reader.readAsText(file);
  };

  const filteredItems = items.filter(item => {
    if (!search) return true;
    const searchLower = search.toLowerCase();
    return (
      item.title?.toLowerCase().includes(searchLower) ||
      item.question?.toLowerCase().includes(searchLower) ||
      item.product_name?.toLowerCase().includes(searchLower) ||
      item.content?.toLowerCase().includes(searchLower)
    );
  });

  const getPlanLimit = () => {
    const limits = {
      demo: 20,
      basic: 50,
      pro: 200,
      enterprise: '∞'
    };
    return limits[user?.planType] || limits.demo;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-900">
        <div className="text-slate-400">Cargando...</div>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-73px)] bg-slate-900 flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto p-6">
          
          {/* Header */}
          <div className="mb-6">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-3xl font-bold text-slate-100 mb-2">
                  Base de Conocimiento
                </h1>
                <p className="text-slate-400">
                  Enseña a la IA sobre tu negocio
                </p>
              </div>
              <button
                onClick={() => setShowHelp(!showHelp)}
                className="px-4 py-2 bg-cyan-600 text-white rounded-lg font-semibold hover:bg-cyan-700 transition-all"
              >
                {showHelp ? '❌ Cerrar Ayuda' : 'ℹ️ ¿Qué subir?'}
              </button>
            </div>
          </div>

          {/* Help Section */}
          {showHelp && (
            <div className="mb-6 bg-gradient-to-br from-cyan-900/20 to-slate-800/30 rounded-xl p-6 border border-cyan-500/30">
              <h2 className="text-xl font-bold text-slate-100 mb-4">📚 Guía de Contenido</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* FAQs */}
                <div className="bg-slate-700/30 rounded-lg p-4">
                  <h3 className="text-lg font-bold text-purple-400 mb-2">❓ Preguntas Frecuentes (FAQs)</h3>
                  <p className="text-sm text-slate-300 mb-3">
                    Preguntas que tus clientes hacen constantemente por WhatsApp.
                  </p>
                  <p className="text-xs text-slate-400 mb-2"><strong>Ejemplos:</strong></p>
                  <ul className="text-xs text-slate-400 space-y-1 list-disc list-inside">
                    <li>¿Cuál es el horario de atención?</li>
                    <li>¿Hacen envíos a domicilio?</li>
                    <li>¿Cuánto demora la entrega?</li>
                    <li>¿Aceptan tarjetas de crédito?</li>
                  </ul>
                  <p className="text-xs text-emerald-400 mt-3">
                    ✅ La IA responderá automáticamente estas preguntas
                  </p>
                </div>

                {/* Productos */}
                <div className="bg-slate-700/30 rounded-lg p-4">
                  <h3 className="text-lg font-bold text-cyan-400 mb-2">📦 Productos</h3>
                  <p className="text-sm text-slate-300 mb-3">
                    Tu catálogo completo con precios y descripciones.
                  </p>
                  <p className="text-xs text-slate-400 mb-2"><strong>Campos:</strong></p>
                  <ul className="text-xs text-slate-400 space-y-1 list-disc list-inside">
                    <li><strong>Nombre:</strong> Laptop Dell Inspiron 15</li>
                    <li><strong>Precio:</strong> 4500 Bs.</li>
                    <li><strong>Stock:</strong> 10 unidades (opcional)</li>
                    <li><strong>SKU:</strong> Código del producto (ej: DELL-INS15, opcional)</li>
                    <li><strong>Descripción:</strong> Características completas</li>
                  </ul>
                  <p className="text-xs text-emerald-400 mt-3">
                    ✅ La IA recomendará productos según lo que busque el cliente
                  </p>
                </div>

                {/* Políticas */}
                <div className="bg-slate-700/30 rounded-lg p-4">
                  <h3 className="text-lg font-bold text-emerald-400 mb-2">📋 Políticas</h3>
                  <p className="text-sm text-slate-300 mb-3">
                    Reglas, condiciones y términos de tu negocio.
                  </p>
                  <p className="text-xs text-slate-400 mb-2"><strong>Ejemplos:</strong></p>
                  <ul className="text-xs text-slate-400 space-y-1 list-disc list-inside">
                    <li>Política de devoluciones (30 días, con ticket)</li>
                    <li>Política de envíos (gratis &gt;200 Bs.)</li>
                    <li>Términos de garantía (12 meses)</li>
                    <li>Formas de pago aceptadas</li>
                  </ul>
                  <p className="text-xs text-emerald-400 mt-3">
                    ✅ La IA informará estas políticas cuando sean relevantes
                  </p>
                </div>

                {/* Archivos .md */}
                <div className="bg-slate-700/30 rounded-lg p-4">
                  <h3 className="text-lg font-bold text-amber-400 mb-2">📄 Archivos .md (Avanzado)</h3>
                  <p className="text-sm text-slate-300 mb-3">
                    Instrucciones personalizadas para cambiar el comportamiento de la IA.
                  </p>
                  <p className="text-xs text-slate-400 mb-2"><strong>Usos:</strong></p>
                  <ul className="text-xs text-slate-400 space-y-1 list-disc list-inside">
                    <li>Tono de comunicación (formal, casual, amigable)</li>
                    <li>Proceso de ventas específico</li>
                    <li>Preguntas de calificación de leads</li>
                    <li>Scripts de cierre de ventas</li>
                  </ul>
                  <p className="text-xs text-amber-400 mt-3">
                    💡 Solo si necesitas personalización avanzada
                  </p>
                </div>

              </div>

              <div className="mt-6 bg-purple-900/20 rounded-lg p-4 border border-purple-500/30">
                <h4 className="text-sm font-bold text-purple-400 mb-2">💡 Consejo Pro</h4>
                <p className="text-xs text-slate-300">
                  Comienza con <strong>FAQs</strong> y <strong>Productos</strong>. Son los más útiles. 
                  Agrega <strong>Políticas</strong> cuando tengas muchas preguntas sobre devoluciones/envíos. 
                  Los archivos <strong>.md</strong> son para usuarios avanzados.
                </p>
              </div>
            </div>
          )}

          {/* Stats Bar */}
          {stats && (
            <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-4 border border-slate-700/50 mb-6">
              <div className="flex items-center justify-between">
                <div className="flex gap-8">
                  <div>
                    <p className="text-xs text-slate-500">Total Items</p>
                    <p className="text-2xl font-bold text-slate-100">
                      {stats.total} <span className="text-sm text-slate-500">/ {getPlanLimit()}</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">FAQs</p>
                    <p className="text-xl font-bold text-purple-400">{stats.by_type.faq}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Productos</p>
                    <p className="text-xl font-bold text-cyan-400">{stats.by_type.product}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Políticas</p>
                    <p className="text-xl font-bold text-emerald-400">{stats.by_type.policy}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Archivos .md</p>
                    <p className="text-xl font-bold text-amber-400">{stats.by_type.prompt_file}</p>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Uso Total</p>
                  <p className="text-xl font-bold text-slate-100">{stats.total_usage}</p>
                </div>
              </div>
            </div>
          )}

          {/* Actions Bar */}
          <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-6 border border-slate-700/50 mb-6">
            <div className="flex flex-wrap gap-4 items-center justify-between">
              
              {/* Filters */}
              <div className="flex gap-2">
                {['all', 'faq', 'product', 'policy', 'prompt_file', 'payment_qr'].map(f => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                      filter === f
                        ? 'bg-purple-600 text-white'
                        : 'bg-slate-700/50 text-slate-400 hover:bg-slate-700'
                    }`}
                  >
                    {f === 'all' ? '📚 Todos' :
                     f === 'faq' ? '❓ FAQs' :
                     f === 'product' ? '📦 Productos' :
                     f === 'policy' ? '📋 Políticas' :
                     f === 'prompt_file' ? '📄 Archivos' : '💳 QR Pago'}
                  </button>
                ))}
              </div>

              {/* Search */}
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar..."
                className="px-4 py-2 bg-slate-700/50 border-2 border-slate-600/50 rounded-lg text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />

              {/* Upload & Add Buttons */}
              <div className="flex gap-3">
                <label className="px-4 py-2 bg-cyan-600 text-white rounded-lg font-semibold cursor-pointer hover:bg-cyan-700 transition-all">
                  📤 Subir .md
                  <input
                    type="file"
                    accept=".md"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files[0]) {
                        handleUploadFile(e.target.files[0]);
                        e.target.value = ''; // Reset input
                      }
                    }}
                  />
                </label>
                <button
                  onClick={() => {
                    setEditing(null);
                    setShowForm(true);
                  }}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 transition-all"
                >
                  + Agregar
                </button>
              </div>
            </div>
          </div>

          {/* Items Grid */}
          {filteredItems.length === 0 ? (
            <div className="text-center py-20">
              <div className="text-6xl mb-4">📚</div>
              <h3 className="text-xl font-bold text-slate-300 mb-2">
                No hay items aún
              </h3>
              <p className="text-slate-500 mb-6">
                {search ? 'No se encontraron resultados' : 'Agrega contenido para que la IA aprenda sobre tu negocio'}
              </p>
              {!search && (
                <button
                  onClick={() => {
                    setEditing(null);
                    setShowForm(true);
                  }}
                  className="px-6 py-3 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 transition-all"
                >
                  Agregar Primer Item
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-6">
              {filteredItems.map(item => (
                <ItemCard
                  key={item.id}
                  item={item}
                  onEdit={(item) => {
                    setEditing(item);
                    setShowForm(true);
                  }}
                  onDelete={async (id) => {
                    if (confirm('¿Eliminar este item?')) {
                      try {
                        await deleteKnowledge(id);
                        loadData();
                      } catch (error) {
                        alert('Error al eliminar');
                      }
                    }
                  }}
                  onToggleActive={async (id, currentStatus) => {
                    try {
                      await updateKnowledge(id, { is_active: !currentStatus });
                      loadData();
                    } catch (error) {
                      alert('Error al actualizar');
                    }
                  }}
                />
              ))}
            </div>
          )}

        </div>
      </div>

      {/* Form Modal */}
      {showForm && (
        <KnowledgeForm
          item={editing}
          onSubmit={async (data) => {
            try {
              if (editing) {
                await updateKnowledge(editing.id, data);
              } else {
                await createKnowledge(data);
              }
              setShowForm(false);
              setEditing(null);
              loadData();
            } catch (error) {
              alert(error.response?.data?.error || 'Error al guardar');
            }
          }}
          onCancel={() => {
            setShowForm(false);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

// Componente ItemCard (sin cambios)
function ItemCard({ item, onEdit, onDelete, onToggleActive }) {
  const getIcon = () => {
    switch (item.type) {
      case 'faq': return '❓';
      case 'product': return '📦';
      case 'policy': return '📋';
      case 'prompt_file': return '📄';
      case 'payment_qr': return '💳';
      default: return '📚';
    }
  };

  const getColor = () => {
    switch (item.type) {
      case 'faq': return 'purple';
      case 'product': return 'cyan';
      case 'policy': return 'emerald';
      case 'prompt_file': return 'amber';
      case 'payment_qr': return 'pink';
      default: return 'slate';
    }
  };

  const color = getColor();

  return (
    <div className={`bg-gradient-to-br from-${color}-900/20 to-slate-800/30 rounded-xl p-6 border border-${color}-500/30 shadow-xl hover:shadow-2xl transition-all`}>
      
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <span className="text-3xl">{getIcon()}</span>
        <div className="flex gap-2">
          <button
            onClick={() => onToggleActive(item.id, item.is_active)}
            className={`text-sm px-2 py-1 rounded ${
              item.is_active
                ? 'bg-emerald-900/30 text-emerald-400'
                : 'bg-red-900/30 text-red-400'
            }`}
          >
            {item.is_active ? '✅' : '❌'}
          </button>
          <button
            onClick={() => onEdit(item)}
            className="text-purple-400 hover:text-purple-300"
          >
            ✏️
          </button>
          <button
            onClick={() => onDelete(item.id)}
            className="text-red-400 hover:text-red-300"
          >
            🗑️
          </button>
        </div>
      </div>

      {/* Content */}
      {item.type === 'faq' && (
        <>
          <h3 className="font-bold text-slate-100 mb-2 line-clamp-2">{item.question}</h3>
          <p className="text-sm text-slate-400 line-clamp-3">{item.answer}</p>
        </>
      )}

      {item.type === 'product' && (
        <>
          <h3 className="font-bold text-slate-100 mb-2">{item.product_name}</h3>
          <p className="text-2xl font-bold text-cyan-400 mb-2">
            Bs. {item.product_price?.toFixed(2)}
          </p>
          <p className="text-sm text-slate-400 line-clamp-2">{item.content}</p>
          {item.product_stock !== null && (
            <p className="text-xs text-slate-500 mt-2">Stock: {item.product_stock}</p>
          )}
          {item.product_sku && (
            <p className="text-xs text-slate-500">SKU: {item.product_sku}</p>
          )}
        </>
      )}

      {(item.type === 'policy' || item.type === 'prompt_file') && (
        <>
          <h3 className="font-bold text-slate-100 mb-2">{item.title}</h3>
          <p className="text-sm text-slate-400 line-clamp-4">{item.content}</p>
        </>
      )}

      {item.type === 'payment_qr' && (
        <>
          <h3 className="font-bold text-slate-100 mb-3">{item.title}</h3>
          {item.product_image_url && (
            <div className="mb-3 rounded-lg overflow-hidden border-2 border-pink-500/30 bg-white p-2">
              <img 
                src={item.product_image_url} 
                alt={item.title}
                className="w-full h-auto max-h-48 object-contain"
              />
            </div>
          )}
          {item.content && (
            <p className="text-sm text-slate-400 line-clamp-2">{item.content}</p>
          )}
        </>
      )}

      {/* Footer */}
      <div className="mt-4 pt-4 border-t border-slate-700/50 flex items-center justify-between text-xs text-slate-500">
        <span>Usado {item.usage_count || 0} veces</span>
        <span>{new Date(item.created_at).toLocaleDateString()}</span>
      </div>
    </div>
  );
}

// Componente KnowledgeForm (MEJORADO)
function KnowledgeForm({ item, onSubmit, onCancel }) {
  const [type, setType] = useState(item?.type || 'faq');
  const [formData, setFormData] = useState(item || {
    question: '',
    answer: '',
    product_name: '',
    product_price: 0,
    product_stock: null,
    product_image_url: '',
    product_sku: '',
    title: '',
    content: ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({ ...formData, type });
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-6 z-50 overflow-y-auto">
      <div className="bg-slate-800 rounded-2xl p-8 max-w-2xl w-full my-8">
        <h2 className="text-2xl font-bold text-slate-100 mb-6">
          {item ? 'Editar' : 'Agregar'} Conocimiento
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Type Selector */}
          {!item && (
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Tipo de Contenido</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="faq">❓ Pregunta Frecuente</option>
                <option value="product">📦 Producto</option>
                <option value="policy">📋 Política</option>
                <option value="payment_qr">💳 QR de Pago</option>
              </select>
            </div>
          )}

          {/* FAQ Fields */}
          {type === 'faq' && (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Pregunta <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={formData.question || ''}
                  onChange={(e) => setFormData({...formData, question: e.target.value})}
                  required
                  className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="¿Cuál es el horario de atención?"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Respuesta <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={formData.answer || ''}
                  onChange={(e) => setFormData({...formData, answer: e.target.value})}
                  required
                  rows={4}
                  className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="Atendemos de lunes a viernes de 9AM a 6PM"
                />
              </div>
            </>
          )}

          {/* Product Fields */}
          {type === 'product' && (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Nombre del Producto <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={formData.product_name || ''}
                  onChange={(e) => setFormData({...formData, product_name: e.target.value})}
                  required
                  className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="Laptop Dell Inspiron 15"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Precio (Bs.) <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.product_price || 0}
                    onChange={(e) => setFormData({...formData, product_price: parseFloat(e.target.value)})}
                    required
                    className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Stock <span className="text-slate-500">(opcional)</span>
                  </label>
                  <input
                    type="number"
                    value={formData.product_stock || ''}
                    onChange={(e) => setFormData({...formData, product_stock: e.target.value ? parseInt(e.target.value) : null})}
                    className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="10"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  SKU <span className="text-slate-500">(Código del producto, opcional)</span>
                </label>
                <input
                  type="text"
                  value={formData.product_sku || ''}
                  onChange={(e) => setFormData({...formData, product_sku: e.target.value})}
                  className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="DELL-INS15"
                />
                <p className="text-xs text-slate-500 mt-1">
                  💡 SKU = Stock Keeping Unit (código único de inventario)
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Descripción <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={formData.content || ''}
                  onChange={(e) => setFormData({...formData, content: e.target.value})}
                  required
                  rows={4}
                  className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="Laptop con procesador Intel i5, 16GB RAM, SSD 512GB, pantalla 15.6 pulgadas Full HD"
                />
              </div>
            </>
          )}

          {/* Policy Fields */}
          {type === 'policy' && (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Título <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={formData.title || ''}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  required
                  className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="Política de Devoluciones"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Contenido <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={formData.content || ''}
                  onChange={(e) => setFormData({...formData, content: e.target.value})}
                  required
                  rows={8}
                  className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="Aceptamos devoluciones dentro de 30 días posteriores a la compra. El producto debe estar en su empaque original..."
                />
              </div>
            </>
          )}

          {/* Payment QR Fields */}
          {type === 'payment_qr' && (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Título <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={formData.title || ''}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  required
                  className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="QR Banco Unión"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Imagen del QR <span className="text-red-400">*</span>
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onloadend = () => {
                        setFormData({...formData, product_image_url: reader.result});
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                  className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-purple-600 file:text-white hover:file:bg-purple-700"
                />
                <p className="text-xs text-slate-500 mt-2">
                  📸 Sube una imagen del QR (JPG, PNG). Se convertirá a base64.
                </p>

                {/* Preview del QR */}
                {formData.product_image_url && (
                  <div className="mt-4 p-4 bg-white rounded-lg border-2 border-pink-500/30">
                    <p className="text-xs text-slate-700 mb-2 font-semibold">Vista Previa:</p>
                    <img 
                      src={formData.product_image_url} 
                      alt="Preview QR"
                      className="w-full max-w-xs mx-auto h-auto"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Descripción <span className="text-slate-500">(opcional)</span>
                </label>
                <textarea
                  value={formData.content || ''}
                  onChange={(e) => setFormData({...formData, content: e.target.value})}
                  rows={3}
                  className="w-full px-4 py-3 bg-slate-700/50 border-2 border-slate-600/50 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="Escanea este QR para pagar por Banco Unión"
                />
              </div>
            </>
          )}

          {/* Buttons */}
          <div className="flex gap-3 pt-4">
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
              Guardar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
// frontend/src/pages/client/Conversations.jsx
import { useState, useEffect, useRef } from 'react';
import { getConversations, getConversationById, updateConversation, sendWhatsAppMessage } from '../../services/api';
import websocketService from '../../services/websocket.service';
import { useAuth } from '../../context/AuthContext';
import { getLabels } from '../../services/labels.service'; // ← NUEVO: Import para etiquetas

export default function Conversations() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [selectedConv, setSelectedConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [messageInput, setMessageInput] = useState('');
  const [sending, setSending] = useState(false);
  
  // ← NUEVO: Estados para etiquetas
  const [availableLabels, setAvailableLabels] = useState([]);
  const [labelFilter, setLabelFilter] = useState(null);
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [archivingConv, setArchivingConv] = useState(null); // null = todas, o UUID de label
  
  const messagesEndRef = useRef(null);
  const sendingRef = useRef(false);

  useEffect(() => {
    loadConversations();
    loadLabels(); // ← NUEVO: Cargar etiquetas disponibles
    setupWebSocket();
    return () => websocketService.off('message:new');
  }, [filter, search]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // ← NUEVO: Función para cargar etiquetas
  const loadLabels = async () => {
    try {
      const labels = await getLabels();
      setAvailableLabels(labels);
      console.log('🏷️ Etiquetas cargadas:', labels); // ← AGREGAR ESTO
    } catch (error) {
      console.error('Error loading labels:', error);
    }
  };
  const loadConversations = async () => {
    try {
      const data = await getConversations({ status: filter, search });
      setConversations(data);
      // 🧪 DEBUG TEMPORAL
    if (data.length > 0) {
      console.log('🔍 Primera conversación:', data[0]);
      console.log('🔍 assigned_labels:', data[0].assigned_labels);
      console.log('🔍 assignedLabels:', data[0].assignedLabels);
    }
    } catch (error) {
      console.error('Error loading conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  const setupWebSocket = () => {
    websocketService.on('message:new', (data) => {
      console.log('🔔 Nuevo mensaje WebSocket:', data);

      if (selectedConv?.id === data.conversationId) {
        console.log('✅ Agregando mensaje a la conversación actual');
        setMessages(prev => {
          const exists = prev.some(m => m.id === data.message.id);
          if (exists) return prev;
          return [...prev, data.message];
        });
      }

      loadConversations();
    });
  };

  const handleSelectConversation = async (conv) => {
    setSelectedConv(conv);
    try {
      const data = await getConversationById(conv.id);
      setMessages(data.messages || []);
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const handleToggleAI = async (convId, currentState) => {
    try {
      await updateConversation(convId, { aiModeEnabled: !currentState });
      setConversations(prev => prev.map(c => 
        c.id === convId ? { ...c, aiModeEnabled: !currentState } : c
      ));
      if (selectedConv?.id === convId) {
        setSelectedConv(prev => ({ ...prev, aiModeEnabled: !currentState }));
      }
    } catch (error) {
      console.error('Error toggling AI:', error);
    }
  };

  // ← NUEVO: Función para archivar/desarchivar conversación
  const handleArchive = (convId, currentStatus) => {
    // Guardar la conversación que se va a archivar
    setArchivingConv({ id: convId, status: currentStatus });
    // Mostrar modal de confirmación
    setShowArchiveModal(true);
  };

  // Confirmar el archivado
  const confirmArchive = async () => {
    try {
      const newStatus = archivingConv.status === 'archived' ? 'active' : 'archived';
      
      await updateConversation(archivingConv.id, { status: newStatus });
      
      // Recargar lista de conversaciones
      await loadConversations();
      
      // Deseleccionar conversación actual
      setSelectedConv(null);
      setMessages([]);
      
      // Cerrar modal
      setShowArchiveModal(false);
      setArchivingConv(null);
      
    } catch (error) {
      console.error('Error archiving conversation:', error);
      alert('Error al actualizar la conversación');
      setShowArchiveModal(false);
      setArchivingConv(null);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!messageInput.trim() || !selectedConv || sendingRef.current) return;

    sendingRef.current = true;
    
    const messageContent = messageInput.trim();
    setMessageInput('');
    setSending(true);

    const tempMessage = {
      id: `temp-${Date.now()}`,
      content: messageContent,
      sender: 'human',
      created_at: new Date().toISOString()
    };

    setMessages(prev => [...prev, tempMessage]);

    try {
      await sendWhatsAppMessage(selectedConv.id, messageContent);
      console.log('✅ Mensaje enviado');
      
      setTimeout(() => {
        setMessages(prev => prev.filter(m => m.id !== tempMessage.id));
      }, 1000);
      
    } catch (error) {
      console.error('❌ Error:', error);
      setMessages(prev => prev.filter(m => m.id !== tempMessage.id));
      alert('Error al enviar mensaje');
    } finally {
      setSending(false);
      sendingRef.current = false;
    }
  };

  const formatTime = (dateString) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return '';
      return date.toLocaleTimeString('es-BO', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
      });
    } catch (error) {
      return '';
    }
  };

  const formatPhone = (number) => {
    if (!number) return 'Desconocido';
    return number.split('@')[0];
  };

  // ← NUEVO: Función para obtener nombre e ícono de etiqueta por ID
  const getLabelInfo = (labelId) => {
    const label = availableLabels.find(l => l.id === labelId);
    if (!label) return null;
    
    // Extraer emoji del nombre (primer carácter antes del espacio)
    const emoji = label.name.split(' ')[0]; // "💳" de "💳 Solicitó Pago"
    
    return { 
      name: label.name, 
      icon: emoji,           // ← Usar emoji extraído
      color: label.color 
    };
  };

  // ← NUEVO: Filtrar conversaciones por etiqueta seleccionada
  const filteredConversations = labelFilter 
    ? conversations.filter(conv => 
        conv.assignedLabels && conv.assignedLabels.includes(labelFilter)
      )
    : conversations;

  if (loading) {
    return (
      <div className="h-full bg-slate-900 flex items-center justify-center">
        <div className="text-slate-400">Cargando conversaciones...</div>
      </div>
    );
  }

  return (
    <div className="h-full bg-slate-900 flex overflow-hidden">
      
      {/* COLUMNA 1: Lista conversaciones */}
      <div className="w-80 flex-shrink-0 bg-slate-800/40 border-r border-slate-700 flex flex-col">
        
        {/* Filters */}
        <div className="flex-shrink-0 p-3 border-b border-slate-700 space-y-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar..."
            className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
          
          {/* Filtros Estado */}
          <div className="flex gap-2">
            {['all', 'active', 'archived'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`flex-1 px-2 py-1 rounded text-xs font-semibold transition-all ${
                  filter === f ? 'bg-purple-600 text-white' : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
                }`}
              >
                {f === 'all' ? 'Todos' : f === 'active' ? 'Activos' : 'Archivo'}
              </button>
            ))}
          </div>

          {/* ← NUEVO: Filtros de Etiquetas */}
          {availableLabels.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs text-slate-400 font-semibold">Etiquetas:</div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => setLabelFilter(null)}
                  className={`px-2 py-1 rounded text-xs font-semibold transition-all ${
                    labelFilter === null 
                      ? 'bg-purple-600 text-white' 
                      : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
                  }`}
                >
                  Todas
                </button>
                {availableLabels.map(label => (
                  <button
                    key={label.id}
                    onClick={() => setLabelFilter(label.id)}
                    className={`px-2 py-1 rounded text-xs font-semibold transition-all ${
                      labelFilter === label.id
                        ? 'bg-purple-600 text-white'
                        : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
                    }`}
                    title={label.name}
                  >
                    {label.name.split(' ')[0]}  {/* ← Extrae el emoji */}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Lista scroll INTERNO */}
        <div className="flex-1 overflow-y-auto">
          {filteredConversations.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-sm">
              {labelFilter ? 'Sin conversaciones con esta etiqueta' : 'Sin conversaciones'}
            </div>
          ) : (
            filteredConversations.map(conv => (
              <div
                key={conv.id}
                onClick={() => handleSelectConversation(conv)}
                className={`p-3 border-b border-slate-700/50 cursor-pointer transition-all hover:bg-slate-700/30 ${
                  selectedConv?.id === conv.id ? 'bg-slate-700/50' : ''
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center font-bold text-white text-sm flex-shrink-0">
                    {conv.customerName?.charAt(0) || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-slate-100 text-sm truncate">
                        {conv.customerName || 'Sin nombre'}
                      </h3>
                      {conv.lastMessage && (
                        <span className="text-xs text-slate-500 ml-2 flex-shrink-0">
                          {formatTime(conv.lastMessage.createdAt)}
                        </span>
                      )}
                    </div>
                    {conv.lastMessage && (
                      <p className="text-xs text-slate-400 truncate">
                        {conv.lastMessage.sender === 'ai' && '🤖 '}
                        {conv.lastMessage.sender === 'human' && '👤 '}
                        {conv.lastMessage.content}
                      </p>
                    )}

                    {/* ← NUEVO: Badges de etiquetas en cada card */}
                    {conv.assignedLabels && conv.assignedLabels.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {conv.assignedLabels.slice(0, 3).map((labelId) => {
                          const labelInfo = getLabelInfo(labelId);
                          if (!labelInfo) return null;
                          return (
                            <span
                              key={labelId}
                              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-purple-600/20 border border-purple-500/30 rounded text-xs font-semibold"
                              style={{ color: labelInfo.color }}
                            >
                              {labelInfo.icon}
                            </span>
                          );
                        })}
                        {conv.assignedLabels.length > 3 && (
                          <span className="text-xs text-slate-500 px-1">
                            +{conv.assignedLabels.length - 3}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* COLUMNA 2: Chat */}
      {selectedConv ? (
        <div className="flex-1 flex flex-col bg-slate-900 min-w-0">
          
          {/* Header chat */}
          <div className="flex-shrink-0 bg-slate-800/60 border-b border-slate-700 px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center font-bold text-white flex-shrink-0">
                {selectedConv.customerName?.charAt(0) || '?'}
              </div>
              <div className="min-w-0">
                <h2 className="font-semibold text-slate-100 text-sm truncate">
                  {selectedConv.customerName || 'Sin nombre'}
                </h2>
                <p className="text-xs text-slate-400 truncate">
                  {formatPhone(selectedConv.customerNumber)}
                </p>
              </div>
            </div>
            
            {/* ← NUEVO: Botones de acción */}
            <div className="flex items-center gap-2">
              {/* Toggle AI */}
              <button
                onClick={() => handleToggleAI(selectedConv.id, selectedConv.aiModeEnabled)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  selectedConv.aiModeEnabled
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
                }`}
              >
                🤖 {selectedConv.aiModeEnabled ? 'ON' : 'OFF'}
              </button>

              {/* Botón Archivar/Desarchivar */}
              <button
                onClick={() => handleArchive(selectedConv.id, selectedConv.status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  selectedConv.status === 'archived'
                    ? 'bg-cyan-600 text-white hover:bg-cyan-700'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
                title={selectedConv.status === 'archived' ? 'Desarchivar' : 'Archivar conversación'}
              >
                {selectedConv.status === 'archived' ? '♻️ Desarchivar' : '📦 Archivar'}
              </button>
            </div>
          </div>

          {/* Messages - scroll INTERNO solamente */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-900">
            {messages.map(msg => (
              <div
                key={msg.id}
                className={`flex ${msg.sender === 'customer' ? 'justify-start' : 'justify-end'}`}
              >
                <div className={`max-w-md rounded-2xl px-3 py-2 shadow-lg ${
                  msg.sender === 'customer'
                    ? 'bg-slate-700 text-slate-100'
                    : msg.sender === 'ai'
                    ? 'bg-gradient-to-r from-purple-600/20 to-cyan-600/20 border border-purple-500/30 text-slate-100'
                    : 'bg-emerald-600 text-white'
                }`}>
                  {msg.sender === 'ai' && (
                    <div className="text-xs text-purple-400 mb-1">🤖 IA</div>
                  )}
                  {msg.sender === 'human' && (
                    <div className="text-xs text-emerald-200 mb-1">👤 Tú</div>
                  )}
                  <p className="text-sm break-words whitespace-pre-wrap">{msg.content}</p>
                  <div className="text-xs mt-1 opacity-70">{formatTime(msg.created_at)}</div>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="flex-shrink-0 bg-slate-800/60 border-t border-slate-700 p-3">
            <form onSubmit={handleSendMessage} className="flex gap-2">
              <input
                type="text"
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                placeholder="Escribe un mensaje..."
                disabled={sending}
                className="flex-1 px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={sending || !messageInput.trim()}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-semibold hover:bg-purple-700 disabled:opacity-50 transition-all"
              >
                {sending ? 'Enviando...' : 'Enviar'}
              </button>
            </form>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center bg-slate-900">
          <div className="text-center text-slate-500">
            <div className="text-6xl mb-4">💬</div>
            <h3 className="text-xl font-bold mb-2">Selecciona una conversación</h3>
            <p className="text-sm">Elige un chat de la lista para comenzar</p>
          </div>
        </div>
      )}

      {/* COLUMNA 3: Panel lateral info */}
      {selectedConv && (
        <div className="w-80 flex-shrink-0 bg-slate-800/40 border-l border-slate-700 overflow-y-auto p-4">
          
          <div className="text-center mb-6">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center text-3xl font-bold text-white mx-auto mb-3">
              {selectedConv.customerName?.charAt(0) || '?'}
            </div>
            <h2 className="text-lg font-bold text-slate-100">
              {selectedConv.customerName || 'Sin nombre'}
            </h2>
            <p className="text-sm text-slate-400 font-mono">
              {formatPhone(selectedConv.customerNumber)}
            </p>
          </div>

          <div className="mb-6">
            <h3 className="text-sm font-bold text-slate-300 mb-3">Estadísticas</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-700/50 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-purple-400">{selectedConv.totalMessages || 0}</div>
                <div className="text-xs text-slate-400">Mensajes</div>
              </div>
              <div className="bg-slate-700/50 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-cyan-400">{selectedConv.aiMessages || 0}</div>
                <div className="text-xs text-slate-400">IA</div>
              </div>
            </div>
          </div>

          <div className="mb-6">
            <h3 className="text-sm font-bold text-slate-300 mb-3">🔥 Calificación del Lead</h3>
            <div className="bg-gradient-to-r from-purple-600/20 to-cyan-600/20 border border-purple-500/30 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-slate-300">Score</span>
                <span className="text-2xl font-bold text-purple-400">{selectedConv.leadScore || 0}/100</span>
              </div>
              <div className="w-full bg-slate-700 rounded-full h-2">
                <div 
                  className="bg-gradient-to-r from-purple-600 to-cyan-500 h-2 rounded-full transition-all"
                  style={{ width: `${selectedConv.leadScore || 0}%` }}
                />
              </div>
              <p className="text-xs text-slate-400 mt-2">
                {selectedConv.leadScore >= 80 ? '🔥 Lead caliente' :
                 selectedConv.leadScore >= 50 ? '✅ Lead interesado' :
                 selectedConv.leadScore >= 20 ? '👀 Lead tibio' :
                 '❄️ Lead frío'}
              </p>
            </div>
          </div>

          {/* ← MEJORADO: Etiquetas con info completa */}
          <div className="mb-6">
            <h3 className="text-sm font-bold text-slate-300 mb-3">🏷️ Etiquetas</h3>
            <div className="flex flex-wrap gap-2">
              {selectedConv.assignedLabels && selectedConv.assignedLabels.length > 0 ? (
                selectedConv.assignedLabels.map((labelId) => {
                  const labelInfo = getLabelInfo(labelId);
                  if (!labelInfo) return null;
                  return (
                    <span
                      key={labelId}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-600/20 border border-purple-500/30 rounded-lg text-sm font-semibold"
                      style={{ color: labelInfo.color }}
                    >
                      <span className="text-base">{labelInfo.icon}</span>
                      {labelInfo.name}
                    </span>
                  );
                })
              ) : (
                <span className="text-xs text-slate-500">Sin etiquetas asignadas</span>
              )}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-300 mb-3">🤖 Estado de la IA</h3>
            <div className={`p-3 rounded-lg border ${
              selectedConv.aiModeEnabled
                ? 'bg-emerald-600/20 border-emerald-500/30'
                : 'bg-slate-700/50 border-slate-600'
            }`}>
              <p className="text-sm text-slate-300">
                {selectedConv.aiModeEnabled
                  ? '✅ Respuestas automáticas activadas'
                  : '⏸️ Respuestas automáticas pausadas'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Modal de confirmación para archivar */}
      {showArchiveModal && archivingConv && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-6 z-50">
          <div className="bg-slate-800 rounded-2xl p-8 max-w-md w-full shadow-2xl border-2 border-purple-500/50 animate-scale-in">
            <div className="flex items-center gap-3 mb-6">
              <span className="text-5xl">
                {archivingConv.status === 'archived' ? '♻️' : '📦'}
              </span>
              <div>
                <h2 className="text-2xl font-bold text-purple-400">
                  {archivingConv.status === 'archived' ? 'Desarchivar' : 'Archivar'} Conversación
                </h2>
                <p className="text-sm text-slate-400 mt-1">
                  {archivingConv.status === 'archived' 
                    ? 'Esta conversación volverá a la lista activa' 
                    : 'Esta conversación se moverá al archivo'}
                </p>
              </div>
            </div>

            <div className={`p-4 rounded-lg border mb-6 ${
              archivingConv.status === 'archived'
                ? 'bg-cyan-900/20 border-cyan-500/30'
                : 'bg-slate-700/50 border-slate-600'
            }`}>
              <p className="text-sm text-slate-300">
                {archivingConv.status === 'archived' 
                  ? '✓ La conversación aparecerá en la lista "Activos"' 
                  : '✓ La conversación aparecerá en la lista "Archivo"'}
              </p>
              <p className="text-xs text-slate-400 mt-2">
                {archivingConv.status === 'archived' 
                  ? 'Podrás volver a archivarla cuando quieras' 
                  : 'Podrás recuperarla cuando quieras'}
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowArchiveModal(false);
                  setArchivingConv(null);
                }}
                className="flex-1 px-6 py-3 bg-slate-700 text-slate-300 rounded-xl font-semibold hover:bg-slate-600 transition-all"
              >
                Cancelar
              </button>
              <button
                onClick={confirmArchive}
                className={`flex-1 px-6 py-3 rounded-xl font-bold transition-all ${
                  archivingConv.status === 'archived'
                    ? 'bg-gradient-to-r from-cyan-600 to-cyan-500 text-white hover:from-cyan-700 hover:to-cyan-600'
                    : 'bg-gradient-to-r from-purple-600 to-purple-500 text-white hover:from-purple-700 hover:to-purple-600'
                }`}
              >
                {archivingConv.status === 'archived' ? '♻️ Desarchivar' : '📦 Archivar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
// frontend/src/services/analytics.service.js
import axios from 'axios';
import * as XLSX from 'xlsx';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// Helper para obtener headers con autenticación
const getAuthHeader = () => {
  const token = localStorage.getItem('token');
  return {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  };
};

/**
 * Obtener dashboard de analytics
 * @param {string} period - '7d', '30d', '90d', 'all'
 */
export const getAnalyticsDashboard = async (period = '30d') => {
  const response = await axios.get(
    `${API_URL}/api/analytics/dashboard?period=${period}`,
    getAuthHeader()
  );
  return response.data.data;
};

/**
 * Obtener datos para gráficas específicas
 */
export const getChartData = async (chartType, period = '30d') => {
  const response = await axios.get(
    `${API_URL}/api/analytics/charts/${chartType}?period=${period}`,
    getAuthHeader()
  );
  return response.data.data;
};

/**
 * Exportar conversaciones a Excel
 */
export const exportToExcel = async () => {
  try {
    // Obtener datos del backend
    const response = await axios.get(
      `${API_URL}/api/analytics/export`,
      getAuthHeader()
    );

    const conversations = response.data.data;

    if (!conversations || conversations.length === 0) {
      alert('No hay conversaciones para exportar');
      return;
    }

    // Crear workbook
    const wb = XLSX.utils.book_new();

    // Hoja 1: Conversaciones
    const conversationsData = conversations.map(conv => ({
      'ID': conv.id,
      'Cliente': conv.customer_name || 'Sin nombre',
      'Número': conv.customer_display_number || conv.customer_number,
      'Estado': conv.status,
      'IA Activada': conv.ai_mode_enabled ? 'Sí' : 'No',
      'Total Mensajes': conv.total_messages,
      'Mensajes Cliente': conv.customer_messages,
      'Mensajes IA': conv.ai_messages,
      'Lead Score': conv.lead_score,
      'Etiquetas': conv.labels?.join(', ') || '',
      'Fecha Creación': new Date(conv.created_at).toLocaleString('es-ES'),
      'Último Mensaje': new Date(conv.last_message_at).toLocaleString('es-ES')
    }));

    const ws1 = XLSX.utils.json_to_sheet(conversationsData);
    XLSX.utils.book_append_sheet(wb, ws1, 'Conversaciones');

    // Hoja 2: Mensajes
    const messagesData = [];
    conversations.forEach(conv => {
      if (conv.messages && conv.messages.length > 0) {
        conv.messages.forEach(msg => {
          messagesData.push({
            'Conversación ID': conv.id,
            'Cliente': conv.customer_name || 'Sin nombre',
            'Emisor': msg.sender === 'customer' ? 'Cliente' : msg.sender === 'ai' ? 'IA' : 'Humano',
            'Contenido': msg.content,
            'Intención IA': msg.ai_intent || '',
            'Confianza': msg.ai_confidence ? `${msg.ai_confidence}%` : '',
            'Fecha': new Date(msg.created_at).toLocaleString('es-ES')
          });
        });
      }
    });

    if (messagesData.length > 0) {
      const ws2 = XLSX.utils.json_to_sheet(messagesData);
      XLSX.utils.book_append_sheet(wb, ws2, 'Mensajes');
    }

    // Hoja 3: Resumen
    const summaryData = [
      { 'Métrica': 'Total Conversaciones', 'Valor': conversations.length },
      { 'Métrica': 'Conversaciones Activas', 'Valor': conversations.filter(c => c.status === 'active').length },
      { 'Métrica': 'Total Mensajes', 'Valor': conversations.reduce((sum, c) => sum + c.total_messages, 0) },
      { 'Métrica': 'Mensajes IA', 'Valor': conversations.reduce((sum, c) => sum + c.ai_messages, 0) },
      { 'Métrica': 'Lead Score Promedio', 'Valor': Math.round(conversations.reduce((sum, c) => sum + c.lead_score, 0) / conversations.length) }
    ];

    const ws3 = XLSX.utils.json_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, ws3, 'Resumen');

    // Descargar archivo
    const fileName = `washo_export_${new Date().toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(wb, fileName);

    return true;
  } catch (error) {
    console.error('Error exporting to Excel:', error);
    throw error;
  }
};

/**
 * Exportar reporte a PDF
 */
export const exportToPDF = async (period = '30d') => {
  try {
    const response = await axios.get(
      `${API_URL}/api/analytics/pdf?period=${period}`,
      {
        ...getAuthHeader(),
        responseType: 'blob'
      }
    );

    // Crear URL del blob
    const blob = new Blob([response.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);

    // Descargar archivo
    const link = document.createElement('a');
    link.href = url;
    link.download = `washo_reporte_${new Date().toISOString().split('T')[0]}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Limpiar URL
    window.URL.revokeObjectURL(url);

    return true;
  } catch (error) {
    console.error('Error exporting to PDF:', error);
    throw error;
  }
};

/**
 * Obtener métricas de rendimiento
 */
export const getPerformanceMetrics = async (period = '30d') => {
  const response = await axios.get(
    `${API_URL}/api/analytics/performance?period=${period}`,
    getAuthHeader()
  );
  return response.data.data;
};
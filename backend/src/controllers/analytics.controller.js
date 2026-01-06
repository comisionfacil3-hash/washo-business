// backend/src/controllers/analytics.controller.js
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

/**
 * Dashboard de analytics para cliente
 * GET /api/analytics/dashboard?period=30d
 */
exports.getAnalyticsDashboard = async (req, res) => {
  try {
    const { businessId } = req.user;
    const { period = '30d' } = req.query;

    // Calcular fecha de inicio según período
    const now = new Date();
    let startDate = new Date();
    
    switch(period) {
      case '7d':
        startDate.setDate(now.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(now.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(now.getDate() - 90);
        break;
      case 'all':
        startDate = new Date('2020-01-01');
        break;
      default:
        startDate.setDate(now.getDate() - 30);
    }

    // 1. KPIs principales
    const { data: conversations } = await supabase
      .from('conversations')
      .select('*, messages(*)')
      .eq('business_id', businessId)
      .gte('created_at', startDate.toISOString());

    const totalConversations = conversations?.length || 0;

    // Leads calificados (lead_score >= 70)
    const qualifiedLeads = conversations?.filter(c => c.lead_score >= 70).length || 0;

    // Ventas (conversaciones con etiqueta "Pagó" o similar)
    const { data: paidLabel } = await supabase
      .from('labels')
      .select('id')
      .eq('business_id', businessId)
      .ilike('name', '%pagó%')
      .single();

    let sales = 0;
    if (paidLabel) {
      sales = conversations?.filter(c => 
        c.assigned_labels?.includes(paidLabel.id)
      ).length || 0;
    }

    // Tasa de conversión (ventas / total * 100)
    const conversionRate = totalConversations > 0 
      ? ((sales / totalConversations) * 100).toFixed(1)
      : 0;

    // Satisfacción (basado en IA confidence promedio)
    const { data: messages } = await supabase
      .from('messages')
      .select('ai_confidence')
      .eq('business_id', businessId)
      .eq('sender', 'ai')
      .gte('created_at', startDate.toISOString())
      .not('ai_confidence', 'is', null);

    const avgConfidence = messages?.length > 0
      ? (messages.reduce((sum, m) => sum + (m.ai_confidence || 0), 0) / messages.length).toFixed(1)
      : 0;

    // 2. Mensajes en el tiempo (últimos días)
    const messagesOverTime = await generateMessagesOverTime(businessId, period);

    // 3. Distribución de intenciones
    const intentDistribution = await generateIntentDistribution(businessId, startDate);

    // 4. Tiempos de respuesta por hora
    const responseTimes = await generateResponseTimes(businessId, startDate);

    // 5. Rendimiento de IA
    const aiAccuracy = 92; // Mock - calcular real en producción
    const totalTokens = messages?.reduce((sum, m) => sum + (m.tokens_used || 0), 0) || 0;

    // 6. Embudo de ventas
    const salesFunnel = [
      {
        stage: '1. Contacto Inicial',
        count: totalConversations,
        percentage: 100
      },
      {
        stage: '2. Interesados',
        count: qualifiedLeads,
        percentage: totalConversations > 0 ? ((qualifiedLeads / totalConversations) * 100).toFixed(0) : 0
      },
      {
        stage: '3. Leads Calientes',
        count: Math.round(qualifiedLeads * 0.6),
        percentage: totalConversations > 0 ? ((qualifiedLeads * 0.6 / totalConversations) * 100).toFixed(0) : 0
      },
      {
        stage: '4. Ventas Cerradas',
        count: sales,
        percentage: totalConversations > 0 ? ((sales / totalConversations) * 100).toFixed(0) : 0
      }
    ];

    res.json({
      success: true,
      data: {
        // KPIs
        total_conversations: totalConversations,
        qualified_leads: qualifiedLeads,
        sales: sales,
        conversion_rate: parseFloat(conversionRate),
        satisfaction_rate: parseFloat(avgConfidence),
        
        // Gráficas
        messages_over_time: messagesOverTime,
        intent_distribution: intentDistribution,
        response_times: responseTimes,
        sales_funnel: salesFunnel,
        
        // IA
        ai_accuracy: aiAccuracy,
        ai_confidence: parseFloat(avgConfidence),
        total_tokens: totalTokens
      }
    });

  } catch (error) {
    console.error('Error getting analytics dashboard:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener analytics'
    });
  }
};

/**
 * Exportar conversaciones para Excel
 * GET /api/analytics/export
 */
exports.exportConversations = async (req, res) => {
  try {
    const { businessId } = req.user;

    // Obtener todas las conversaciones con sus mensajes
    const { data: conversations, error } = await supabase
      .from('conversations')
      .select(`
        *,
        messages (
          id,
          sender,
          content,
          ai_intent,
          ai_confidence,
          created_at
        )
      `)
      .eq('business_id', businessId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    // Obtener etiquetas para mapear IDs a nombres
    const { data: labels } = await supabase
      .from('labels')
      .select('id, name')
      .eq('business_id', businessId);

    const labelMap = {};
    labels?.forEach(label => {
      labelMap[label.id] = label.name;
    });

    // Enriquecer conversaciones con nombres de etiquetas
    const enrichedConversations = conversations.map(conv => ({
      ...conv,
      labels: conv.assigned_labels?.map(labelId => labelMap[labelId]).filter(Boolean) || []
    }));

    res.json({
      success: true,
      data: enrichedConversations
    });

  } catch (error) {
    console.error('Error exporting conversations:', error);
    res.status(500).json({
      success: false,
      error: 'Error al exportar conversaciones'
    });
  }
};

/**
 * Exportar reporte PDF
 * GET /api/analytics/pdf?period=30d
 */
exports.exportPDF = async (req, res) => {
  try {
    const { businessId } = req.user;
    const { period = '30d' } = req.query;

    // Obtener analytics
    const analytics = await getAnalyticsData(businessId, period);

    // Obtener info del negocio
    const { data: business } = await supabase
      .from('businesses')
      .select('business_name')
      .eq('id', businessId)
      .single();

    // Generar PDF (simplificado - en producción usar librería como pdfkit)
    const PDFDocument = require('pdfkit');
    const doc = new PDFDocument();

    // Headers para descarga
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=reporte_${Date.now()}.pdf`);

    doc.pipe(res);

    // Título
    doc.fontSize(20).text(`Reporte de Analytics - ${business?.business_name || 'Washo Business'}`, {
      align: 'center'
    });

    doc.moveDown();
    doc.fontSize(12).text(`Período: ${period}`, { align: 'center' });
    doc.text(`Fecha: ${new Date().toLocaleDateString('es-ES')}`, { align: 'center' });

    doc.moveDown(2);

    // KPIs
    doc.fontSize(16).text('Métricas Principales', { underline: true });
    doc.moveDown();
    doc.fontSize(12);
    doc.text(`Total Conversaciones: ${analytics.total_conversations}`);
    doc.text(`Leads Calificados: ${analytics.qualified_leads}`);
    doc.text(`Ventas: ${analytics.sales}`);
    doc.text(`Tasa de Conversión: ${analytics.conversion_rate}%`);
    doc.text(`Satisfacción: ${analytics.satisfaction_rate}%`);

    doc.moveDown(2);

    // Embudo de ventas
    doc.fontSize(16).text('Embudo de Ventas', { underline: true });
    doc.moveDown();
    doc.fontSize(12);
    analytics.sales_funnel.forEach(stage => {
      doc.text(`${stage.stage}: ${stage.count} (${stage.percentage}%)`);
    });

    doc.moveDown(2);

    // IA Stats
    doc.fontSize(16).text('Rendimiento de IA', { underline: true });
    doc.moveDown();
    doc.fontSize(12);
    doc.text(`Precisión: ${analytics.ai_accuracy}%`);
    doc.text(`Confianza Promedio: ${analytics.ai_confidence}%`);
    doc.text(`Tokens Consumidos: ${analytics.total_tokens.toLocaleString()}`);

    doc.end();

  } catch (error) {
    console.error('Error exporting PDF:', error);
    res.status(500).json({
      success: false,
      error: 'Error al exportar PDF'
    });
  }
};

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Generar datos de mensajes en el tiempo
 */
async function generateMessagesOverTime(businessId, period) {
  const days = period === '7d' ? 7 : period === '30d' ? 30 : period === '90d' ? 90 : 30;
  const data = [];

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];

    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    // Contar mensajes de cliente
    const { count: customerCount } = await supabase
      .from('messages')
      .select('*', { count: 'exact', head: true })
      .eq('business_id', businessId)
      .eq('sender', 'customer')
      .gte('created_at', startOfDay.toISOString())
      .lt('created_at', endOfDay.toISOString());

    // Contar mensajes de IA
    const { count: aiCount } = await supabase
      .from('messages')
      .select('*', { count: 'exact', head: true })
      .eq('business_id', businessId)
      .eq('sender', 'ai')
      .gte('created_at', startOfDay.toISOString())
      .lt('created_at', endOfDay.toISOString());

    data.push({
      date: dateStr,
      customer: customerCount || 0,
      ai: aiCount || 0
    });
  }

  return data;
}

/**
 * Generar distribución de intenciones
 */
async function generateIntentDistribution(businessId, startDate) {
  const { data: messages } = await supabase
    .from('messages')
    .select('ai_intent')
    .eq('business_id', businessId)
    .eq('sender', 'ai')
    .gte('created_at', startDate.toISOString())
    .not('ai_intent', 'is', null);

  const intentCounts = {};
  messages?.forEach(msg => {
    const intent = msg.ai_intent || 'unknown';
    intentCounts[intent] = (intentCounts[intent] || 0) + 1;
  });

  const intentNames = {
    ready_to_buy: 'Listo para Comprar',
    price_inquiry: 'Pregunta Precio',
    product_inquiry: 'Info Producto',
    greeting: 'Saludo',
    complaint: 'Reclamo',
    payment_confirmation: 'Confirma Pago',
    info_request: 'Solicita Info'
  };

  return Object.entries(intentCounts).map(([intent, count]) => ({
    name: intentNames[intent] || intent,
    value: count
  }));
}

/**
 * Generar tiempos de respuesta por hora
 */
async function generateResponseTimes(businessId, startDate) {
  const hours = Array.from({ length: 24 }, (_, i) => i);
  const data = [];

  for (const hour of hours) {
    // Mock data - en producción calcular real
    const avgSeconds = Math.floor(Math.random() * 5) + 2;
    data.push({
      hour: `${hour}:00`,
      avg_seconds: avgSeconds
    });
  }

  return data;
}

/**
 * Obtener datos de analytics (helper para PDF)
 */
async function getAnalyticsData(businessId, period) {
  const now = new Date();
  let startDate = new Date();
  
  switch(period) {
    case '7d':
      startDate.setDate(now.getDate() - 7);
      break;
    case '30d':
      startDate.setDate(now.getDate() - 30);
      break;
    case '90d':
      startDate.setDate(now.getDate() - 90);
      break;
    default:
      startDate.setDate(now.getDate() - 30);
  }

  const { data: conversations } = await supabase
    .from('conversations')
    .select('*')
    .eq('business_id', businessId)
    .gte('created_at', startDate.toISOString());

  const totalConversations = conversations?.length || 0;
  const qualifiedLeads = conversations?.filter(c => c.lead_score >= 70).length || 0;

  const { data: paidLabel } = await supabase
    .from('labels')
    .select('id')
    .eq('business_id', businessId)
    .ilike('name', '%pagó%')
    .single();

  let sales = 0;
  if (paidLabel) {
    sales = conversations?.filter(c => 
      c.assigned_labels?.includes(paidLabel.id)
    ).length || 0;
  }

  const conversionRate = totalConversations > 0 
    ? ((sales / totalConversations) * 100).toFixed(1)
    : 0;

  const { data: messages } = await supabase
    .from('messages')
    .select('ai_confidence, tokens_used')
    .eq('business_id', businessId)
    .eq('sender', 'ai')
    .gte('created_at', startDate.toISOString());

  const avgConfidence = messages?.length > 0
    ? (messages.reduce((sum, m) => sum + (m.ai_confidence || 0), 0) / messages.length).toFixed(1)
    : 0;

  const totalTokens = messages?.reduce((sum, m) => sum + (m.tokens_used || 0), 0) || 0;

  const salesFunnel = [
    { stage: '1. Contacto Inicial', count: totalConversations, percentage: 100 },
    { stage: '2. Interesados', count: qualifiedLeads, percentage: totalConversations > 0 ? ((qualifiedLeads / totalConversations) * 100).toFixed(0) : 0 },
    { stage: '3. Leads Calientes', count: Math.round(qualifiedLeads * 0.6), percentage: totalConversations > 0 ? ((qualifiedLeads * 0.6 / totalConversations) * 100).toFixed(0) : 0 },
    { stage: '4. Ventas Cerradas', count: sales, percentage: totalConversations > 0 ? ((sales / totalConversations) * 100).toFixed(0) : 0 }
  ];

  return {
    total_conversations: totalConversations,
    qualified_leads: qualifiedLeads,
    sales: sales,
    conversion_rate: parseFloat(conversionRate),
    satisfaction_rate: parseFloat(avgConfidence),
    ai_accuracy: 92,
    ai_confidence: parseFloat(avgConfidence),
    total_tokens: totalTokens,
    sales_funnel: salesFunnel
  };
}
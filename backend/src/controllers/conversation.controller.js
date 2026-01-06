// backend/src/controllers/conversation.controller.js
const { supabase } = require('../config/database');

/**
 * Obtener todas las conversaciones del negocio
 */
exports.getAll = async (req, res) => {
  try {
    const businessId = req.user.businessId;
    const { status, search } = req.query;

    let query = supabase
      .from('conversations')
      .select(`
        *,
        messages(
          id,
          content,
          sender,
          created_at
        )
      `)
      .eq('business_id', businessId)
      .order('last_message_at', { ascending: false });

    // Filtro por estado
    if (status && status !== 'all') {
      query = query.eq('status', status);
    }

    // Búsqueda por nombre o número
    if (search) {
      query = query.or(`customer_name.ilike.%${search}%,customer_number.ilike.%${search}%`);
    }

    const { data: conversations, error } = await query;

    if (error) throw error;

    // Formatear respuesta
    const formatted = conversations.map(conv => {
      // Obtener último mensaje
      const lastMessage = conv.messages && conv.messages.length > 0 
        ? conv.messages[conv.messages.length - 1]
        : null;

      return {
        id: conv.id,
        customerName: conv.customer_name,
        customerNumber: conv.customer_number,
        customerAvatar: conv.customer_avatar_url,
        status: conv.status,
        aiModeEnabled: conv.ai_mode_enabled,
        lastMessageAt: conv.last_message_at,
        totalMessages: conv.total_messages,
        assignedLabels: conv.assigned_labels || [],
        lastMessage: lastMessage ? {
          content: lastMessage.content,
          sender: lastMessage.sender,
          createdAt: lastMessage.created_at
        } : null,
        unreadCount: 0 // TODO: Implementar contador de no leídos
      };
    });

    res.json(formatted);

  } catch (error) {
    console.error('Error obteniendo conversaciones:', error);
    res.status(500).json({ error: 'Error al obtener conversaciones' });
  }
};

/**
 * Obtener una conversación específica con todos sus mensajes
 */
exports.getById = async (req, res) => {
  try {
    const businessId = req.user.businessId;
    const { id } = req.params;

    // Obtener conversación
    const { data: conversation, error: convError } = await supabase
      .from('conversations')
      .select('*')
      .eq('id', id)
      .eq('business_id', businessId)
      .single();

    if (convError) {
      return res.status(404).json({ error: 'Conversación no encontrada' });
    }

    // Obtener mensajes
    const { data: messages, error: msgError } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', id)
      .order('created_at', { ascending: true });

    if (msgError) throw msgError;

    res.json({
      id: conversation.id,
      customerName: conversation.customer_name,
      customerNumber: conversation.customer_number,
      customerAvatar: conversation.customer_avatar_url,
      status: conversation.status,
      aiModeEnabled: conversation.ai_mode_enabled,
      lastMessageAt: conversation.last_message_at,
      totalMessages: conversation.total_messages,
      assignedLabels: conversation.assigned_labels || [],
      messages: messages.map(msg => ({
        id: msg.id,
        sender: msg.sender,
        content: msg.content,
        messageType: msg.message_type,
        mediaUrl: msg.media_url,
        aiIntent: msg.ai_intent,
        aiConfidence: msg.ai_confidence,
        createdAt: msg.created_at
      }))
    });

  } catch (error) {
    console.error('Error obteniendo conversación:', error);
    res.status(500).json({ error: 'Error al obtener conversación' });
  }
};

/**
 * Actualizar configuración de una conversación
 */
exports.update = async (req, res) => {
  try {
    const businessId = req.user.businessId;
    const { id } = req.params;
    const { aiModeEnabled, status, assignedLabels } = req.body;

    const updates = {};
    
    if (typeof aiModeEnabled !== 'undefined') {
      updates.ai_mode_enabled = aiModeEnabled;
    }
    
    if (status) {
      updates.status = status;
    }
    
    if (assignedLabels) {
      updates.assigned_labels = assignedLabels;
    }

    const { data: conversation, error } = await supabase
      .from('conversations')
      .update(updates)
      .eq('id', id)
      .eq('business_id', businessId)
      .select()
      .single();

    if (error) throw error;

    res.json({
      success: true,
      conversation: conversation
    });

  } catch (error) {
    console.error('Error actualizando conversación:', error);
    res.status(500).json({ error: 'Error al actualizar conversación' });
  }
};

/**
 * Obtener estadísticas del dashboard
 */
exports.getStats = async (req, res) => {
  try {
    const businessId = req.user.businessId;

    // Total conversaciones
    const { count: totalConversations } = await supabase
      .from('conversations')
      .select('*', { count: 'exact', head: true })
      .eq('business_id', businessId);

    // Total mensajes IA
    const { count: totalAIMessages } = await supabase
      .from('messages')
      .select('*', { count: 'exact', head: true })
      .eq('business_id', businessId)
      .eq('sender', 'ai');

    // Leads calificados (conversaciones con etiqueta de lead caliente)
    const { data: hotLeadLabel } = await supabase
      .from('labels')
      .select('id')
      .eq('business_id', businessId)
      .ilike('name', '%lead caliente%')
      .single();

    let qualifiedLeads = 0;
    if (hotLeadLabel) {
      const { count } = await supabase
        .from('conversations')
        .select('*', { count: 'exact', head: true })
        .eq('business_id', businessId)
        .contains('assigned_labels', [hotLeadLabel.id]);
      
      qualifiedLeads = count || 0;
    }

    // Mensajes hoy (demo)
    const { data: business } = await supabase
      .from('businesses')
      .select('demo_messages_today, demo_messages_limit, plan_type')
      .eq('id', businessId)
      .single();

    res.json({
      total_conversations: totalConversations || 0,
      total_ai_messages: totalAIMessages || 0,
      qualified_leads: qualifiedLeads,
      ai_messages_today: business.demo_messages_today || 0,
      ai_messages_limit: business.demo_messages_limit || 15,
      plan_type: business.plan_type,
      conversations_growth: 0, // TODO: Calcular crecimiento
      leads_growth: 0, // TODO: Calcular crecimiento
      sales_count: 0 // TODO: Implementar ventas
    });

  } catch (error) {
    console.error('Error obteniendo estadísticas:', error);
    res.status(500).json({ error: 'Error al obtener estadísticas' });
  }
};
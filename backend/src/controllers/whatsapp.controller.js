// backend/src/controllers/whatsapp.controller.js
const { WhatsAppService, activeSessions } = require('../services/whatsapp.service');
const { supabase } = require('../config/database');

/**
 * Conectar WhatsApp (generar QR)
 */
exports.connect = async (req, res) => {
  try {
    const businessId = req.user.businessId;
    const io = req.app.get('io');

    if (activeSessions.has(businessId)) {
      const { data: business } = await supabase
        .from('businesses')
        .select('is_whatsapp_connected, whatsapp_number, whatsapp_qr')
        .eq('id', businessId)
        .single();

      if (business.is_whatsapp_connected) {
        return res.json({
          status: 'connected',
          phoneNumber: business.whatsapp_number
        });
      }

      if (business.whatsapp_qr) {
        return res.json({
          status: 'qr_pending',
          qr: business.whatsapp_qr
        });
      }
    }

    const whatsappService = new WhatsAppService(businessId);
    await whatsappService.connect(io);

    res.json({
      status: 'connecting',
      message: 'Iniciando conexión WhatsApp. Escanea el QR que aparecerá en pantalla.'
    });

  } catch (error) {
    console.error('Error conectando WhatsApp:', error);
    res.status(500).json({
      error: 'Error al conectar WhatsApp',
      details: error.message
    });
  }
};

/**
 * Desconectar WhatsApp
 */
exports.disconnect = async (req, res) => {
  try {
    const businessId = req.user.businessId;

    if (activeSessions.has(businessId)) {
      const session = activeSessions.get(businessId);
      await session.disconnect();
    }

    await supabase
      .from('businesses')
      .update({
        is_whatsapp_connected: false,
        whatsapp_qr: null,
        whatsapp_number: null
      })
      .eq('id', businessId);

    res.json({
      status: 'disconnected',
      message: 'WhatsApp desconectado exitosamente'
    });

  } catch (error) {
    console.error('Error desconectando WhatsApp:', error);
    res.status(500).json({
      error: 'Error al desconectar WhatsApp',
      details: error.message
    });
  }
};

/**
 * Obtener estado de conexión REAL
 */
exports.getStatus = async (req, res) => {
  try {
    const businessId = req.user.businessId;

    const { data: business } = await supabase
      .from('businesses')
      .select('is_whatsapp_connected, whatsapp_number, whatsapp_qr')
      .eq('id', businessId)
      .single();

    const hasActiveSession = activeSessions.has(businessId);

    if (business.is_whatsapp_connected && !hasActiveSession) {
      console.log('⚠️  Estado desincronizado: DB dice conectado pero no hay sesión activa');
      
      await supabase
        .from('businesses')
        .update({ 
          is_whatsapp_connected: false,
          whatsapp_qr: null
        })
        .eq('id', businessId);

      return res.json({
        isConnected: false,
        phoneNumber: null,
        qr: null,
        needsReconnect: true
      });
    }

    res.json({
      isConnected: hasActiveSession && business.is_whatsapp_connected,
      phoneNumber: hasActiveSession ? business.whatsapp_number : null,
      qr: business.whatsapp_qr,
      needsReconnect: false
    });

  } catch (error) {
    console.error('Error obteniendo estado WhatsApp:', error);
    res.status(500).json({ error: 'Error al obtener estado' });
  }
};

/**
 * Enviar mensaje manual desde el dashboard
 */
exports.sendMessage = async (req, res) => {
  try {
    const businessId = req.user.businessId;
    const { conversationId, content } = req.body;

    console.log('📤 Enviando mensaje manual:', { conversationId, content });

    if (!conversationId || !content) {
      console.log('❌ ERROR: Faltan parámetros');
      return res.status(400).json({ error: 'conversationId y content son requeridos' });
    }

    console.log('✅ Parámetros válidos');

    const { data: conversation, error: convError } = await supabase
      .from('conversations')
      .select('*')
      .eq('id', conversationId)
      .eq('business_id', businessId)
      .single();

    if (convError) {
      console.log('❌ ERROR DB:', convError);
      return res.status(500).json({ error: 'Error de base de datos' });
    }

    if (!conversation) {
      console.log('❌ ERROR: Conversación no encontrada');
      return res.status(404).json({ error: 'Conversación no encontrada' });
    }

    console.log('✅ Conversación encontrada:', conversation.customer_name);

    console.log('🔍 Verificando sesiones activas...');
    console.log('📊 Sesiones disponibles:', Array.from(activeSessions.keys()));
    
    if (!activeSessions.has(businessId)) {
      console.log('❌ ERROR: WhatsApp NO conectado para business:', businessId);
      return res.status(400).json({ error: 'WhatsApp no está conectado. Por favor, conecta WhatsApp primero.' });
    }

    console.log('✅ WhatsApp conectado');

    const session = activeSessions.get(businessId);

    console.log('📱 Enviando por WhatsApp a:', conversation.customer_number);
    const sent = await session.sendMessage(conversation.customer_number, content);

    if (!sent) {
      console.log('❌ ERROR: Falló envío por WhatsApp');
      return res.status(500).json({ error: 'Error al enviar mensaje por WhatsApp' });
    }

    console.log('✅ Mensaje enviado por WhatsApp');

    const { data: savedMessage, error: msgError } = await supabase
      .from('messages')
      .insert({
        conversation_id: conversationId,
        business_id: businessId,
        sender: 'human',
        content: content,
        message_type: 'text'
      })
      .select()
      .single();

    if (msgError) {
      console.error('❌ Error guardando mensaje:', msgError);
      return res.status(500).json({ error: 'Error guardando mensaje' });
    }

    console.log('✅ Mensaje guardado en BD');

    await supabase
      .from('conversations')
      .update({
        total_messages: (conversation.total_messages || 0) + 1,
        human_messages: (conversation.human_messages || 0) + 1,
        last_message_at: new Date()
      })
      .eq('id', conversationId);

    console.log('✅ Stats actualizadas');

    const io = req.app.get('io');
    io.to(`business_${businessId}`).emit('message:new', {
      conversationId: conversationId,
      message: savedMessage
    });

    console.log('✅ Evento WebSocket emitido');

    res.json({
      success: true,
      message: savedMessage
    });

  } catch (error) {
    console.error('❌ ERROR FATAL:', error);
    res.status(500).json({ error: 'Error al enviar mensaje', details: error.message });
  }
};
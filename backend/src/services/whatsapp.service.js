// backend/src/services/whatsapp.service.js
const {
  default: makeWASocket,
  DisconnectReason,
  useMultiFileAuthState,
  fetchLatestBaileysVersion
} = require('@whiskeysockets/baileys');
const QRCode = require('qrcode');
const { supabase } = require('../config/database');

// Almacenar sesiones activas
const activeSessions = new Map();

class WhatsAppService {
  constructor(businessId) {
    this.businessId = businessId;
    this.sock = null;
    this.qrCode = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
  }

  /**
   * Conectar WhatsApp
   */
  async connect(io) {
    try {
      console.log(`📱 Iniciando conexión WhatsApp para business: ${this.businessId}`);

      // Configurar autenticación
      const { state, saveCreds } = await useMultiFileAuthState(
        `./sessions/${this.businessId}`
      );

      const { version } = await fetchLatestBaileysVersion();

      // Crear socket de WhatsApp
      this.sock = makeWASocket({
        version,
        auth: state,
        printQRInTerminal: false, // Ya no se usa
        browser: ['Washo Business', 'Chrome', '1.0.0'],
        syncFullHistory: false,
        markOnlineOnConnect: true
      });

      console.log('✅ WhatsApp socket creado exitosamente');

      // Manejar actualizaciones de conexión
      this.sock.ev.on('connection.update', async (update) => {
        await this.handleConnectionUpdate(update, io);
      });

      // Manejar mensajes entrantes
      this.sock.ev.on('messages.upsert', async ({ messages }) => {
        for (const message of messages) {
          if (!message.message) continue;
          if (message.key.fromMe) continue;
          
          await this.processMessage(message, io);
        }
      });

      // Guardar credenciales al actualizarse
      this.sock.ev.on('creds.update', saveCreds);

    } catch (error) {
      console.error('❌ Error en WhatsApp connection:', error);
      
      // Emitir error al frontend
      io.to(`business_${this.businessId}`).emit('whatsapp:error', {
        message: 'Error al conectar WhatsApp'
      });
      
      throw error;
    }
  }

  /**
   * Manejar actualizaciones de conexión
   */
  async handleConnectionUpdate(update, io) {
    const { connection, lastDisconnect, qr } = update;

    // Si hay QR, enviarlo al frontend
    if (qr) {
      console.log('📲 QR Code generado');
      
      try {
        this.qrCode = await QRCode.toDataURL(qr);
        
        // Guardar en DB
        await supabase
          .from('businesses')
          .update({ whatsapp_qr: this.qrCode })
          .eq('id', this.businessId);

        // Emitir al frontend
        io.to(`business_${this.businessId}`).emit('whatsapp:qr', {
          qr: this.qrCode
        });
        
        console.log('✅ QR enviado al frontend');
      } catch (error) {
        console.error('❌ Error generando QR:', error);
      }
    }

    // Conexión abierta exitosamente
    if (connection === 'open') {
      console.log('✅ WhatsApp conectado exitosamente');
      
      this.reconnectAttempts = 0; // Reset intentos

      // Obtener número de teléfono
      const phoneNumber = this.sock.user.id.split(':')[0];
      console.log('📱 WhatsApp activo para:', phoneNumber);

      // Actualizar DB
      await supabase
        .from('businesses')
        .update({
          is_whatsapp_connected: true,
          whatsapp_number: phoneNumber,
          whatsapp_qr: null, // Limpiar QR
          last_whatsapp_ping: new Date()
        })
        .eq('id', this.businessId);

      // Guardar en sesiones activas
      activeSessions.set(this.businessId, this);

      // Emitir al frontend
      io.to(`business_${this.businessId}`).emit('whatsapp:connected', {
        phoneNumber: phoneNumber
      });
    }

    // Conexión cerrada
    if (connection === 'close') {
      const shouldReconnect = 
        lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      
      console.log('🔌 Conexión cerrada. Reconectar:', shouldReconnect);

      if (shouldReconnect && this.reconnectAttempts < this.maxReconnectAttempts) {
        this.reconnectAttempts++;
        
        console.log(`🔄 Intento de reconexión ${this.reconnectAttempts}/${this.maxReconnectAttempts}`);
        
        // Esperar antes de reconectar
        setTimeout(() => {
          this.connect(io);
        }, 3000);
        
      } else {
        console.log('❌ No se puede reconectar (logged out o max intentos alcanzados)');
        
        // Limpiar sesión
        await this.disconnect();
        
        // Emitir al frontend
        io.to(`business_${this.businessId}`).emit('whatsapp:disconnected', {
          reason: lastDisconnect?.error?.output?.statusCode === DisconnectReason.loggedOut 
            ? 'Sesión cerrada desde el teléfono' 
            : 'Error de conexión'
        });
      }
    }
  }

  /**
   * Procesar mensaje entrante
   */
  async processMessage(message, io) {
    try {
      console.log('\n🔵 ===== NUEVO MENSAJE RECIBIDO =====');
      
      // ✅ NUEVO: BLOQUEAR GRUPOS DE WHATSAPP
      const remoteJid = message.key.remoteJid;
      
      if (remoteJid.endsWith('@g.us')) {
        console.log('👥 GRUPO DETECTADO - NO PROCESAR IA');
        console.log('   Grupo:', remoteJid);
        console.log('⏭️ Ignorando mensaje de grupo');
        return; // SALIR - no guardar ni procesar
      }
      
      // ✅ MEJORADO: Extracción de número real
      let customerNumber = remoteJid;
      let displayNumber = null;
      
      // WhatsApp Business (@lid) - LIMITACIÓN: no da número real
      if (remoteJid.includes('@lid')) {
        // Intentar extraer del participant (si existe)
        const participant = message.key.participant;
        
        if (participant && participant.includes('@s.whatsapp.net')) {
          // ✅ ENCONTRÓ NÚMERO REAL en participant
          displayNumber = participant.split('@')[0];
          console.log('✅ Número extraído de participant:', displayNumber);
          
        } else if (participant && participant.includes('@lid')) {
          // Participant también es @lid, intentar con pushName
          displayNumber = message.pushName || 'WA Business';
          console.log('⚠️ Participant también @lid, usando pushName:', displayNumber);
          
        } else {
          // No hay participant, usar pushName o placeholder
          displayNumber = message.pushName || 'WA Business';
          console.log('⚠️ Sin participant, usando pushName:', displayNumber);
        }
        
      } else if (remoteJid.includes('@s.whatsapp.net')) {
        // WhatsApp normal - número directo
        displayNumber = remoteJid.split('@')[0];
        console.log('✅ WhatsApp normal, número:', displayNumber);
        
      } else {
        // Caso raro, usar lo que sea
        displayNumber = remoteJid.split('@')[0];
        console.log('⚠️ Formato desconocido:', displayNumber);
      }
      
      const customerName = message.pushName || displayNumber;
      const messageContent = 
        message.message.conversation || 
        message.message.extendedTextMessage?.text || 
        '';

      if (!messageContent) {
        console.log('⚠️ Mensaje sin contenido, ignorando');
        return;
      }

      console.log('📱 JID completo:', customerNumber);
      console.log('🔢 Número mostrado:', displayNumber);
      console.log('👤 Nombre:', customerName);
      console.log('💬 Contenido:', messageContent);

      // Buscar o crear conversación
      console.log('🔍 Buscando conversación...');
      let { data: conversation } = await supabase
        .from('conversations')
        .select('*')
        .eq('business_id', this.businessId)
        .eq('customer_number', customerNumber)
        .single();

      if (!conversation) {
        console.log('✨ Creando nueva conversación...');
        
        const { data: newConv } = await supabase
          .from('conversations')
          .insert({
            business_id: this.businessId,
            customer_number: customerNumber,
            customer_name: customerName,
            customer_display_number: displayNumber
          })
          .select()
          .single();

        conversation = newConv;
        console.log('✅ Conversación creada:', conversation.id);
      } else {
        console.log('✅ Conversación encontrada:', conversation.id);
        
        // Actualizar nombre y número si cambió
        if (conversation.customer_name !== customerName || 
            conversation.customer_display_number !== displayNumber) {
          await supabase
            .from('conversations')
            .update({ 
              customer_name: customerName,
              customer_display_number: displayNumber
            })
            .eq('id', conversation.id);
        }
      }

      // Guardar mensaje del cliente
      console.log('💾 Guardando mensaje del cliente...');
      const { data: savedMessage } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversation.id,
          business_id: this.businessId,
          sender: 'customer',
          content: messageContent,
          whatsapp_message_id: message.key.id
        })
        .select()
        .single();

      console.log('✅ Mensaje guardado:', savedMessage.id);

      // Actualizar estadísticas de conversación
      await supabase
        .from('conversations')
        .update({
          total_messages: (conversation.total_messages || 0) + 1,
          customer_messages: (conversation.customer_messages || 0) + 1,
          last_message_at: new Date()
        })
        .eq('id', conversation.id);

      // Emitir mensaje al frontend
      io.to(`business_${this.businessId}`).emit('message:new', {
        conversationId: conversation.id,
        message: savedMessage
      });
      
      console.log('📡 Mensaje emitido a frontend');

      // Verificar si debe responder con IA
      console.log('\n🤖 ===== VERIFICANDO IA =====');
      
      const { data: business } = await supabase
        .from('businesses')
        .select('*')
        .eq('id', this.businessId)
        .single();

      console.log('🔧 ai_enabled (business):', business.ai_enabled);
      console.log('🔧 ai_mode_enabled (conv):', conversation.ai_mode_enabled);
      console.log('📊 Plan:', business.plan_type);
      console.log('📊 Mensajes hoy:', business.demo_messages_today, '/', business.demo_messages_limit);

      if (conversation.ai_mode_enabled && business.ai_enabled) {
        console.log('✅ Condiciones OK, llamando a handleAIResponse...');
        await this.handleAIResponse(conversation, messageContent, business, io);
      } else {
        console.log('⚠️ IA deshabilitada:');
        console.log('   - conversation.ai_mode_enabled:', conversation.ai_mode_enabled);
        console.log('   - business.ai_enabled:', business.ai_enabled);
      }

      console.log('🏁 ===== PROCESO COMPLETADO =====\n');

    } catch (error) {
      console.error('❌ ===== ERROR EN processMessage =====');
      console.error('Error:', error);
      console.error('Stack:', error.stack);
    }
  }

  /**
   * Manejar respuesta de IA
   */
  async handleAIResponse(conversation, userMessage, business, io) {
    try {
      console.log('🚀 Iniciando handleAIResponse...');
      
      // Verificar límites de demo
      if (business.plan_type === 'demo') {
        if (business.demo_messages_today >= business.demo_messages_limit) {
          console.log('⚠️ Límite de mensajes demo alcanzado');
          
          await this.sendMessage(
            conversation.customer_number,
            '⚠️ Hemos alcanzado el límite de respuestas automáticas por hoy. Un agente te contactará pronto.'
          );
          return;
        }
      }

      // Generar respuesta con IA (Groq o Claude)
      const AIService = require('./claude.service');
      const aiService = new AIService(this.businessId);
      
      console.log('🔧 Inicializando servicio IA...');
      await aiService.initialize();
      
      console.log('🤖 Generando respuesta con IA...');
      
      const aiResponse = await aiService.generateResponse(
        this.businessId,
        conversation.id,
        userMessage
      );

      console.log('✅ Respuesta IA generada:', aiResponse.content.substring(0, 100) + '...');

      // Enviar respuesta por WhatsApp
      console.log('📤 Enviando mensaje por WhatsApp...');
      await this.sendMessage(conversation.customer_number, aiResponse.content);

      // ← NUEVO: Si IA detectó solicitud de pago y encontró QR, enviarlo
      if (aiResponse.qrImage) {
        console.log('💳 Enviando QR de pago:', aiResponse.qrImage.title);
        
        await this.sendImage(
          conversation.customer_number,
          aiResponse.qrImage.base64,
          aiResponse.qrImage.caption
        );
        
        console.log('✅ QR enviado exitosamente');
      }

      // Guardar mensaje de IA
      console.log('💾 Guardando mensaje IA en DB...');
      const { data: aiMessage } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversation.id,
          business_id: this.businessId,
          sender: 'ai',
          content: aiResponse.content,
          ai_intent: aiResponse.intent,
          ai_confidence: aiResponse.confidence,
          tokens_used: aiResponse.tokensUsed
        })
        .select()
        .single();

      console.log('✅ Mensaje IA guardado:', aiMessage.id);

      // Emitir mensaje IA al frontend
      io.to(`business_${this.businessId}`).emit('message:new', {
        conversationId: conversation.id,
        message: aiMessage
      });
      
      console.log('📡 Mensaje IA emitido a frontend');

      // Actualizar contador de mensajes demo
      if (business.plan_type === 'demo') {
        await supabase
          .from('businesses')
          .update({
            demo_messages_today: business.demo_messages_today + 1
          })
          .eq('id', this.businessId);
        
        console.log('📊 Contador actualizado:', business.demo_messages_today + 1, '/', business.demo_messages_limit);
      }

      // Auto-asignar etiquetas
      await this.autoAssignLabels(conversation.id, aiResponse.intent);

      console.log('✅ Respuesta IA completada exitosamente');

    } catch (error) {
      console.error('❌ Error en handleAIResponse:', error);
      console.error('Stack:', error.stack);
    }
  }

  /**
   * Enviar mensaje por WhatsApp
   */
  async sendMessage(to, content) {
    try {
      if (!this.sock) {
        throw new Error('WhatsApp no conectado');
      }

      await this.sock.sendMessage(to, { text: content });
      return true;
    } catch (error) {
      console.error('❌ Error enviando mensaje:', error);
      return false;
    }
  }

  /**
   * Enviar imagen por WhatsApp (← NUEVO para QRs de pago)
   */
  async sendImage(to, imageData, caption = '') {
    try {
      if (!this.sock) {
        throw new Error('WhatsApp no conectado');
      }

      // imageData puede ser:
      // 1. Base64 string con prefijo: "data:image/png;base64,..."
      // 2. Base64 puro sin prefijo

      let base64Data = imageData;

      // Remover prefijo si existe
      if (imageData.includes('base64,')) {
        base64Data = imageData.split('base64,')[1];
      }

      // Convertir base64 a Buffer
      const imageBuffer = Buffer.from(base64Data, 'base64');

      console.log('📸 Enviando imagen por WhatsApp...');
      console.log('   - Tamaño:', Math.round(imageBuffer.length / 1024), 'KB');
      console.log('   - Caption:', caption);

      // Enviar imagen con Baileys
      await this.sock.sendMessage(to, {
        image: imageBuffer,
        caption: caption
      });

      console.log('✅ Imagen enviada exitosamente');
      return true;

    } catch (error) {
      console.error('❌ Error enviando imagen:', error);
      return false;
    }
  }

  /**
   * Auto-asignar etiquetas por intención (SOLO 1 ETIQUETA)
   */
  async autoAssignLabels(conversationId, intent) {
    try {
      // Buscar etiquetas que coincidan con este intent
      const { data: labels } = await supabase
        .from('labels')
        .select('*')
        .eq('business_id', this.businessId)
        .contains('auto_assign_on_intent', [intent]);

      if (labels && labels.length > 0) {
        const { data: conversation } = await supabase
          .from('conversations')
          .select('id, assigned_labels, customer_name, customer_number, customer_display_number')
          .eq('id', conversationId)
          .single();

        // ✅ NUEVO: Reemplazar por prioridad en lugar de acumular
        const newLabel = await this.replaceByPriority(
          conversation?.assigned_labels || [],
          labels
        );

        await supabase
          .from('conversations')
          .update({ assigned_labels: newLabel })
          .eq('id', conversationId);

        // Enviar notificaciones para etiquetas que lo requieren
        const assignedLabel = labels.find(l => newLabel.includes(l.id));
        if (assignedLabel) {
        console.log(`✅ Etiqueta asignada: ${assignedLabel.name} (priority: ${assignedLabel.priority})`);
        
        // 🐛 DEBUG: Ver el valor exacto de notify_on_assign
        console.log(`🔔 notify_on_assign:`, assignedLabel.notify_on_assign);
        console.log(`🔔 Tipo:`, typeof assignedLabel.notify_on_assign);
        console.log(`🔔 Label completo:`, JSON.stringify(assignedLabel, null, 2));
        
        if (assignedLabel.notify_on_assign) {
          console.log(`📲 Llamando a sendNotification...`);
          await this.sendNotification(assignedLabel, conversation);
        } else {
          console.log(`⚠️ NO se enviará notificación porque notify_on_assign = ${assignedLabel.notify_on_assign}`);
        }
      }
      }
    } catch (error) {
      console.error('❌ Error auto-asignando etiquetas:', error);
    }
  }

  /**
   * Reemplazar etiqueta por prioridad (solo mantiene 1 etiqueta)
   * Si la nueva tiene MAYOR prioridad → REEMPLAZA
   * Si la actual tiene mayor prioridad → MANTIENE
   */
  async replaceByPriority(currentLabelIds, newLabels) {
    try {
      // Si no hay etiqueta actual, asignar la nueva de mayor prioridad
      if (!currentLabelIds || currentLabelIds.length === 0) {
        if (newLabels && newLabels.length > 0) {
          const highest = newLabels.sort((a, b) => b.priority - a.priority)[0];
          console.log(`🆕 Primera etiqueta: ${highest.name} (priority: ${highest.priority})`);
          return [highest.id];
        }
        return [];
      }

      // Obtener la etiqueta actual con mayor prioridad
      const { data: currentLabels } = await supabase
        .from('labels')
        .select('*')
        .in('id', currentLabelIds)
        .order('priority', { ascending: false })
        .limit(1);

      if (!currentLabels || currentLabels.length === 0) {
        const highest = newLabels.sort((a, b) => b.priority - a.priority)[0];
        return [highest.id];
      }

      const currentHighest = currentLabels[0];
      const newHighest = newLabels.sort((a, b) => b.priority - a.priority)[0];

      // Si la nueva tiene MAYOR prioridad, REEMPLAZA
      if (newHighest.priority > currentHighest.priority) {
        console.log(`🔄 Reemplazando: ${currentHighest.name} (${currentHighest.priority}) → ${newHighest.name} (${newHighest.priority})`);
        return [newHighest.id];
      }

      // Si la actual tiene mayor o igual prioridad, MANTIENE
      console.log(`✋ Manteniendo: ${currentHighest.name} (${currentHighest.priority}) vs ${newHighest.name} (${newHighest.priority})`);
      return [currentHighest.id];
      
    } catch (error) {
      console.error('❌ Error en replaceByPriority:', error);
      return currentLabelIds;
    }
  }

  /**
   * Enviar notificación de WhatsApp cuando se asigna etiqueta
   */
  async sendNotification(label, conversation) {
    try {
      // Obtener configuración de notificaciones del negocio
      const { data: business, error } = await supabase
        .from('businesses')
        .select('notification_whatsapp, notification_labels, business_name')
        .eq('id', this.businessId)
        .single();

      if (error) {
        console.error('❌ Error obteniendo configuración de notificaciones:', error);
        return;
      }

      // Verificar si tiene número configurado
      if (!business.notification_whatsapp) {
        console.log('⚠️ No hay número de notificación configurado');
        return;
      }

      // Verificar si esta etiqueta está en las que debe notificar
      const shouldNotify = (business.notification_labels || []).includes(label.id);
      if (!shouldNotify) {
        console.log(`⚠️ Etiqueta ${label.name} no está configurada para notificar`);
        return;
      }

      // Obtener último mensaje del cliente
      const { data: lastMessage } = await supabase
        .from('messages')
        .select('content, created_at')
        .eq('conversation_id', conversation.id)
        .eq('sender', 'customer')
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      // Formatear hora local (Bolivia UTC-4)
      const messageTime = new Date(lastMessage?.created_at || new Date());
      const hora = messageTime.toLocaleTimeString('es-BO', { 
        hour: '2-digit', 
        minute: '2-digit',
        timeZone: 'America/La_Paz'
      });

      // Construir mensaje de notificación (formato detallado)
      const notificationMessage = `🔔 NUEVA ETIQUETA: ${label.name} - ${business.business_name}

Cliente: ${conversation.customer_name || 'Sin nombre'}
Número: ${conversation.customer_number}
Mensaje: "${lastMessage?.content?.substring(0, 100) || 'Sin mensaje'}${lastMessage?.content?.length > 100 ? '...' : ''}"
Hora: ${hora}

🔗 Ver conversación:
${process.env.FRONTEND_URL || 'http://localhost:5173'}/dashboard/conversations`;

      // Enviar WhatsApp
      const notificationNumber = business.notification_whatsapp
        .replace(/\s/g, '')     // Quitar espacios
        .replace(/\+/g, '');    // Quitar el símbolo +
      const formattedNumber = notificationNumber.includes('@') 
        ? notificationNumber 
        : `${notificationNumber}@s.whatsapp.net`;
      console.log('📲 Enviando notificación a:');
      console.log('   - Número original:', business.notification_whatsapp);
      console.log('   - Número limpio:', notificationNumber);
      console.log('   - Número formateado:', formattedNumber);

      const sent = await this.sendMessage(formattedNumber, notificationMessage);

      if (sent) {
        console.log(`✅ Notificación enviada a ${notificationNumber}`);
      } else {
        console.error('❌ Error enviando notificación');
      }

    } catch (error) {
      console.error('❌ Error en sendNotification:', error);
    }
  }

  /**
   * Desconectar WhatsApp
   */
  async disconnect() {
    try {
      await supabase
        .from('businesses')
        .update({
          is_whatsapp_connected: false,
          whatsapp_qr: null
        })
        .eq('id', this.businessId);

      if (this.sock) {
        this.sock.end();
      }

      activeSessions.delete(this.businessId);
      
      console.log('✅ WhatsApp desconectado');
    } catch (error) {
      console.error('❌ Error desconectando:', error);
    }
  }
}

module.exports = {
  WhatsAppService,
  activeSessions
};
// backend/src/services/claude.service.js
// NOTA: Aunque se llama claude.service.js, ahora soporta Groq y Claude
const Anthropic = require('@anthropic-ai/sdk');
const Groq = require('groq-sdk');
const { supabase } = require('../config/database');

class AIService {
  constructor(businessId) {
    this.businessId = businessId;
    this.client = null;
    this.provider = process.env.AI_PROVIDER || 'groq'; // groq o claude
    this.config = null;
  }

  /**
   * Inicializar cliente de IA (Groq o Claude)
   */
  async initialize() {
    try {
      // Obtener configuración del negocio
      const { data: business } = await supabase
        .from('businesses')
        .select('*')
        .eq('id', this.businessId)
        .single();

      if (!business) {
        throw new Error('Negocio no encontrado');
      }

      // Inicializar según el provider
      if (this.provider === 'groq') {
        return this.initializeGroq(business);
      } else if (this.provider === 'claude') {
        return this.initializeClaude(business);
      } else {
        throw new Error(`Provider no soportado: ${this.provider}`);
      }

    } catch (error) {
      console.error('Error inicializando IA:', error);
      throw error;
    }
  }

  /**
   * Inicializar Groq (GRATIS)
   */
  initializeGroq(business) {
    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      throw new Error('GROQ_API_KEY no configurada en .env');
    }

    this.client = new Groq({
      apiKey: apiKey
    });

    // Configuración para Groq
    this.config = {
      model: 'llama-3.3-70b-versatile', // Modelo gratis y muy bueno
      max_tokens: 1024,
      temperature: 0.7
    };

    console.log('✅ Groq inicializado (GRATIS):', this.config.model);
    return this;
  }

  /**
   * Inicializar Claude (cuando tengas presupuesto)
   */
  initializeClaude(business) {
    const apiKey = business.claude_api_key || process.env.CLAUDE_API_KEY;

    if (!apiKey) {
      throw new Error('CLAUDE_API_KEY no configurada');
    }

    this.client = new Anthropic({
      apiKey: apiKey
    });

    this.config = {
      model: business.claude_model || 'claude-3-5-sonnet-20241022',
      max_tokens: business.max_tokens || 1024,
      temperature: parseFloat(business.temperature) || 0.7
    };

    console.log('✅ Claude inicializado:', this.config.model);
    return this;
  }

  /**
   * Generar respuesta con IA (Groq o Claude)
   */
  async generateResponse(businessId, conversationId, userMessage) {
    try {
      await this.initialize();

      console.log(`🤖 Generando respuesta con ${this.provider.toUpperCase()}`);

      // Obtener historial de conversación (últimos 10 mensajes)
      const { data: history } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: false })
        .limit(10);

      // Obtener configuración del negocio
      const { data: business } = await supabase
        .from('businesses')
        .select('*')
        .eq('id', businessId)
        .single();

      // ← PRIMERO: Detectar intención ANTES de generar respuesta
      const intent = this.detectIntent(userMessage);
      console.log(`🎯 Intención detectada: ${intent}`);

      // Buscar conocimiento relevante
      console.log('🔍 Buscando en knowledge base...');
      let relevantKnowledge = await this.searchKnowledge(businessId, userMessage);

      // ← Si detecta solicitud de pago, buscar QR y agregarlo al knowledge
      let qrImage = null;
      if (intent === 'payment_request') {
        console.log('💳 Intención de pago detectada, buscando QR...');
        
        const { data: qrItems } = await supabase
          .from('knowledge_base')
          .select('*')
          .eq('business_id', businessId)
          .eq('type', 'payment_qr')
          .eq('is_active', true)
          .limit(1);
        
        if (qrItems && qrItems.length > 0) {
          qrImage = {
            base64: qrItems[0].product_image_url,
            title: qrItems[0].title,
            caption: qrItems[0].content || 'Escanea este QR para realizar tu pago'
          };
          
          console.log(`✅ QR encontrado: ${qrImage.title}`);
          
          // Agregar QR al knowledge para que la IA lo vea
          if (!relevantKnowledge) relevantKnowledge = [];
          relevantKnowledge.push({
            type: 'payment_qr',
            title: qrItems[0].title,
            content: qrItems[0].content || 'QR de pago disponible'
          });
          
          // Incrementar contador de uso
          await supabase
            .from('knowledge_base')
            .update({ usage_count: (qrItems[0].usage_count || 0) + 1 })
            .eq('id', qrItems[0].id);
        } else {
          console.log('⚠️ No se encontró QR de pago activo');
        }
      }

      if (relevantKnowledge && relevantKnowledge.length > 0) {
        console.log(`✅ Encontrados ${relevantKnowledge.length} items relevantes en knowledge base`);
      } else {
        console.log('⚠️ No se encontró información relevante en knowledge base');
      }

      // Construir prompt del sistema (ahora incluye el QR si lo encontró)
      const systemPrompt = this.buildSystemPrompt(business, relevantKnowledge);

      // Generar respuesta según el provider
      let response;
      if (this.provider === 'groq') {
        response = await this.generateWithGroq(history, userMessage, systemPrompt);
      } else {
        response = await this.generateWithClaude(history, userMessage, systemPrompt);
      }

      console.log('✅ Respuesta generada:', response.content.substring(0, 50) + '...');

      return {
        content: response.content,
        intent: intent,
        confidence: 0.85,
        tokensUsed: response.tokensUsed || 0,
        qrImage: qrImage // ← Incluir QR para que whatsapp.service lo envíe
      };

    } catch (error) {
      console.error('❌ Error en generateResponse:', error);
      return {
        content: 'Disculpa, estoy teniendo problemas para responder. Un agente te contactará pronto.',
        intent: 'error',
        confidence: 0,
        tokensUsed: 0,
        qrImage: null
      };
    }
  }

  /**
   * Generar con Groq
   */
  async generateWithGroq(history, userMessage, systemPrompt) {
    // Construir mensajes para Groq (formato OpenAI)
    const messages = [
      {
        role: 'system',
        content: systemPrompt
      }
    ];

    // Agregar historial
    if (history && history.length > 0) {
      history.reverse().forEach(msg => {
        messages.push({
          role: msg.sender === 'customer' ? 'user' : 'assistant',
          content: msg.content
        });
      });
    }

    // Agregar mensaje actual
    messages.push({
      role: 'user',
      content: userMessage
    });

    // Llamar a Groq
    const completion = await this.client.chat.completions.create({
      model: this.config.model,
      messages: messages,
      max_tokens: this.config.max_tokens,
      temperature: this.config.temperature
    });

    return {
      content: completion.choices[0].message.content,
      tokensUsed: completion.usage.total_tokens
    };
  }

  /**
   * Generar con Claude
   */
  async generateWithClaude(history, userMessage, systemPrompt) {
    // Construir mensajes para Claude
    const messages = [];

    // Agregar historial
    if (history && history.length > 0) {
      history.reverse().forEach(msg => {
        messages.push({
          role: msg.sender === 'customer' ? 'user' : 'assistant',
          content: msg.content
        });
      });
    }

    // Agregar mensaje actual
    if (!history || !history.some(m => m.content === userMessage)) {
      messages.push({
        role: 'user',
        content: userMessage
      });
    }

    // Llamar a Claude
    const response = await this.client.messages.create({
      model: this.config.model,
      max_tokens: this.config.max_tokens,
      temperature: this.config.temperature,
      system: systemPrompt,
      messages: messages
    });

    return {
      content: response.content[0].text,
      tokensUsed: response.usage.input_tokens + response.usage.output_tokens
    };
  }

  /**
   * Construir prompt del sistema
   */
  buildSystemPrompt(business, knowledge) {
    let prompt = business.business_prompt || 'Eres un asistente de ventas profesional y amigable.';

    prompt += '\n\nInformación del negocio:';
    prompt += `\nNombre: ${business.business_name}`;

    if (business.industry) {
      prompt += `\nIndustria: ${business.industry}`;
    }

    // Agregar base de conocimiento
    if (knowledge && knowledge.length > 0) {
      prompt += '\n\n=== BASE DE CONOCIMIENTO ===\n';

      knowledge.forEach((item, index) => {
        if (item.type === 'faq') {
          prompt += `\n${index + 1}. FAQ:`;
          prompt += `\nPregunta: ${item.question}`;
          prompt += `\nRespuesta: ${item.answer}\n`;
        } else if (item.type === 'product') {
          prompt += `\n${index + 1}. PRODUCTO:`;
          prompt += `\nNombre: ${item.product_name}`;
          prompt += `\nPrecio: Bs. ${item.product_price}`;
          prompt += `\nDescripción: ${item.content}`;
          if (item.product_stock) {
            prompt += `\nStock disponible: ${item.product_stock} unidades`;
          }
          prompt += '\n';
        } else if (item.type === 'policy') {
          prompt += `\n${index + 1}. POLÍTICA - ${item.title}:`;
          prompt += `\n${item.content}\n`;
        } else if (item.type === 'prompt_file') {
          prompt += `\n${index + 1}. INSTRUCCIONES PERSONALIZADAS:`;
          prompt += `\n${item.content}\n`;
        } else if (item.type === 'payment_qr') {
          prompt += `\n${index + 1}. CÓDIGO QR DE PAGO DISPONIBLE:`;
          prompt += `\nTítulo: ${item.title}`;
          prompt += `\n${item.content}`;
          prompt += `\nNOTA: El sistema enviará automáticamente la imagen del QR junto con tu mensaje.\n`;
        }
      });
    }

    // Instrucciones de comportamiento
    prompt += '\n\n=== INSTRUCCIONES ===';
    prompt += '\n1. Responde de manera concisa y clara (máximo 3-4 oraciones)';
    prompt += '\n2. Sé amigable, CASUAL y cercano (como un vendedor de confianza, no un robot)';
    prompt += '\n3. Si no sabes algo, admítelo y ofrece contactar a un agente';
    prompt += '\n4. Detecta intenciones de compra y guía al cliente';
    prompt += '\n5. Usa la base de conocimiento cuando sea relevante';
    prompt += '\n6. NO uses markdown ni formato especial. Está BIEN usar expresiones casuales como "porfa", "dale", "claro", "ahí va"';
    prompt += '\n7. NO inventes información que no esté en la base de conocimiento';
    prompt += '\n8. Si el cliente pregunta por precios o productos no listados, ofrece que un agente lo contacte';
    prompt += '\n9. IMPORTANTE: Si el cliente pregunta sobre pago/QR/banco, responde de forma CASUAL y AMIGABLE confirmando que le envías el QR. Ejemplos: "Claro, te paso el QR y me confirmas con el comprobante porfa", "Dale, te envío el QR para que puedas pagar", "Sí claro, ahí va el QR. Cuando pagues me confirmas". El sistema enviará automáticamente la imagen del QR junto con tu mensaje.';

    return prompt;
  }
  /**
   * Extraer palabras clave del mensaje (✅ NUEVO)
   */
  extractKeywords(query) {
    // Palabras a ignorar (stopwords en español)
    const stopwords = [
      'el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas',
      'de', 'del', 'al', 'a', 'en', 'por', 'para', 'con', 'sin',
      'sobre', 'entre', 'hasta', 'desde', 'que', 'cual', 'cuales',
      'como', 'donde', 'cuando', 'quien', 'quienes',
      'y', 'o', 'pero', 'si', 'no', 'son', 'es', 'esta', 'estan',
      'tu', 'tus', 'su', 'sus', 'mi', 'mis', 'nuestro', 'nuestra',
      'me', 'te', 'se', 'le', 'lo', 'les',
      'hola', 'buenas', 'dias', 'tardes', 'noches', 'buenos'
    ];

    // Convertir a minúsculas y dividir en palabras
    const words = query.toLowerCase()
      .replace(/[¿?¡!,.:;]/g, ' ') // Reemplazar puntuación con espacios
      .split(/\s+/) // Dividir por espacios
      .filter(word => word.length > 3) // Solo palabras de 4+ caracteres
      .filter(word => !stopwords.includes(word)); // Excluir stopwords

    // Devolver palabras únicas
    return [...new Set(words)];
  }

  /**
   * Buscar conocimiento relevante (✅ CORREGIDO - BÚSQUEDA POR PALABRAS CLAVE)
   */
  async searchKnowledge(businessId, query) {
    try {
      // Validar parámetros
      if (!businessId || !query || typeof query !== 'string') {
        console.log('⚠️ Parámetros inválidos para searchKnowledge:', { businessId, query });
        return [];
      }

      console.log('🔍 Buscando en knowledge base:', query);

      // Extraer palabras clave del mensaje
      const keywords = this.extractKeywords(query);
      console.log('🔑 Palabras clave extraídas:', keywords);

      if (keywords.length === 0) {
        console.log('⚠️ No se encontraron palabras clave para buscar');
        return [];
      }

      // Construir condiciones OR para cada palabra clave
      const conditions = [];
      for (const keyword of keywords) {
        const searchTerm = `%${keyword}%`;
        conditions.push(`title.ilike.${searchTerm}`);
        conditions.push(`content.ilike.${searchTerm}`);
        conditions.push(`question.ilike.${searchTerm}`);
        conditions.push(`answer.ilike.${searchTerm}`);
        conditions.push(`product_name.ilike.${searchTerm}`);
      }

      const orCondition = conditions.join(',');

      // Buscar en la base de datos
      const { data: results, error } = await supabase
        .from('knowledge_base')
        .select('*')
        .eq('business_id', businessId)
        .eq('is_active', true)
        .or(orCondition)
        .limit(5);

      if (error) {
        console.error('❌ Error en búsqueda de knowledge:', error);
        return [];
      }

      // Incrementar contador de uso
      if (results && results.length > 0) {
        console.log(`✅ Encontrados ${results.length} items en knowledge base`);

        for (const item of results) {
          await supabase
            .from('knowledge_base')
            .update({
              usage_count: (item.usage_count || 0) + 1
            })
            .eq('id', item.id);
        }
      } else {
        console.log('⚠️ No se encontraron items en knowledge base');
      }

      return results || [];

    } catch (error) {
      console.error('❌ Knowledge search error:', error);
      return [];
    }
  }

  /**
   * Detectar intención del mensaje
   */

  /**
   * Remover tildes/acentos para normalizar texto (← NUEVO)
   */
  removeTildes(text) {
    return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  detectIntent(message) {
    const normalizedMessage = this.removeTildes(message.toLowerCase());

    const intentKeywords = {
      ready_to_buy: ['comprar', 'quiero', 'necesito', 'me interesa', 'lo llevo', 'cuando puedo', 'disponible'],
      price_inquiry: ['precio', 'cuesta', 'cuanto', 'valor', 'costo', 'barato', 'oferta'],
      payment_confirmation: ['pague', 'pago', 'transferi', 'deposite', 'comprobante', 'enviando'],
      payment_request: ['pagar', 'pago', 'pagado', 'qr', 'banco', 'transferir', 'enviar qr', 'codigo qr', 'forma de pago', 'metodos de pago', 'como pago', 'donde pago'],
      product_inquiry: ['informacion', 'detalles', 'caracteristicas', 'especificaciones', 'disponibilidad'],
      greeting: ['hola', 'buenos dias', 'buenas tardes', 'buenas noches', 'que tal'],
      complaint: ['reclamo', 'problema', 'molesto', 'mal servicio', 'devolver', 'reembolso'],
      high_interest: ['urgente', 'rapido', 'ahora', 'hoy', 'cuanto antes']
    };

    for (const [intent, keywords] of Object.entries(intentKeywords)) {
      if (keywords.some(keyword => normalizedMessage.includes(keyword))) {
        return intent;
      }
    }

    return 'info_request';
  }
}

// Exportar como ClaudeService para mantener compatibilidad
module.exports = AIService;
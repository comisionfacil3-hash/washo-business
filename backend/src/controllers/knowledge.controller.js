// backend/src/controllers/knowledge.controller.js
const { createClient } = require('@supabase/supabase-js');
const { generateEmbedding } = require('../services/embedding.service');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

/**
 * Obtener todos los items de conocimiento del negocio
 * Soporta filtrado por tipo
 */
exports.getKnowledge = async (req, res) => {
  try {
    const businessId = req.user.businessId;
    const { type } = req.query; // 'all', 'faq', 'product', 'policy', 'prompt_file'

    let query = supabase
      .from('knowledge_base')
      .select('*')
      .eq('business_id', businessId)
      .order('created_at', { ascending: false });

    // Filtrar por tipo si no es 'all'
    if (type && type !== 'all') {
      query = query.eq('type', type);
    }

    const { data, error } = await query;

    if (error) throw error;

    res.json({
      success: true,
      data: data || []
    });

  } catch (error) {
    console.error('Error getting knowledge:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener base de conocimiento'
    });
  }
};

/**
 * Crear nuevo item de conocimiento
 * Genera embeddings automáticamente
 */
exports.createKnowledge = async (req, res) => {
  try {
    const businessId = req.user.businessId;
    const {
      type,
      title,
      content,
      // FAQs
      question,
      answer,
      // Productos
      product_name,
      product_price,
      product_image_url,
      product_sku,
      product_stock
    } = req.body;

    // Validar campos requeridos según tipo
    if (!type) {
      return res.status(400).json({
        success: false,
        error: 'El tipo es requerido'
      });
    }

    // Verificar límites del plan
    const { data: business } = await supabase
      .from('businesses')
      .select('plan_type')
      .eq('id', businessId)
      .single();

    const { data: currentItems } = await supabase
      .from('knowledge_base')
      .select('id')
      .eq('business_id', businessId);

    const limits = {
      demo: 20,
      basic: 50,
      pro: 200,
      enterprise: 999999
    };

    const currentCount = currentItems?.length || 0;
    const limit = limits[business?.plan_type] || limits.demo;

    if (currentCount >= limit) {
      return res.status(403).json({
        success: false,
        error: `Has alcanzado el límite de ${limit} items para tu plan ${business?.plan_type}`
      });
    }

    // Validaciones específicas por tipo
    if (type === 'faq') {
      if (!question || !answer) {
        return res.status(400).json({
          success: false,
          error: 'Pregunta y respuesta son requeridas para FAQs'
        });
      }
    }

    if (type === 'product') {
      if (!product_name || product_price === undefined || product_price === null) {
        return res.status(400).json({
          success: false,
          error: 'Nombre y precio son requeridos para productos'
        });
      }
    }

    if (type === 'policy' || type === 'prompt_file') {
      if (!title || !content) {
        return res.status(400).json({
          success: false,
          error: 'Título y contenido son requeridos'
        });
      }
    }

    // ← NUEVO: Validación para QR de pago
    if (type === 'payment_qr') {
      if (!title || !product_image_url) {
        return res.status(400).json({
          success: false,
          error: 'Título e imagen del QR son requeridos'
        });
      }
    }

    // Generar texto para embedding
    let textForEmbedding = '';
    if (type === 'faq') {
      textForEmbedding = `${question} ${answer}`;
    } else if (type === 'product') {
      textForEmbedding = `${product_name} ${content || ''} precio ${product_price}`;
    } else {
      textForEmbedding = `${title} ${content}`;
    }

    // Generar embedding (opcional - puede ser null por ahora)
    let embedding = null;
    try {
      embedding = await generateEmbedding(textForEmbedding);
    } catch (embError) {
      console.error('Error generating embedding:', embError);
      // Continuamos sin embedding por ahora
    }

    // Crear item
    const { data: newItem, error } = await supabase
      .from('knowledge_base')
      .insert({
        business_id: businessId,
        type,
        title,
        content,
        question,
        answer,
        product_name,
        product_price,
        product_image_url,
        product_sku,
        product_stock,
        embedding,
        is_active: true,
        usage_count: 0
      })
      .select()
      .single();

    if (error) throw error;

    res.json({
      success: true,
      data: newItem
    });

  } catch (error) {
    console.error('Error creating knowledge:', error);
    res.status(500).json({
      success: false,
      error: 'Error al crear item de conocimiento'
    });
  }
};

/**
 * Actualizar item de conocimiento
 * Regenera embeddings si cambia el contenido
 */
exports.updateKnowledge = async (req, res) => {
  try {
    const businessId = req.user.businessId;
    const { id } = req.params;
    const {
      title,
      content,
      question,
      answer,
      product_name,
      product_price,
      product_image_url,
      product_sku,
      product_stock,
      is_active
    } = req.body;

    // Verificar que el item pertenece al negocio
    const { data: existing } = await supabase
      .from('knowledge_base')
      .select('*')
      .eq('id', id)
      .eq('business_id', businessId)
      .single();

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: 'Item no encontrado'
      });
    }

    // Generar nuevo embedding si cambió el contenido
    let embedding = existing.embedding;
    
    let textForEmbedding = '';
    if (existing.type === 'faq') {
      textForEmbedding = `${question || existing.question} ${answer || existing.answer}`;
    } else if (existing.type === 'product') {
      textForEmbedding = `${product_name || existing.product_name} ${content || existing.content || ''} precio ${product_price || existing.product_price}`;
    } else {
      textForEmbedding = `${title || existing.title} ${content || existing.content}`;
    }

    // Solo regenerar si cambió el contenido
    if (
      (question && question !== existing.question) ||
      (answer && answer !== existing.answer) ||
      (content && content !== existing.content) ||
      (product_name && product_name !== existing.product_name) ||
      (title && title !== existing.title)
    ) {
      try {
        embedding = await generateEmbedding(textForEmbedding);
      } catch (embError) {
        console.error('Error regenerating embedding:', embError);
      }
    }

    // Actualizar
    const { data: updated, error } = await supabase
      .from('knowledge_base')
      .update({
        title: title !== undefined ? title : existing.title,
        content: content !== undefined ? content : existing.content,
        question: question !== undefined ? question : existing.question,
        answer: answer !== undefined ? answer : existing.answer,
        product_name: product_name !== undefined ? product_name : existing.product_name,
        product_price: product_price !== undefined ? product_price : existing.product_price,
        product_image_url: product_image_url !== undefined ? product_image_url : existing.product_image_url,
        product_sku: product_sku !== undefined ? product_sku : existing.product_sku,
        product_stock: product_stock !== undefined ? product_stock : existing.product_stock,
        is_active: is_active !== undefined ? is_active : existing.is_active,
        embedding,
        updated_at: new Date()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    res.json({
      success: true,
      data: updated
    });

  } catch (error) {
    console.error('Error updating knowledge:', error);
    res.status(500).json({
      success: false,
      error: 'Error al actualizar item de conocimiento'
    });
  }
};

/**
 * Eliminar item de conocimiento
 */
exports.deleteKnowledge = async (req, res) => {
  try {
    const businessId = req.user.businessId;
    const { id } = req.params;

    // Verificar que pertenece al negocio
    const { data: existing } = await supabase
      .from('knowledge_base')
      .select('id')
      .eq('id', id)
      .eq('business_id', businessId)
      .single();

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: 'Item no encontrado'
      });
    }

    const { error } = await supabase
      .from('knowledge_base')
      .delete()
      .eq('id', id);

    if (error) throw error;

    res.json({
      success: true,
      message: 'Item eliminado correctamente'
    });

  } catch (error) {
    console.error('Error deleting knowledge:', error);
    res.status(500).json({
      success: false,
      error: 'Error al eliminar item de conocimiento'
    });
  }
};

/**
 * Buscar en base de conocimiento usando similitud semántica
 * Si no hay embeddings, busca por texto
 */
exports.searchKnowledge = async (req, res) => {
  try {
    const businessId = req.user.businessId;
    const { query, limit = 5 } = req.query;

    if (!query) {
      return res.status(400).json({
        success: false,
        error: 'Query es requerido'
      });
    }

    // Intentar búsqueda semántica con embeddings
    try {
      const queryEmbedding = await generateEmbedding(query);
      
      const { data, error } = await supabase.rpc('match_knowledge', {
        query_embedding: queryEmbedding,
        match_threshold: 0.7,
        match_count: parseInt(limit),
        p_business_id: businessId
      });

      if (!error && data && data.length > 0) {
        return res.json({
          success: true,
          data,
          method: 'semantic'
        });
      }
    } catch (embError) {
      console.error('Semantic search failed, falling back to text search:', embError);
    }

    // Fallback: Búsqueda por texto
    const searchTerm = `%${query.toLowerCase()}%`;
    
    const { data, error } = await supabase
      .from('knowledge_base')
      .select('*')
      .eq('business_id', businessId)
      .eq('is_active', true)
      .or(`title.ilike.${searchTerm},content.ilike.${searchTerm},question.ilike.${searchTerm},answer.ilike.${searchTerm},product_name.ilike.${searchTerm}`)
      .limit(parseInt(limit));

    if (error) throw error;

    res.json({
      success: true,
      data: data || [],
      method: 'text'
    });

  } catch (error) {
    console.error('Error searching knowledge:', error);
    res.status(500).json({
      success: false,
      error: 'Error al buscar en base de conocimiento'
    });
  }
};

/**
 * Obtener estadísticas de la base de conocimiento
 */
exports.getKnowledgeStats = async (req, res) => {
  try {
    const businessId = req.user.businessId;

    const { data: items } = await supabase
      .from('knowledge_base')
      .select('*')
      .eq('business_id', businessId);

    const stats = {
      total: items?.length || 0,
      by_type: {
        faq: items?.filter(i => i.type === 'faq').length || 0,
        product: items?.filter(i => i.type === 'product').length || 0,
        policy: items?.filter(i => i.type === 'policy').length || 0,
        prompt_file: items?.filter(i => i.type === 'prompt_file').length || 0,
        payment_qr: items?.filter(i => i.type === 'payment_qr').length || 0
      },
      active: items?.filter(i => i.is_active).length || 0,
      inactive: items?.filter(i => !i.is_active).length || 0,
      total_usage: items?.reduce((sum, i) => sum + (i.usage_count || 0), 0) || 0,
      most_used: items?.sort((a, b) => (b.usage_count || 0) - (a.usage_count || 0)).slice(0, 5) || []
    };

    res.json({
      success: true,
      data: stats
    });

  } catch (error) {
    console.error('Error getting knowledge stats:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener estadísticas'
    });
  }
};
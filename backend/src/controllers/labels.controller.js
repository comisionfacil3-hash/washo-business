// backend/src/controllers/labels.controller.js
const { supabase } = require('../config/database');

/**
 * Obtener todas las etiquetas del negocio
 */
exports.getLabels = async (req, res) => {
  try {
    const businessId = req.user.businessId;

    const { data: labels, error } = await supabase
      .from('labels')
      .select('*')
      .eq('business_id', businessId)
      .order('priority', { ascending: false });

    if (error) throw error;

    res.json({
      success: true,
      data: labels
    });

  } catch (error) {
    console.error('Error getting labels:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener etiquetas'
    });
  }
};

/**
 * Actualizar una etiqueta (✅ ARREGLADO: Ahora acepta prioridad 1-9)
 */
exports.updateLabel = async (req, res) => {
  try {
    const businessId = req.user.businessId;
    const { labelId } = req.params;
    const { priority, auto_assign_on_keywords, is_active, notify_on_assign } = req.body;

    // ✅ NUEVA VALIDACIÓN: Prioridad entre 1 y 9
    if (priority !== undefined && (priority < 1 || priority > 9)) {
      return res.status(400).json({
        success: false,
        error: 'La prioridad debe ser un número entre 1 y 9'
      });
    }

    // Verificar que la etiqueta pertenece al negocio
    const { data: existingLabel } = await supabase
      .from('labels')
      .select('*')
      .eq('id', labelId)
      .eq('business_id', businessId)
      .single();

    if (!existingLabel) {
      return res.status(404).json({
        success: false,
        error: 'Etiqueta no encontrada'
      });
    }

    // Actualizar solo los campos permitidos
    const updateData = {};
    if (priority !== undefined) updateData.priority = priority;
    if (auto_assign_on_keywords !== undefined) updateData.auto_assign_on_keywords = auto_assign_on_keywords;
    if (is_active !== undefined) updateData.is_active = is_active;
    if (notify_on_assign !== undefined) updateData.notify_on_assign = notify_on_assign;

    const { data: updatedLabel, error } = await supabase
      .from('labels')
      .update(updateData)
      .eq('id', labelId)
      .eq('business_id', businessId)
      .select()
      .single();

    if (error) throw error;

    res.json({
      success: true,
      data: updatedLabel
    });

  } catch (error) {
    console.error('Error updating label:', error);
    res.status(500).json({
      success: false,
      error: 'Error al actualizar etiqueta'
    });
  }
};

/**
 * Obtener configuración de notificaciones
 */
exports.getNotificationSettings = async (req, res) => {
  try {
    const businessId = req.user.businessId;

    const { data: business, error } = await supabase
      .from('businesses')
      .select('notification_whatsapp, notification_labels')
      .eq('id', businessId)
      .single();

    if (error) throw error;

    res.json({
      success: true,
      data: {
        notification_whatsapp: business.notification_whatsapp || '',
        notification_labels: business.notification_labels || []
      }
    });

  } catch (error) {
    console.error('Error getting notification settings:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener configuración'
    });
  }
};

/**
 * Actualizar configuración de notificaciones
 */
exports.updateNotificationSettings = async (req, res) => {
  try {
    const businessId = req.user.businessId;
    const { notification_whatsapp, notification_labels } = req.body;

    // Validar formato del número (debe incluir código de país)
    if (notification_whatsapp && !notification_whatsapp.startsWith('+')) {
      return res.status(400).json({
        success: false,
        error: 'El número debe incluir el código de país (ej: +59179662811)'
      });
    }

    const { error } = await supabase
      .from('businesses')
      .update({
        notification_whatsapp: notification_whatsapp || null,
        notification_labels: notification_labels || []
      })
      .eq('id', businessId);

    if (error) throw error;

    res.json({
      success: true,
      message: 'Configuración actualizada correctamente'
    });

  } catch (error) {
    console.error('Error updating notification settings:', error);
    res.status(500).json({
      success: false,
      error: 'Error al actualizar configuración'
    });
  }
};

/**
 * Obtener estadísticas de uso de etiquetas
 */
exports.getLabelsStats = async (req, res) => {
  try {
    const businessId = req.user.businessId;

    // Query SQL para contar conversaciones por etiqueta
    const { data: stats, error } = await supabase.rpc('get_labels_stats', {
      p_business_id: businessId
    });

    if (error) {
      // Si la función no existe, devolver estadísticas básicas
      console.warn('RPC function get_labels_stats not found, using fallback');
      
      // Fallback: Query manual
      const { data: labels } = await supabase
        .from('labels')
        .select('id')
        .eq('business_id', businessId);

      const statsData = [];
      for (const label of labels || []) {
        const { count } = await supabase
          .from('conversations')
          .select('id', { count: 'exact', head: true })
          .eq('business_id', businessId)
          .contains('assigned_labels', [label.id]);

        statsData.push({
          label_id: label.id,
          conversations_count: count || 0
        });
      }

      return res.json({
        success: true,
        data: statsData
      });
    }

    res.json({
      success: true,
      data: stats
    });

  } catch (error) {
    console.error('Error getting labels stats:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener estadísticas'
    });
  }
};
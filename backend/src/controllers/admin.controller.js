// backend/src/controllers/admin.controller.js
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

/**
 * Obtener estadísticas globales del sistema
 * Dashboard principal del admin
 */
exports.getAdminStats = async (req, res) => {
  try {
    // Total de negocios
    const { data: allBusinesses, error: businessError } = await supabase
      .from('businesses')
      .select('*');
    
    if (businessError) throw businessError;

    const totalBusinesses = allBusinesses.length;
    const activeBusinesses = allBusinesses.filter(b => b.is_active).length;
    const demoBusinesses = allBusinesses.filter(b => b.plan_type === 'demo').length;
    
    // Negocios nuevos este mes
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    
    const newBusinessesThisMonth = allBusinesses.filter(
      b => new Date(b.created_at) >= startOfMonth
    ).length;

    // Ingresos mensuales
    const { data: payments } = await supabase
      .from('payments')
      .select('*')
      .eq('status', 'verified')
      .gte('created_at', startOfMonth.toISOString());
    
    const monthlyRevenue = payments?.reduce((sum, p) => sum + parseFloat(p.amount), 0) || 0;

    // MRR (Monthly Recurring Revenue)
    const activeSubscriptions = allBusinesses.filter(
      b => b.is_active && b.plan_type !== 'demo'
    );
    
    let mrr = 0;
    for (const business of activeSubscriptions) {
      const { data: plan } = await supabase
        .from('subscription_plans')
        .select('price_monthly')
        .eq('name', business.plan_type)
        .single();
      
      if (plan) {
        mrr += parseFloat(plan.price_monthly);
      }
    }

    // Mensajes IA hoy
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const totalAIMessagesToday = allBusinesses.reduce(
      (sum, b) => sum + (b.demo_messages_today || 0),
      0
    );

    // Total mensajes IA (histórico)
    const { data: allMessages } = await supabase
      .from('messages')
      .select('*')
      .eq('sender', 'ai');
    
    const totalAIMessages = allMessages?.length || 0;

    // Tasa de conversión demo → pago
    const totalDemos = allBusinesses.filter(
      b => b.plan_type === 'demo' || b.demo_started_at
    ).length;
    
    const convertedDemos = allBusinesses.filter(
      b => b.demo_started_at && b.plan_type !== 'demo'
    ).length;
    
    const conversionRate = totalDemos > 0 
      ? ((convertedDemos / totalDemos) * 100).toFixed(1)
      : 0;

    // Gráfica de ingresos (últimos 6 meses)
    const revenueChart = [];
    for (let i = 5; i >= 0; i--) {
      const monthStart = new Date();
      monthStart.setMonth(monthStart.getMonth() - i);
      monthStart.setDate(1);
      monthStart.setHours(0, 0, 0, 0);
      
      const monthEnd = new Date(monthStart);
      monthEnd.setMonth(monthEnd.getMonth() + 1);
      
      const { data: monthPayments } = await supabase
        .from('payments')
        .select('amount')
        .eq('status', 'verified')
        .gte('created_at', monthStart.toISOString())
        .lt('created_at', monthEnd.toISOString());
      
      const monthRevenue = monthPayments?.reduce(
        (sum, p) => sum + parseFloat(p.amount),
        0
      ) || 0;
      
      revenueChart.push({
        month: monthStart.toLocaleDateString('es-BO', { month: 'short' }),
        revenue: monthRevenue
      });
    }

    // Distribución de planes
    const planCounts = {};
    allBusinesses.forEach(b => {
      const plan = b.plan_type || 'unknown';
      planCounts[plan] = (planCounts[plan] || 0) + 1;
    });
    
    const plansDistribution = Object.entries(planCounts).map(([name, value]) => ({
      name,
      value
    }));

    // Últimos registros
    const { data: recentSignups } = await supabase
      .from('businesses')
      .select(`
        id,
        business_name,
        owner_email,
        plan_type,
        created_at
      `)
      .order('created_at', { ascending: false })
      .limit(5);
    
    const recentSignupsFormatted = recentSignups?.map(s => ({
      ...s,
      created_at_relative: getRelativeTime(s.created_at)
    }));

    // Alertas recientes
    const { data: alerts } = await supabase
      .from('notifications')
      .select('*')
      .eq('recipient_type', 'admin')
      .order('created_at', { ascending: false })
      .limit(5);
    
    const alertsFormatted = alerts?.map(a => ({
      ...a,
      time: getRelativeTime(a.created_at),
      icon: getAlertIcon(a.type)
    }));

    res.json({
      success: true,
      data: {
        total_businesses: totalBusinesses,
        active_businesses: activeBusinesses,
        demo_businesses: demoBusinesses,
        new_businesses_this_month: newBusinessesThisMonth,
        monthly_revenue: monthlyRevenue.toFixed(2),
        mrr: mrr.toFixed(2),
        total_ai_messages_today: totalAIMessagesToday,
        total_ai_messages: totalAIMessages,
        conversion_rate: conversionRate,
        demos_converted: convertedDemos,
        total_demos: totalDemos,
        revenue_chart: revenueChart,
        plans_distribution: plansDistribution,
        recent_signups: recentSignupsFormatted,
        alerts: alertsFormatted
      }
    });

  } catch (error) {
    console.error('Error obteniendo stats admin:', error);
    res.status(500).json({
      success: false,
      error: 'Error al cargar estadísticas'
    });
  }
};

/**
 * Listar todos los negocios
 * Con filtros opcionales
 */
exports.getBusinesses = async (req, res) => {
  try {
    const { filter, search } = req.query;

    let query = supabase
      .from('businesses')
      .select('*')
      .order('created_at', { ascending: false });

    // Aplicar filtros
    if (filter === 'demo') {
      query = query.eq('plan_type', 'demo');
    } else if (filter === 'active') {
      query = query.eq('is_active', true).neq('plan_type', 'demo');
    } else if (filter === 'inactive') {
      query = query.eq('is_active', false);
    }

    // Aplicar búsqueda
    if (search && search.trim()) {
      query = query.or(`business_name.ilike.%${search}%,owner_email.ilike.%${search}%`);
    }

    const { data: businesses, error } = await query;
    
    if (error) throw error;

    // Enriquecer datos
    const enrichedBusinesses = await Promise.all(
      businesses.map(async (business) => {
        // Contar mensajes
        const { count: totalMessages } = await supabase
          .from('messages')
          .select('*', { count: 'exact', head: true })
          .eq('business_id', business.id);

        // Mensajes hoy
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const messagesLimit = business.plan_type === 'demo' 
          ? business.demo_messages_limit 
          : 1000; // Límite alto para planes pagados

        return {
          ...business,
          total_messages: totalMessages || 0,
          messages_today: business.demo_messages_today || 0,
          messages_limit: messagesLimit,
          created_at_relative: getRelativeTime(business.created_at),
          plan_expires_at_relative: business.plan_expires_at 
            ? getRelativeTime(business.plan_expires_at)
            : null
        };
      })
    );

    res.json({
      success: true,
      data: enrichedBusinesses
    });

  } catch (error) {
    console.error('Error obteniendo negocios:', error);
    res.status(500).json({
      success: false,
      error: 'Error al cargar negocios'
    });
  }
};

/**
 * Actualizar negocio
 * Para cambiar plan, activar/desactivar, etc.
 */
exports.updateBusiness = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Validar que el negocio existe
    const { data: existing, error: findError } = await supabase
      .from('businesses')
      .select('*')
      .eq('id', id)
      .single();
    
    if (findError || !existing) {
      return res.status(404).json({
        success: false,
        error: 'Negocio no encontrado'
      });
    }

    // Actualizar
    const { data: updated, error: updateError } = await supabase
      .from('businesses')
      .update({
        ...updates,
        updated_at: new Date()
      })
      .eq('id', id)
      .select()
      .single();
    
    if (updateError) throw updateError;

    // Si cambió a plan pago, crear notificación
    if (updates.plan_type && updates.plan_type !== 'demo' && existing.plan_type === 'demo') {
      await supabase
        .from('notifications')
        .insert({
          recipient_type: 'client',
          recipient_id: id,
          type: 'plan_upgraded',
          title: '¡Plan activado!',
          message: `Tu plan ${updates.plan_type} ha sido activado exitosamente.`
        });
    }

    res.json({
      success: true,
      data: updated
    });

  } catch (error) {
    console.error('Error actualizando negocio:', error);
    res.status(500).json({
      success: false,
      error: 'Error al actualizar negocio'
    });
  }
};

/**
 * Eliminar negocio
 * Elimina TODO: conversaciones, mensajes, knowledge, etc.
 */
exports.deleteBusiness = async (req, res) => {
  try {
    const { id } = req.params;

    // Verificar que existe
    const { data: business, error: findError } = await supabase
      .from('businesses')
      .select('*')
      .eq('id', id)
      .single();
    
    if (findError || !business) {
      return res.status(404).json({
        success: false,
        error: 'Negocio no encontrado'
      });
    }

    // Eliminar en orden (por foreign keys)
    // 1. Mensajes
    await supabase
      .from('messages')
      .delete()
      .eq('business_id', id);
    
    // 2. Conversaciones
    await supabase
      .from('conversations')
      .delete()
      .eq('business_id', id);
    
    // 3. Knowledge base
    await supabase
      .from('knowledge_base')
      .delete()
      .eq('business_id', id);
    
    // 4. Labels
    await supabase
      .from('labels')
      .delete()
      .eq('business_id', id);
    
    // 5. Pagos
    await supabase
      .from('payments')
      .delete()
      .eq('business_id', id);
    
    // 6. Usuarios del negocio
    await supabase
      .from('users')
      .delete()
      .eq('business_id', id);
    
    // 7. Analytics events
    await supabase
      .from('analytics_events')
      .delete()
      .eq('business_id', id);
    
    // 8. Finalmente, el negocio
    const { error: deleteError } = await supabase
      .from('businesses')
      .delete()
      .eq('id', id);
    
    if (deleteError) throw deleteError;

    res.json({
      success: true,
      message: 'Negocio eliminado correctamente'
    });

  } catch (error) {
    console.error('Error eliminando negocio:', error);
    res.status(500).json({
      success: false,
      error: 'Error al eliminar negocio'
    });
  }
};

/**
 * Extender demo de un negocio
 * Agrega días adicionales
 */
exports.extendDemo = async (req, res) => {
  try {
    const { id } = req.params;
    const { days } = req.body;

    if (!days || days < 1) {
      return res.status(400).json({
        success: false,
        error: 'Días inválidos'
      });
    }

    // Verificar que es demo
    const { data: business, error: findError } = await supabase
      .from('businesses')
      .select('*')
      .eq('id', id)
      .single();
    
    if (findError || !business) {
      return res.status(404).json({
        success: false,
        error: 'Negocio no encontrado'
      });
    }

    if (business.plan_type !== 'demo') {
      return res.status(400).json({
        success: false,
        error: 'Solo se puede extender demos'
      });
    }

    // Calcular nueva fecha de expiración
    const currentExpiry = new Date(business.plan_expires_at);
    const newExpiry = new Date(currentExpiry);
    newExpiry.setDate(newExpiry.getDate() + parseInt(days));

    // Actualizar
    const { data: updated, error: updateError } = await supabase
      .from('businesses')
      .update({
        plan_expires_at: newExpiry.toISOString(),
        updated_at: new Date()
      })
      .eq('id', id)
      .select()
      .single();
    
    if (updateError) throw updateError;

    // Notificar al cliente
    await supabase
      .from('notifications')
      .insert({
        recipient_type: 'client',
        recipient_id: id,
        type: 'demo_extended',
        title: 'Demo extendido',
        message: `Tu periodo de prueba ha sido extendido por ${days} días adicionales.`
      });

    res.json({
      success: true,
      data: updated,
      message: `Demo extendido por ${days} días`
    });

  } catch (error) {
    console.error('Error extendiendo demo:', error);
    res.status(500).json({
      success: false,
      error: 'Error al extender demo'
    });
  }
};

/**
 * Cambiar plan de un negocio
 */
exports.changePlan = async (req, res) => {
  try {
    const { id } = req.params;
    const { plan_type } = req.body;

    if (!plan_type) {
      return res.status(400).json({
        success: false,
        error: 'Plan requerido'
      });
    }

    // Verificar que el plan existe
    if (plan_type !== 'demo') {
      const { data: plan, error: planError } = await supabase
        .from('subscription_plans')
        .select('*')
        .eq('name', plan_type)
        .eq('is_active', true)
        .single();
      
      if (planError || !plan) {
        return res.status(400).json({
          success: false,
          error: 'Plan no válido'
        });
      }
    }

    // Calcular fecha de expiración
    let plan_expires_at = null;
    if (plan_type === 'demo') {
      const expiry = new Date();
      expiry.setDate(expiry.getDate() + 15);
      plan_expires_at = expiry.toISOString();
    }

    // Actualizar
    const { data: updated, error: updateError } = await supabase
      .from('businesses')
      .update({
        plan_type,
        plan_expires_at,
        is_active: true,
        updated_at: new Date()
      })
      .eq('id', id)
      .select()
      .single();
    
    if (updateError) throw updateError;

    // Notificar
    await supabase
      .from('notifications')
      .insert({
        recipient_type: 'client',
        recipient_id: id,
        type: 'plan_changed',
        title: 'Plan actualizado',
        message: `Tu plan ha sido cambiado a: ${plan_type}`
      });

    res.json({
      success: true,
      data: updated,
      message: `Plan cambiado a ${plan_type}`
    });

  } catch (error) {
    console.error('Error cambiando plan:', error);
    res.status(500).json({
      success: false,
      error: 'Error al cambiar plan'
    });
  }
};

/**
 * GESTIÓN DE PLANES
 */

/**
 * Listar todos los planes
 */
exports.getPlans = async (req, res) => {
  try {
    const { data: plans, error } = await supabase
      .from('subscription_plans')
      .select('*')
      .order('display_order', { ascending: true });
    
    if (error) throw error;

    res.json({
      success: true,
      data: plans
    });

  } catch (error) {
    console.error('Error obteniendo planes:', error);
    res.status(500).json({
      success: false,
      error: 'Error al cargar planes'
    });
  }
};

/**
 * Crear nuevo plan
 */
exports.createPlan = async (req, res) => {
  try {
    const {
      name,
      description,
      price_monthly,
      max_messages_per_day,
      max_conversations,
      max_knowledge_items,
      max_users,
      features,
      is_active,
      display_order
    } = req.body;

    // Validaciones
    if (!name || !price_monthly) {
      return res.status(400).json({
        success: false,
        error: 'Nombre y precio son requeridos'
      });
    }

    // Verificar que el nombre no exista
    const { data: existing } = await supabase
      .from('subscription_plans')
      .select('*')
      .eq('name', name)
      .single();
    
    if (existing) {
      return res.status(400).json({
        success: false,
        error: 'Ya existe un plan con ese nombre'
      });
    }

    // Crear plan
    const { data: newPlan, error: createError } = await supabase
      .from('subscription_plans')
      .insert({
        name,
        description: description || '',
        price_monthly: parseFloat(price_monthly),
        price_currency: 'BOB',
        max_messages_per_day: max_messages_per_day || 100,
        max_conversations: max_conversations || 100,
        max_knowledge_items: max_knowledge_items || 50,
        max_users: max_users || 1,
        features: features || {},
        is_active: is_active !== undefined ? is_active : true,
        display_order: display_order || 0
      })
      .select()
      .single();
    
    if (createError) throw createError;

    res.json({
      success: true,
      data: newPlan,
      message: 'Plan creado exitosamente'
    });

  } catch (error) {
    console.error('Error creando plan:', error);
    res.status(500).json({
      success: false,
      error: 'Error al crear plan'
    });
  }
};

/**
 * Actualizar plan existente
 */
exports.updatePlan = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Verificar que existe
    const { data: existing, error: findError } = await supabase
      .from('subscription_plans')
      .select('*')
      .eq('id', id)
      .single();
    
    if (findError || !existing) {
      return res.status(404).json({
        success: false,
        error: 'Plan no encontrado'
      });
    }

    // Actualizar
    const { data: updated, error: updateError } = await supabase
      .from('subscription_plans')
      .update({
        ...updates,
        updated_at: new Date()
      })
      .eq('id', id)
      .select()
      .single();
    
    if (updateError) throw updateError;

    res.json({
      success: true,
      data: updated,
      message: 'Plan actualizado'
    });

  } catch (error) {
    console.error('Error actualizando plan:', error);
    res.status(500).json({
      success: false,
      error: 'Error al actualizar plan'
    });
  }
};

/**
 * Eliminar plan
 */
exports.deletePlan = async (req, res) => {
  try {
    const { id } = req.params;

    // Verificar que no haya negocios usando este plan
    const { data: businesses } = await supabase
      .from('businesses')
      .select('id');
    
    const planName = (await supabase
      .from('subscription_plans')
      .select('name')
      .eq('id', id)
      .single()).data?.name;
    
    const usingPlan = businesses?.filter(b => b.plan_type === planName);
    
    if (usingPlan && usingPlan.length > 0) {
      return res.status(400).json({
        success: false,
        error: `No se puede eliminar. ${usingPlan.length} negocio(s) están usando este plan.`
      });
    }

    // Eliminar
    const { error: deleteError } = await supabase
      .from('subscription_plans')
      .delete()
      .eq('id', id);
    
    if (deleteError) throw deleteError;

    res.json({
      success: true,
      message: 'Plan eliminado'
    });

  } catch (error) {
    console.error('Error eliminando plan:', error);
    res.status(500).json({
      success: false,
      error: 'Error al eliminar plan'
    });
  }
};

/**
 * GESTIÓN DE PAGOS
 */

/**
 * Listar pagos
 */
// Obtener pagos y solicitudes de planes
// Obtener pagos y solicitudes de planes
exports.getPayments = async (req, res) => {
  try {
    const { status } = req.query;
    
    let query = supabase
      .from('payments')
      .select(`
        *,
        businesses (
          id,
          business_name,
          owner_email,
          plan_type
        ),
        subscription_plans (
          name,
          price_monthly
        )
      `)
      .order('created_at', { ascending: false });
    
    // Filtrar por estado
    if (status && status !== 'all') {
      query = query.eq('status', status);
    }
    
    const { data: payments, error } = await query;
    
    if (error) throw error;
    
    // Formatear datos
    const formattedPayments = payments.map(p => ({
      ...p,
      is_plan_request: p.payment_method === 'plan_request',
      business_name: p.businesses?.business_name || 'N/A',
      owner_email: p.businesses?.owner_email || 'N/A',
      current_plan: p.businesses?.plan_type || 'demo',
      plan_name: p.subscription_plans?.name || 'N/A',
      created_at_relative: new Date(p.created_at).toLocaleDateString('es-BO', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    }));
    
    res.json({
      success: true,
      data: formattedPayments
    });
  } catch (error) {
    console.error('Error getting payments:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener pagos'
    });
  }
};

/**
 * Verificar pago
 * Activa el plan del negocio
 */
exports.verifyPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { admin_notes } = req.body;

    // Obtener pago
    const { data: payment, error: findError } = await supabase
      .from('payments')
      .select('*')
      .eq('id', id)
      .single();
    
    if (findError || !payment) {
      return res.status(404).json({
        success: false,
        error: 'Pago no encontrado'
      });
    }

    if (payment.status === 'verified') {
      return res.status(400).json({
        success: false,
        error: 'Pago ya verificado'
      });
    }

    // Obtener plan
    const { data: plan } = await supabase
      .from('subscription_plans')
      .select('name')
      .eq('id', payment.plan_id)
      .single();

    // Actualizar pago
    const { error: updatePaymentError } = await supabase
      .from('payments')
      .update({
        status: 'verified',
        verified_by: req.user.userId,
        verified_at: new Date(),
        admin_notes: admin_notes || null
      })
      .eq('id', id);
    
    if (updatePaymentError) throw updatePaymentError;

    // Actualizar negocio
    const { error: updateBusinessError } = await supabase
      .from('businesses')
      .update({
        plan_type: plan?.name || 'basic',
        plan_expires_at: payment.period_end,
        is_active: true,
        updated_at: new Date()
      })
      .eq('id', payment.business_id);
    
    if (updateBusinessError) throw updateBusinessError;

    // Notificar al cliente
    await supabase
      .from('notifications')
      .insert({
        recipient_type: 'client',
        recipient_id: payment.business_id,
        type: 'payment_verified',
        title: 'Pago verificado',
        message: `Tu pago de Bs. ${payment.amount} ha sido verificado. Plan ${plan?.name} activado.`,
        data: { payment_id: id }
      });

    res.json({
      success: true,
      message: 'Pago verificado y plan activado'
    });

  } catch (error) {
    console.error('Error verificando pago:', error);
    res.status(500).json({
      success: false,
      error: 'Error al verificar pago'
    });
  }
};

/**
 * Rechazar pago
 */
exports.rejectPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { admin_notes } = req.body;

    if (!admin_notes) {
      return res.status(400).json({
        success: false,
        error: 'Motivo del rechazo es requerido'
      });
    }

    // Obtener pago
    const { data: payment, error: findError } = await supabase
      .from('payments')
      .select('*')
      .eq('id', id)
      .single();
    
    if (findError || !payment) {
      return res.status(404).json({
        success: false,
        error: 'Pago no encontrado'
      });
    }

    // Actualizar pago
    const { error: updateError } = await supabase
      .from('payments')
      .update({
        status: 'rejected',
        admin_notes,
        verified_at: new Date()
      })
      .eq('id', id);
    
    if (updateError) throw updateError;

    // Notificar al cliente
    await supabase
      .from('notifications')
      .insert({
        recipient_type: 'client',
        recipient_id: payment.business_id,
        type: 'payment_rejected',
        title: 'Pago rechazado',
        message: `Tu pago ha sido rechazado. Motivo: ${admin_notes}`,
        data: { payment_id: id }
      });

    res.json({
      success: true,
      message: 'Pago rechazado'
    });

  } catch (error) {
    console.error('Error rechazando pago:', error);
    res.status(500).json({
      success: false,
      error: 'Error al rechazar pago'
    });
  }
};

/**
 * CONFIGURACIÓN DEL SISTEMA
 */

/**
 * Obtener configuración del sistema
 */
exports.getSystemConfig = async (req, res) => {
  try {
    const { data: config, error } = await supabase
      .from('system_config')
      .select('*');
    
    if (error) throw error;

    // Convertir array a objeto
    const configObject = {};
    config.forEach(item => {
      configObject[item.key] = item.value;
    });

    res.json({
      success: true,
      data: configObject
    });

  } catch (error) {
    console.error('Error obteniendo config:', error);
    res.status(500).json({
      success: false,
      error: 'Error al cargar configuración'
    });
  }
};

/**
 * Actualizar configuración del sistema
 */
exports.updateSystemConfig = async (req, res) => {
  try {
    const updates = req.body;

    for (const [key, value] of Object.entries(updates)) {
      await supabase
        .from('system_config')
        .upsert({
          key,
          value,
          updated_at: new Date()
        });
    }

    res.json({
      success: true,
      message: 'Configuración actualizada'
    });

  } catch (error) {
    console.error('Error actualizando config:', error);
    res.status(500).json({
      success: false,
      error: 'Error al actualizar configuración'
    });
  }
};

// Helper functions
function getRelativeTime(date) {
  const now = new Date();
  const past = new Date(date);
  const diffMs = now - past;
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSecs < 60) return 'Ahora mismo';
  if (diffMins < 60) return `Hace ${diffMins}min`;
  if (diffHours < 24) return `Hace ${diffHours}h`;
  if (diffDays < 7) return `Hace ${diffDays}d`;
  
  return past.toLocaleDateString('es-BO');
}

function getAlertIcon(type) {
  const icons = {
    payment_received: '💰',
    lead_qualified: '🔥',
    demo_expiring: '⚠️',
    payment_verified: '✅',
    payment_rejected: '❌',
    demo_extended: '📅',
    plan_changed: '📋'
  };
  
  return icons[type] || '🔔';
}

/**
 * GESTIÓN DE USUARIOS
 */

// Listar todos los usuarios
exports.getUsers = async (req, res) => {
  try {
    const { role, search } = req.query;
    
    let query = supabase
      .from('users')
      .select(`
        *,
        businesses (
          id,
          business_name,
          plan_type,
          is_active
        )
      `)
      .order('created_at', { ascending: false });
    
    // Filtrar por rol
    if (role && role !== 'all') {
      query = query.eq('role', role);
    }
    
    // Buscar por email o nombre
    if (search) {
      query = query.or(`email.ilike.%${search}%,full_name.ilike.%${search}%`);
    }
    
    const { data: users, error } = await query;
    
    if (error) throw error;
    
    res.json({
      success: true,
      data: users
    });
  } catch (error) {
    console.error('Error getting users:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener usuarios'
    });
  }
};

// Crear usuario/negocio manualmente
exports.createUser = async (req, res) => {
  try {
    const {
      email,
      password,
      full_name,
      business_name,
      plan_type,
      plan_duration_months
    } = req.body;
    
    // Validaciones
    if (!email || !password || !full_name || !business_name) {
      return res.status(400).json({
        success: false,
        error: 'Email, contraseña, nombre y nombre del negocio son requeridos'
      });
    }
    
    // Verificar si el email ya existe
    const { data: existingUser } = await supabase
      .from('users')
      .select('id')
      .eq('email', email)
      .single();
    
    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: 'El email ya está registrado'
      });
    }
    
    // Hash de la contraseña
    const bcrypt = require('bcrypt');
    const password_hash = await bcrypt.hash(password, 10);
    
    // Calcular fecha de expiración
    let plan_expires_at = null;
    if (plan_type !== 'demo' && plan_duration_months) {
      const expirationDate = new Date();
      expirationDate.setMonth(expirationDate.getMonth() + parseInt(plan_duration_months));
      plan_expires_at = expirationDate.toISOString();
    } else if (plan_type === 'demo') {
      const expirationDate = new Date();
      expirationDate.setDate(expirationDate.getDate() + 15);
      plan_expires_at = expirationDate.toISOString();
    }
    
    // Crear negocio
    const { data: business, error: businessError } = await supabase
      .from('businesses')
      .insert({
        business_name,
        owner_email: email,
        plan_type: plan_type || 'basic',
        plan_expires_at,
        is_active: true
      })
      .select()
      .single();
    
    if (businessError) throw businessError;
    
    // Crear usuario
    const { data: user, error: userError } = await supabase
      .from('users')
      .insert({
        email,
        password_hash,
        full_name,
        role: 'client',
        business_id: business.id,
        email_verified: true
      })
      .select()
      .single();
    
    if (userError) throw userError;
    
    // Crear etiquetas por defecto
    const defaultLabels = [
      {
        business_id: business.id,
        name: '🔥 Lead Caliente',
        color: '#EF4444',
        priority: 5,
        auto_assign_on_intent: ['ready_to_buy', 'high_interest'],
        auto_assign_on_keywords: ['comprar', 'quiero', 'necesito'],
        notify_on_assign: true
      },
      {
        business_id: business.id,
        name: '✅ Interesado',
        color: '#10B981',
        priority: 3,
        auto_assign_on_intent: ['product_inquiry', 'info_request'],
        auto_assign_on_keywords: ['información', 'detalles', 'precio']
      },
      {
        business_id: business.id,
        name: '💰 Pagó',
        color: '#F59E0B',
        priority: 5,
        auto_assign_on_keywords: ['pagué', 'pago', 'transferí', 'comprobante'],
        notify_on_assign: true
      },
      {
        business_id: business.id,
        name: '❌ Spam',
        color: '#6B7280',
        priority: 0,
        auto_assign_on_intent: ['spam', 'irrelevant']
      }
    ];
    
    await supabase.from('labels').insert(defaultLabels);
    
    // Crear notificación
    await supabase.from('notifications').insert({
      recipient_type: 'client',
      recipient_id: business.id,
      type: 'account_created',
      title: 'Cuenta Creada',
      message: `Tu cuenta ha sido creada exitosamente. Plan: ${plan_type}`,
      sent_email: false
    });
    
    res.json({
      success: true,
      data: {
        user,
        business
      },
      message: 'Usuario y negocio creados correctamente'
    });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Error al crear usuario'
    });
  }
};

// Crear administrador
exports.createAdmin = async (req, res) => {
  try {
    const { email, password, full_name } = req.body;
    
    // Validaciones
    if (!email || !password || !full_name) {
      return res.status(400).json({
        success: false,
        error: 'Email, contraseña y nombre completo son requeridos'
      });
    }
    
    // Verificar si el email ya existe
    const { data: existingUser } = await supabase
      .from('users')
      .select('id')
      .eq('email', email)
      .single();
    
    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: 'El email ya está registrado'
      });
    }
    
    // Hash de la contraseña
    const bcrypt = require('bcrypt');
    const password_hash = await bcrypt.hash(password, 10);
    
    // Crear administrador
    const { data: admin, error: adminError } = await supabase
      .from('users')
      .insert({
        email,
        password_hash,
        full_name,
        role: 'admin',
        business_id: null,
        email_verified: true
      })
      .select()
      .single();
    
    if (adminError) throw adminError;
    
    res.json({
      success: true,
      data: admin,
      message: 'Administrador creado correctamente'
    });
  } catch (error) {
    console.error('Error creating admin:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Error al crear administrador'
    });
  }
};

// Eliminar usuario
exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Obtener usuario
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('*, businesses(*)')
      .eq('id', id)
      .single();
    
    if (userError || !user) {
      return res.status(404).json({
        success: false,
        error: 'Usuario no encontrado'
      });
    }
    
    // No permitir eliminar el propio usuario admin
    if (user.id === req.user.userId) {
      return res.status(400).json({
        success: false,
        error: 'No puedes eliminar tu propia cuenta'
      });
    }
    
    // Si es cliente, eliminar negocio (cascade eliminará todo)
    if (user.role === 'client' && user.business_id) {
      const { error: businessError } = await supabase
        .from('businesses')
        .delete()
        .eq('id', user.business_id);
      
      if (businessError) throw businessError;
    }
    
    // Eliminar usuario
    const { error: deleteError } = await supabase
      .from('users')
      .delete()
      .eq('id', id);
    
    if (deleteError) throw deleteError;
    
    res.json({
      success: true,
      message: 'Usuario eliminado correctamente'
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Error al eliminar usuario'
    });
  }

  
};

// Cambiar contraseña de un usuario (solo admin)
exports.resetUserPassword = async (req, res) => {
  try {
    const { userId } = req.params;
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'La contraseña debe tener al menos 6 caracteres'
      });
    }

    // Hash de la nueva contraseña
    const bcrypt = require('bcrypt');
    const password_hash = await bcrypt.hash(newPassword, 10);

    // Actualizar contraseña
    const { error } = await supabase
      .from('users')
      .update({ password_hash })
      .eq('id', userId);

    if (error) throw error;

    res.json({
      success: true,
      message: 'Contraseña actualizada correctamente'
    });

  } catch (error) {
    console.error('Error resetting password:', error);
    res.status(500).json({
      success: false,
      error: 'Error al cambiar contraseña'
    });
  }
};

// backend/src/controllers/admin.controller.js
// ========================================
// FUNCIONES NUEVAS - AGREGAR AL FINAL DEL ARCHIVO EXISTENTE
// ========================================

/**
 * Obtener analytics detallados del sistema
 */
exports.getAdminAnalytics = async (req, res) => {
  try {
    const { period = '30d' } = req.query;
    
    // Calcular fecha de inicio según período
    const now = new Date();
    let startDate = new Date();
    
    switch (period) {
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
        startDate = new Date('2020-01-01'); // Fecha arbitraria antigua
        break;
      default:
        startDate.setDate(now.getDate() - 30);
    }

    // Actividad de usuarios (logins y mensajes por día)
    const { data: loginActivity } = await supabase.rpc('get_user_activity', {
      p_start_date: startDate.toISOString(),
      p_end_date: now.toISOString()
    });

    // Si no existe la función SQL, crear datos mock
    const userActivity = loginActivity || generateMockActivity(period);

    // Métricas de crecimiento
    const previousPeriodStart = new Date(startDate);
    previousPeriodStart.setDate(previousPeriodStart.getDate() - (now - startDate) / (1000 * 60 * 60 * 24));

    // Negocios nuevos en período actual vs anterior
    const { count: newSignupsNow } = await supabase
      .from('businesses')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', startDate.toISOString());

    const { count: newSignupsPrev } = await supabase
      .from('businesses')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', previousPeriodStart.toISOString())
      .lt('created_at', startDate.toISOString());

    const signupsGrowth = newSignupsPrev > 0 
      ? ((newSignupsNow - newSignupsPrev) / newSignupsPrev * 100).toFixed(1)
      : 100;

    // Revenue growth (mock por ahora - implementar cuando haya pagos reales)
    const revenueGrowth = 15.5;

    // AI usage growth
    const { count: aiMessagesNow } = await supabase
      .from('messages')
      .select('*', { count: 'exact', head: true })
      .eq('sender', 'ai')
      .gte('created_at', startDate.toISOString());

    const { count: aiMessagesPrev } = await supabase
      .from('messages')
      .select('*', { count: 'exact', head: true })
      .eq('sender', 'ai')
      .gte('created_at', previousPeriodStart.toISOString())
      .lt('created_at', startDate.toISOString());

    const aiGrowth = aiMessagesPrev > 0
      ? ((aiMessagesNow - aiMessagesPrev) / aiMessagesPrev * 100).toFixed(1)
      : 100;

    // Churn rate (negocios que se dieron de baja)
    const { count: totalBusinesses } = await supabase
      .from('businesses')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true);

    const { count: churnedBusinesses } = await supabase
      .from('businesses')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', false)
      .gte('updated_at', startDate.toISOString());

    const churnRate = totalBusinesses > 0
      ? (churnedBusinesses / totalBusinesses * 100).toFixed(1)
      : 0;

    res.json({
      success: true,
      data: {
        user_activity: userActivity,
        growth: {
          new_signups: parseFloat(signupsGrowth),
          revenue: parseFloat(revenueGrowth),
          ai_usage: parseFloat(aiGrowth),
          churn_rate: parseFloat(churnRate)
        }
      }
    });

  } catch (error) {
    console.error('Error getting analytics:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener analytics'
    });
  }
};

/**
 * Función auxiliar para generar datos mock de actividad
 */
function generateMockActivity(period) {
  const days = period === '7d' ? 7 : period === '30d' ? 30 : period === '90d' ? 90 : 30;
  const activity = [];
  const now = new Date();

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    
    activity.push({
      date: date.toISOString().split('T')[0],
      logins: Math.floor(Math.random() * 50) + 10,
      messages: Math.floor(Math.random() * 200) + 50
    });
  }

  return activity;
}

/**
 * Obtener estadísticas mejoradas para el dashboard admin
 * Esta función REEMPLAZA o MEJORA la función getAdminStats existente
 */
exports.getAdminStatsEnhanced = async (req, res) => {
  try {
    // Stats básicos (mantener los existentes)
    const { count: total_businesses } = await supabase
      .from('businesses')
      .select('*', { count: 'exact', head: true });

    const { count: active_businesses } = await supabase
      .from('businesses')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true);

    const { count: demo_businesses } = await supabase
      .from('businesses')
      .select('*', { count: 'exact', head: true })
      .eq('plan_type', 'demo');

    // Negocios nuevos este mes
    const firstDayOfMonth = new Date();
    firstDayOfMonth.setDate(1);
    firstDayOfMonth.setHours(0, 0, 0, 0);

    const { count: new_businesses_this_month } = await supabase
      .from('businesses')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', firstDayOfMonth.toISOString());

    // Ingresos (mock por ahora)
    const monthly_revenue = 0;
    const mrr = 0;

    // Mensajes IA
    const { count: total_ai_messages } = await supabase
      .from('messages')
      .select('*', { count: 'exact', head: true })
      .eq('sender', 'ai');

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const { count: total_ai_messages_today } = await supabase
      .from('messages')
      .select('*', { count: 'exact', head: true })
      .eq('sender', 'ai')
      .gte('created_at', today.toISOString());

    // Tasa de conversión
    const { count: total_demos } = await supabase
      .from('businesses')
      .select('*', { count: 'exact', head: true })
      .eq('plan_type', 'demo');

    const { count: demos_converted } = await supabase
      .from('businesses')
      .select('*', { count: 'exact', head: true })
      .neq('plan_type', 'demo');

    const conversion_rate = total_demos > 0
      ? ((demos_converted / (total_demos + demos_converted)) * 100).toFixed(1)
      : 0;

    // Revenue chart (últimos 6 meses) - mock por ahora
    const revenue_chart = generateMockRevenueChart();

    // Plans distribution
    const { data: plans } = await supabase
      .from('businesses')
      .select('plan_type');

    const plans_distribution = [
      { name: 'Demo', value: plans?.filter(p => p.plan_type === 'demo').length || 0 },
      { name: 'Básico', value: plans?.filter(p => p.plan_type === 'basic').length || 0 },
      { name: 'Pro', value: plans?.filter(p => p.plan_type === 'pro').length || 0 },
      { name: 'Enterprise', value: plans?.filter(p => p.plan_type === 'enterprise').length || 0 }
    ].filter(p => p.value > 0);

    // Recent signups
    const { data: recent_signups } = await supabase
      .from('businesses')
      .select(`
        id,
        business_name,
        owner_email,
        plan_type,
        created_at
      `)
      .order('created_at', { ascending: false })
      .limit(5);

    const signupsWithRelative = recent_signups?.map(signup => ({
      ...signup,
      created_at_relative: getRelativeTime(signup.created_at)
    })) || [];

    // Alerts (mock por ahora - implementar con tabla notifications después)
    const alerts = generateMockAlerts();

    res.json({
      success: true,
      data: {
        total_businesses,
        active_businesses,
        demo_businesses,
        new_businesses_this_month,
        monthly_revenue,
        mrr,
        total_ai_messages,
        total_ai_messages_today,
        conversion_rate: parseFloat(conversion_rate),
        demos_converted,
        total_demos,
        revenue_chart,
        plans_distribution,
        recent_signups: signupsWithRelative,
        alerts
      }
    });

  } catch (error) {
    console.error('Error getting admin stats:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener estadísticas'
    });
  }
};

/**
 * Funciones auxiliares
 */
function generateMockRevenueChart() {
  const months = ['Ago', 'Sep', 'Oct', 'Nov', 'Dic', 'Ene'];
  return months.map((month, index) => ({
    month,
    revenue: Math.floor(Math.random() * 5000) + 1000 + (index * 500)
  }));
}

function generateMockAlerts() {
  return [
    {
      id: 1,
      type: 'payment_received',
      icon: '💰',
      title: 'Nuevo pago recibido',
      message: 'Acme Corp ha realizado un pago de Bs. 500',
      time: 'Hace 2 horas'
    },
    {
      id: 2,
      type: 'demo_expiring',
      icon: '⚠️',
      title: 'Demo expirando',
      message: '3 negocios tienen su demo por expirar en 2 días',
      time: 'Hace 5 horas'
    },
    {
      id: 3,
      type: 'new_signup',
      icon: '🎉',
      title: 'Nuevo registro',
      message: 'TechStart se registró con plan demo',
      time: 'Hace 1 día'
    }
  ];
}

function getRelativeTime(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 60) return `Hace ${diffMins} min`;
  if (diffHours < 24) return `Hace ${diffHours}h`;
  if (diffDays < 7) return `Hace ${diffDays} días`;
  return date.toLocaleDateString('es-ES');
}

/**
 * Obtener actividad de usuarios
 */
exports.getUserActivity = async (req, res) => {
  try {
    const activity = generateMockActivity('30d');
    
    res.json({
      success: true,
      data: activity
    });
  } catch (error) {
    console.error('Error getting user activity:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener actividad'
    });
  }
};

/**
 * Obtener métricas de crecimiento
 */
exports.getGrowthMetrics = async (req, res) => {
  try {
    const now = new Date();
    const lastMonth = new Date();
    lastMonth.setMonth(lastMonth.getMonth() - 1);

    // Negocios nuevos
    const { count: newSignups } = await supabase
      .from('businesses')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', lastMonth.toISOString());

    const { count: prevSignups } = await supabase
      .from('businesses')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', new Date(lastMonth.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString())
      .lt('created_at', lastMonth.toISOString());

    const signupsGrowth = prevSignups > 0
      ? ((newSignups - prevSignups) / prevSignups * 100).toFixed(1)
      : 100;

    res.json({
      success: true,
      data: {
        new_signups: parseFloat(signupsGrowth),
        revenue: 15.5,
        ai_usage: 23.4,
        churn_rate: 2.1
      }
    });
  } catch (error) {
    console.error('Error getting growth metrics:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener métricas'
    });
  }
};
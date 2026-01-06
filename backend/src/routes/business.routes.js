// backend/src/routes/business.routes.js
const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middlewares/auth.middleware');
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

// GET /api/business/plans - Obtener planes públicos (sin auth)
router.get('/plans', async (req, res) => {
  try {
    const { data: plans, error } = await supabase
      .from('subscription_plans')
      .select('*')
      .eq('is_active', true)
      .order('display_order', { ascending: true });
    
    if (error) throw error;
    
    res.json({
      success: true,
      data: plans
    });
  } catch (error) {
    console.error('Error getting public plans:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener planes'
    });
  }
});

// POST /api/business/request-plan - Solicitar cambio de plan (requiere auth)
router.post('/request-plan', authenticateToken, async (req, res) => {
  try {
    const { plan_id, duration_months, customer_whatsapp } = req.body;
    const businessId = req.user.businessId;

    // Validar WhatsApp
    if (!customer_whatsapp) {
      return res.status(400).json({
        success: false,
        error: 'El número de WhatsApp es requerido'
      });
    }

    // Obtener info del plan
    const { data: plan, error: planError } = await supabase
      .from('subscription_plans')
      .select('*')
      .eq('id', plan_id)
      .single();

    if (planError || !plan) {
      return res.status(404).json({
        success: false,
        error: 'Plan no encontrado'
      });
    }

    // Obtener info del negocio
    const { data: business, error: businessError } = await supabase
      .from('businesses')
      .select('*')
      .eq('id', businessId)
      .single();

    if (businessError || !business) {
      return res.status(404).json({
        success: false,
        error: 'Negocio no encontrado'
      });
    }

    // Calcular monto total
    const amount = plan.price_monthly * (duration_months || 1);

    // Crear solicitud en tabla payments
    const { data: payment, error: paymentError } = await supabase
      .from('payments')
      .insert({
        business_id: businessId,
        plan_id: plan_id,
        amount: amount,
        currency: 'BOB',
        status: 'pending',
        payment_method: 'plan_request',
        period_start: new Date(),
        period_end: new Date(Date.now() + (duration_months || 1) * 30 * 24 * 60 * 60 * 1000),
        admin_notes: `Solicitud plan ${plan.name} - ${duration_months || 1} mes(es) - WhatsApp: ${customer_whatsapp}`
      })
      .select()
      .single();

    if (paymentError) throw paymentError;

    // Crear notificación para admin
    await supabase.from('notifications').insert({
      recipient_type: 'admin',
      type: 'plan_request',
      title: 'Nueva Solicitud de Plan',
      message: `${business.business_name} solicita plan ${plan.name} - WhatsApp: ${customer_whatsapp}`,
      data: {
        business_id: businessId,
        payment_id: payment.id,
        plan_name: plan.name,
        customer_whatsapp: customer_whatsapp
      }
    });

    res.json({
      success: true,
      data: payment,
      message: 'Solicitud enviada correctamente'
    });

  } catch (error) {
    console.error('Error requesting plan:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Error al solicitar plan'
    });
  }
});

module.exports = router;
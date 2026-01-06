// backend/src/controllers/auth.controller.js
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { supabase } = require('../config/database');

/**
 * Registro con email y contraseña
 */
exports.register = async (req, res) => {
  try {
    const { email, password, full_name, business_name } = req.body;

    // Validar datos requeridos
    if (!email || !password || !full_name) {
      return res.status(400).json({ 
        error: 'Email, contraseña y nombre completo son requeridos' 
      });
    }

    // Validar formato de email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Email inválido' });
    }

    // Validar longitud de contraseña
    if (password.length < 6) {
      return res.status(400).json({ 
        error: 'La contraseña debe tener al menos 6 caracteres' 
      });
    }

    // Verificar si el usuario ya existe
    const { data: existingUser } = await supabase
      .from('users')
      .select('id')
      .eq('email', email)
      .single();

    if (existingUser) {
      return res.status(400).json({ error: 'Este email ya está registrado' });
    }

    // Encriptar contraseña
    const password_hash = await bcrypt.hash(password, 10);

    // Crear negocio primero
    const { data: business, error: businessError } = await supabase
      .from('businesses')
      .insert({
        business_name: business_name || full_name,
        owner_email: email,
        plan_type: 'demo',
        plan_expires_at: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000), // +15 días
        demo_started_at: new Date()
      })
      .select()
      .single();

    if (businessError) {
      console.error('Error creando negocio:', businessError);
      throw businessError;
    }

    // Crear usuario
    const { data: user, error: userError } = await supabase
      .from('users')
      .insert({
        email,
        password_hash,
        full_name,
        role: 'client',
        business_id: business.id,
        email_verified: false
      })
      .select()
      .single();

    if (userError) {
      // Si falla crear usuario, eliminar el negocio
      await supabase
        .from('businesses')
        .delete()
        .eq('id', business.id);
      
      console.error('Error creando usuario:', userError);
      throw userError;
    }

    // Crear etiquetas por defecto
    await createDefaultLabels(business.id);

    // Generar token JWT
    const token = jwt.sign(
      { 
        userId: user.id, 
        businessId: business.id, 
        role: user.role 
      },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    // Responder con token y datos del usuario
    res.status(201).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
        businessId: business.id,
        businessName: business.business_name,
        planType: business.plan_type,
        planExpiresAt: business.plan_expires_at,
        avatarUrl: user.avatar_url
      }
    });

  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ 
      error: 'Error al registrar usuario. Por favor intenta nuevamente.' 
    });
  }
};

/**
 * Login con email y contraseña
 */
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validar datos requeridos
    if (!email || !password) {
      return res.status(400).json({ 
        error: 'Email y contraseña son requeridos' 
      });
    }

    // Buscar usuario con su negocio
    const { data: user, error } = await supabase
      .from('users')
      .select(`
        *,
        businesses (*)
      `)
      .eq('email', email)
      .single();

    if (error || !user) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    // Verificar contraseña
    if (!user.password_hash) {
      return res.status(401).json({ 
        error: 'Este usuario se registró con Google. Por favor usa "Continuar con Google"' 
      });
    }

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    // Verificar si el negocio está activo
    if (!user.businesses?.is_active) {
      return res.status(403).json({ 
        error: 'Tu cuenta ha sido desactivada. Contacta al administrador.' 
      });
    }

    // Verificar si el demo expiró
    if (user.businesses?.plan_type === 'demo' && 
        new Date(user.businesses.plan_expires_at) < new Date()) {
      return res.status(403).json({ 
        error: 'Tu periodo de prueba ha finalizado. Contacta al administrador para activar tu cuenta.' 
      });
    }

    // Actualizar último login
    await supabase
      .from('users')
      .update({ last_login_at: new Date() })
      .eq('id', user.id);

    // Generar token JWT
    const token = jwt.sign(
      { 
        userId: user.id, 
        businessId: user.business_id, 
        role: user.role 
      },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    // Responder con token y datos del usuario
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
        businessId: user.business_id,
        businessName: user.businesses?.business_name,
        planType: user.businesses?.plan_type,
        planExpiresAt: user.businesses?.plan_expires_at,
        isWhatsAppConnected: user.businesses?.is_whatsapp_connected,
        whatsappNumber: user.businesses?.whatsapp_number,
        demoMessagesToday: user.businesses?.demo_messages_today,
        demoMessagesLimit: user.businesses?.demo_messages_limit,
        avatarUrl: user.avatar_url
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      error: 'Error al iniciar sesión. Por favor intenta nuevamente.' 
    });
  }
};

/**
 * Obtener usuario actual (verificar token)
 */
exports.me = async (req, res) => {
  try {
    // El middleware auth ya verificó el token y agregó req.user
    const { data: user } = await supabase
      .from('users')
      .select(`
        *,
        businesses (*)
      `)
      .eq('id', req.user.userId)
      .single();

    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    res.json({
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
        businessId: user.business_id,
        businessName: user.businesses?.business_name,
        planType: user.businesses?.plan_type,
        planExpiresAt: user.businesses?.plan_expires_at,
        isWhatsAppConnected: user.businesses?.is_whatsapp_connected,
        whatsappNumber: user.businesses?.whatsapp_number,
        demoMessagesToday: user.businesses?.demo_messages_today,
        demoMessagesLimit: user.businesses?.demo_messages_limit,
        avatarUrl: user.avatar_url
      }
    });

  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Error al obtener usuario' });
  }
};

/**
 * Callback de Google OAuth
 */
exports.googleCallback = (req, res) => {
  // Generar token JWT para el usuario autenticado por Google
  const token = jwt.sign(
    { 
      userId: req.user.id, 
      businessId: req.user.business_id, 
      role: req.user.role 
    },
    process.env.JWT_SECRET,
    { expiresIn: '30d' }
  );

  // Redirigir al frontend con el token
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  res.redirect(`${frontendUrl}/auth/callback?token=${token}`);
};

// ============================================
// HELPER: Crear etiquetas por defecto (estándar para todos los negocios)
// ============================================
async function createDefaultLabels(businessId) {
  const defaultLabels = [
    {
      business_id: businessId,
      name: '🔥 Lead Caliente',
      color: '#EF4444',
      icon: '🔥',
      priority: 5,
      auto_assign_on_intent: ['ready_to_buy', 'high_interest'],
      auto_assign_on_keywords: ['comprar', 'quiero', 'necesito', 'cuánto cuesta'],
      notify_on_assign: true
    },
    {
      business_id: businessId,
      name: '💰 Pagó',
      color: '#F59E0B',
      icon: '💰',
      priority: 5,
      auto_assign_on_intent: ['payment_confirmation'],
      auto_assign_on_keywords: ['pagué', 'pago', 'transferí', 'depósito', 'comprobante', 'transferencia'],
      notify_on_assign: true
    },
    {
      business_id: businessId,
      name: '📦 Envío Pendiente',
      color: '#3B82F6',
      icon: '📦',
      priority: 4,
      auto_assign_on_intent: ['delivery_pending'],
      auto_assign_on_keywords: ['envío', 'entrega', 'cuándo llega', 'rastreo', 'tracking'],
      notify_on_assign: true
    },
    {
      business_id: businessId,
      name: '⭐ Cliente VIP',
      color: '#8B5CF6',
      icon: '⭐',
      priority: 5,
      auto_assign_on_intent: ['vip'],
      auto_assign_on_keywords: ['vip', 'preferencial', 'oro', 'premium'],
      notify_on_assign: true
    },
    {
      business_id: businessId,
      name: '✅ Interesado',
      color: '#10B981',
      icon: '✅',
      priority: 3,
      auto_assign_on_intent: ['product_inquiry', 'info_request'],
      auto_assign_on_keywords: ['información', 'detalles', 'precio', 'más info'],
      notify_on_assign: false
    },
    {
      business_id: businessId,
      name: '❓ Consulta',
      color: '#06B6D4',
      icon: '❓',
      priority: 2,
      auto_assign_on_intent: ['greeting', 'question'],
      auto_assign_on_keywords: ['hola', 'consulta', 'pregunta', 'ayuda'],
      notify_on_assign: false
    },
    {
      business_id: businessId,
      name: '⛔ Spam',
      color: '#6B7280',
      icon: '⛔',
      priority: 0,
      auto_assign_on_intent: ['spam', 'irrelevant'],
      auto_assign_on_keywords: ['spam', 'publicidad'],
      notify_on_assign: false
    }
  ];
  
  try {
    await supabase.from('labels').insert(defaultLabels);
    console.log('✅ Etiquetas estándar creadas:', defaultLabels.length);
  } catch (error) {
    console.error('❌ Error creating default labels:', error);
  }
}
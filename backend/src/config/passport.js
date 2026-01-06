// backend/src/config/passport.js
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const { supabase } = require('./database');

// Verificar configuración de Google
if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
  console.warn('⚠️  Google OAuth no configurado - solo email/password disponible');
}

// Configurar estrategia de Google OAuth
passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_CALLBACK_URL
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
      const email = profile.emails[0].value;
      const fullName = profile.displayName;
      const googleId = profile.id;
      const avatarUrl = profile.photos?.[0]?.value;

      // Buscar usuario existente
      const { data: existingUser } = await supabase
        .from('users')
        .select(`
          *,
          businesses (*)
        `)
        .eq('email', email)
        .single();

      if (existingUser) {
        // Usuario ya existe, actualizar google_id si no lo tiene
        if (!existingUser.google_id) {
          await supabase
            .from('users')
            .update({ 
              google_id: googleId,
              avatar_url: avatarUrl,
              last_login_at: new Date()
            })
            .eq('id', existingUser.id);
        } else {
          // Solo actualizar last_login
          await supabase
            .from('users')
            .update({ last_login_at: new Date() })
            .eq('id', existingUser.id);
        }

        return done(null, existingUser);
      }

      // Crear nuevo negocio
      const { data: newBusiness, error: businessError } = await supabase
        .from('businesses')
        .insert({
          business_name: fullName,
          owner_email: email,
          plan_type: 'demo',
          plan_expires_at: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
          demo_started_at: new Date()
        })
        .select()
        .single();

      if (businessError) throw businessError;

      // Crear nuevo usuario
      const { data: newUser, error: userError } = await supabase
        .from('users')
        .insert({
          email,
          full_name: fullName,
          google_id: googleId,
          avatar_url: avatarUrl,
          role: 'client',
          business_id: newBusiness.id,
          email_verified: true,
          last_login_at: new Date()
        })
        .select(`
          *,
          businesses (*)
        `)
        .single();

      if (userError) throw userError;

      // Crear etiquetas por defecto
      await createDefaultLabels(newBusiness.id);

      return done(null, newUser);
      
    } catch (error) {
      console.error('Google OAuth error:', error);
      return done(error, null);
    }
  }
));

// Serializar usuario para sesión
passport.serializeUser((user, done) => {
  done(null, user.id);
});

// Deserializar usuario desde sesión
passport.deserializeUser(async (id, done) => {
  try {
    const { data: user } = await supabase
      .from('users')
      .select(`
        *,
        businesses (*)
      `)
      .eq('id', id)
      .single();
    
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

// Helper: Crear etiquetas por defecto
async function createDefaultLabels(businessId) {
  const defaultLabels = [
    {
      business_id: businessId,
      name: '🔥 Lead Caliente',
      color: '#EF4444',
      icon: '🔥',
      priority: 5,
      auto_assign_on_intent: ['ready_to_buy', 'high_interest'],
      auto_assign_on_keywords: ['comprar', 'quiero', 'necesito'],
      notify_on_assign: true
    },
    {
      business_id: businessId,
      name: '✅ Interesado',
      color: '#10B981',
      icon: '✅',
      priority: 3,
      auto_assign_on_intent: ['product_inquiry', 'info_request'],
      auto_assign_on_keywords: ['información', 'detalles', 'precio']
    },
    {
      business_id: businessId,
      name: '💰 Pagó',
      color: '#F59E0B',
      icon: '💰',
      priority: 5,
      auto_assign_on_keywords: ['pagué', 'pago', 'transferí', 'comprobante'],
      notify_on_assign: true
    },
    {
      business_id: businessId,
      name: '❌ Spam',
      color: '#6B7280',
      icon: '❌',
      priority: 0,
      auto_assign_on_intent: ['spam', 'irrelevant']
    }
  ];
  
  await supabase.from('labels').insert(defaultLabels);
}

module.exports = passport;
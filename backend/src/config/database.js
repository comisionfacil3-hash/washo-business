// backend/src/config/database.js
const { createClient } = require('@supabase/supabase-js');

// Verificar que las variables de entorno estén configuradas
if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) {
  throw new Error('❌ Faltan variables de entorno de Supabase');
}

// Crear cliente de Supabase con Service Key (acceso completo)
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);

// Función helper para ejecutar queries con manejo de errores
async function executeQuery(queryFn) {
  try {
    const result = await queryFn();
    if (result.error) {
      console.error('Database error:', result.error);
      throw result.error;
    }
    return result.data;
  } catch (error) {
    console.error('Query execution error:', error);
    throw error;
  }
}

module.exports = {
  supabase,
  executeQuery
};
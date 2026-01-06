// backend/src/jobs/retention.job.js
const cron = require('node-cron');
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

/**
 * JOB: Retención de Datos
 * CORRE: Diario a las 02:00 AM
 * FUNCIÓN: Borrar mensajes antiguos (>30 días) para mantener DB limpia
 */
function startRetentionJob() {
  // Cron expression: "0 2 * * *" = 02:00 todos los días
  cron.schedule('0 2 * * *', async () => {
    console.log('\n🗑️ [RETENTION] Iniciando limpieza de mensajes antiguos...');
    console.log('⏰ Hora:', new Date().toLocaleString('es-BO'));
    
    try {
      // Calcular fecha de corte (30 días atrás)
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - 30);
      const cutoffISO = cutoffDate.toISOString();
      
      console.log('📅 Borrando mensajes anteriores a:', cutoffDate.toLocaleDateString('es-BO'));
      
      // Borrar mensajes antiguos
      const { data: deletedMessages, error } = await supabase
        .from('messages')
        .delete()
        .lt('created_at', cutoffISO)
        .select('id');
      
      if (error) {
        console.error('❌ Error al borrar mensajes:', error);
        return;
      }
      
      const deletedCount = deletedMessages?.length || 0;
      console.log(`✅ [RETENTION] Mensajes eliminados: ${deletedCount}`);
      
      // Opcional: Actualizar estadísticas de conversaciones
      // (ya que ahora tienen menos mensajes)
      if (deletedCount > 0) {
        console.log('🔄 Actualizando estadísticas de conversaciones...');
        
        // Obtener conversaciones afectadas
        const { data: conversations, error: convError } = await supabase
          .from('conversations')
          .select('id')
          .limit(1000); // Procesar por lotes
        
        if (!convError && conversations) {
          for (const conv of conversations) {
            // Recalcular total_messages
            const { count, error: countError } = await supabase
              .from('messages')
              .select('id', { count: 'exact', head: true })
              .eq('conversation_id', conv.id);
            
            if (!countError && count !== null) {
              await supabase
                .from('conversations')
                .update({ total_messages: count })
                .eq('id', conv.id);
            }
          }
          console.log('✅ Estadísticas actualizadas');
        }
      }
      
    } catch (error) {
      console.error('❌ [RETENTION] Error fatal:', error);
    }
  });
  
  console.log('🕐 [RETENTION] Job programado: Todos los días a las 02:00');
}

module.exports = { startRetentionJob };
// backend/src/jobs/demo-reset.job.js
const cron = require('node-cron');
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

/**
 * JOB: Resetear Contador de Mensajes de Demos
 * CORRE: Diario a las 00:00 (medianoche)
 * FUNCIÓN: Resetear demo_messages_today a 0 para todos los demos activos
 */
function startDemoResetJob() {
  // Cron expression: "0 0 * * *" = 00:00 todos los días
  cron.schedule('0 0 * * *', async () => {
    console.log('\n🔄 [DEMO RESET] Iniciando reset de contadores...');
    console.log('⏰ Hora:', new Date().toLocaleString('es-BO'));
    
    try {
      // Resetear contador para todos los demos activos
      const { data: resetData, error } = await supabase
        .from('businesses')
        .update({
          demo_messages_today: 0,
          demo_last_reset: new Date().toISOString()
        })
        .eq('plan_type', 'demo')
        .eq('is_active', true)
        .select('business_name');
      
      if (error) {
        console.error('❌ Error al resetear contadores:', error);
        return;
      }
      
      const count = resetData?.length || 0;
      console.log(`✅ [DEMO RESET] Contadores reseteados: ${count} negocios`);
      
      if (count > 0) {
        console.log('📋 Negocios actualizados:');
        resetData.forEach(business => {
          console.log(`   - ${business.business_name}`);
        });
      }
      
    } catch (error) {
      console.error('❌ [DEMO RESET] Error fatal:', error);
    }
  });
  
  console.log('🕐 [DEMO RESET] Job programado: Todos los días a las 00:00');
}

module.exports = { startDemoResetJob };
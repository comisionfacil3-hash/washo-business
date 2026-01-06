// backend/src/jobs/demo-cleanup.job.js
const cron = require('node-cron');
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

/**
 * JOB: Limpieza de Demos Expirados
 * CORRE: Diario a las 00:00 (medianoche)
 * FUNCIÓN: Borrar datos de negocios con demos expirados
 */
function startDemoCleanupJob() {
  // Cron expression: "0 0 * * *" = 00:00 todos los días
  cron.schedule('0 0 * * *', async () => {
    console.log('\n🧹 [DEMO CLEANUP] Iniciando limpieza de demos expirados...');
    console.log('⏰ Hora:', new Date().toLocaleString('es-BO'));
    
    try {
      // Paso 1: Buscar negocios con demo expirado
      const { data: expiredDemos, error: fetchError } = await supabase
        .from('businesses')
        .select('*')
        .eq('plan_type', 'demo')
        .lt('plan_expires_at', new Date().toISOString())
        .eq('is_active', true);
      
      if (fetchError) {
        console.error('❌ Error al buscar demos expirados:', fetchError);
        return;
      }
      
      if (!expiredDemos || expiredDemos.length === 0) {
        console.log('✅ No hay demos expirados para limpiar');
        return;
      }
      
      console.log(`📋 Encontrados ${expiredDemos.length} demos expirados:`);
      
      // Paso 2: Procesar cada negocio expirado
      for (const business of expiredDemos) {
        console.log(`\n🔄 Procesando: ${business.business_name} (${business.owner_email})`);
        
        try {
          // 2.1: Borrar conversaciones (CASCADE borrará mensajes automáticamente)
          const { error: convsError } = await supabase
            .from('conversations')
            .delete()
            .eq('business_id', business.id);
          
          if (convsError) {
            console.error(`  ❌ Error borrando conversaciones:`, convsError.message);
          } else {
            console.log(`  ✅ Conversaciones eliminadas`);
          }
          
          // 2.2: Borrar base de conocimiento
          const { error: knowledgeError } = await supabase
            .from('knowledge_base')
            .delete()
            .eq('business_id', business.id);
          
          if (knowledgeError) {
            console.error(`  ❌ Error borrando knowledge:`, knowledgeError.message);
          } else {
            console.log(`  ✅ Base de conocimiento eliminada`);
          }
          
          // 2.3: Borrar etiquetas
          const { error: labelsError } = await supabase
            .from('labels')
            .delete()
            .eq('business_id', business.id);
          
          if (labelsError) {
            console.error(`  ❌ Error borrando labels:`, labelsError.message);
          } else {
            console.log(`  ✅ Etiquetas eliminadas`);
          }
          
          // 2.4: Desactivar negocio
          const { error: updateError } = await supabase
            .from('businesses')
            .update({
              is_active: false,
              is_whatsapp_connected: false,
              whatsapp_qr: null,
              updated_at: new Date().toISOString()
            })
            .eq('id', business.id);
          
          if (updateError) {
            console.error(`  ❌ Error desactivando negocio:`, updateError.message);
          } else {
            console.log(`  ✅ Negocio desactivado`);
          }
          
          // 2.5: Crear notificación para el usuario
          const { error: notifError } = await supabase
            .from('notifications')
            .insert({
              recipient_type: 'client',
              recipient_id: business.id,
              type: 'demo_expired',
              title: 'Demo Expirado',
              message: `Tu periodo de prueba de 15 días ha finalizado. Para continuar usando Washo Business, por favor contacta con nosotros para activar un plan de pago.`,
              created_at: new Date().toISOString()
            });
          
          if (notifError) {
            console.error(`  ❌ Error creando notificación:`, notifError.message);
          } else {
            console.log(`  ✅ Notificación creada`);
          }
          
          console.log(`  🎉 Limpieza completada para ${business.business_name}`);
          
        } catch (businessError) {
          console.error(`  ❌ Error procesando ${business.business_name}:`, businessError);
        }
      }
      
      console.log(`\n✅ [DEMO CLEANUP] Completado. ${expiredDemos.length} demos procesados`);
      
    } catch (error) {
      console.error('❌ [DEMO CLEANUP] Error fatal:', error);
    }
  });
  
  console.log('🕐 [DEMO CLEANUP] Job programado: Todos los días a las 00:00');
}

module.exports = { startDemoCleanupJob };
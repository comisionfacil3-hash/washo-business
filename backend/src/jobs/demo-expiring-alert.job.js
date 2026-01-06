// backend/src/jobs/demo-expiring-alert.job.js
const cron = require('node-cron');
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

/**
 * JOB: Alertar Demos por Expirar
 * CORRE: Diario a las 09:00 AM
 * FUNCIÓN: Notificar a usuarios que su demo expira en 3 días o menos
 */
function startDemoExpiringAlertJob() {
  // Cron expression: "0 9 * * *" = 09:00 todos los días
  cron.schedule('0 9 * * *', async () => {
    console.log('\n📧 [DEMO ALERT] Verificando demos por expirar...');
    console.log('⏰ Hora:', new Date().toLocaleString('es-BO'));
    
    try {
      // Calcular rango de fechas (NOW hasta NOW + 3 días)
      const now = new Date();
      const threeDaysLater = new Date();
      threeDaysLater.setDate(now.getDate() + 3);
      
      // Buscar demos que expiran en los próximos 3 días
      const { data: expiringDemos, error } = await supabase
        .from('businesses')
        .select('*')
        .eq('plan_type', 'demo')
        .eq('is_active', true)
        .gte('plan_expires_at', now.toISOString())
        .lte('plan_expires_at', threeDaysLater.toISOString());
      
      if (error) {
        console.error('❌ Error al buscar demos por expirar:', error);
        return;
      }
      
      if (!expiringDemos || expiringDemos.length === 0) {
        console.log('✅ No hay demos próximos a expirar');
        return;
      }
      
      console.log(`📋 Encontrados ${expiringDemos.length} demos por expirar:`);
      
      // Procesar cada demo
      for (const business of expiringDemos) {
        // Calcular días restantes
        const expiresAt = new Date(business.plan_expires_at);
        const daysLeft = Math.ceil((expiresAt - now) / (1000 * 60 * 60 * 24));
        
        console.log(`  🔔 ${business.business_name}: ${daysLeft} día${daysLeft === 1 ? '' : 's'} restantes`);
        
        // Crear notificación
        const notificationMessage = daysLeft === 1
          ? '⚠️ Tu periodo de prueba expira MAÑANA. Contacta con nosotros para continuar usando Washo Business sin interrupciones.'
          : `⚠️ Tu periodo de prueba expira en ${daysLeft} días. Contacta con nosotros pronto para continuar usando Washo Business.`;
        
        const { error: notifError } = await supabase
          .from('notifications')
          .insert({
            recipient_type: 'client',
            recipient_id: business.id,
            type: 'demo_expiring',
            title: `Demo expira en ${daysLeft} día${daysLeft === 1 ? '' : 's'}`,
            message: notificationMessage,
            created_at: new Date().toISOString()
          });
        
        if (notifError) {
          console.error(`  ❌ Error creando notificación:`, notifError.message);
        } else {
          console.log(`  ✅ Notificación enviada a ${business.owner_email}`);
        }
        
        // Opcional: Enviar WhatsApp o Email aquí
        // Si tienes configurado un servicio de emails, puedes agregarlo:
        /*
        if (business.owner_email) {
          await sendExpiringDemoEmail(business.owner_email, daysLeft);
        }
        */
      }
      
      console.log(`✅ [DEMO ALERT] Alertas procesadas: ${expiringDemos.length}`);
      
    } catch (error) {
      console.error('❌ [DEMO ALERT] Error fatal:', error);
    }
  });
  
  console.log('🕐 [DEMO ALERT] Job programado: Todos los días a las 09:00');
}

module.exports = { startDemoExpiringAlertJob };
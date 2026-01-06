// backend/src/jobs/backup.job.js
const cron = require('node-cron');
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

/**
 * JOB: Backup de Configuraciones
 * CORRE: Diario a las 03:00 AM
 * FUNCIÓN: Exportar configuraciones críticas del sistema
 */
function startBackupJob() {
  // Cron expression: "0 3 * * *" = 03:00 todos los días
  cron.schedule('0 3 * * *', async () => {
    console.log('\n💾 [BACKUP] Iniciando backup de configuraciones...');
    console.log('⏰ Hora:', new Date().toLocaleString('es-BO'));
    
    try {
      // Crear carpeta de backups si no existe
      const backupDir = path.join(__dirname, '../../backups');
      if (!fs.existsSync(backupDir)) {
        fs.mkdirSync(backupDir, { recursive: true });
        console.log('📁 Carpeta /backups creada');
      }
      
      // Nombre del archivo: backup_YYYY-MM-DD.json
      const today = new Date();
      const dateStr = today.toISOString().split('T')[0]; // YYYY-MM-DD
      const backupFile = path.join(backupDir, `backup_${dateStr}.json`);
      
      // Datos a respaldar
      const backupData = {
        generated_at: today.toISOString(),
        version: '1.0.0',
        data: {}
      };
      
      // 1. Backup de system_config
      console.log('📋 Respaldando system_config...');
      const { data: systemConfig, error: configError } = await supabase
        .from('system_config')
        .select('*');
      
      if (!configError && systemConfig) {
        backupData.data.system_config = systemConfig;
        console.log(`  ✅ ${systemConfig.length} configuraciones respaldadas`);
      }
      
      // 2. Backup de negocios activos (sin datos sensibles)
      console.log('📋 Respaldando lista de negocios activos...');
      const { data: businesses, error: bizError } = await supabase
        .from('businesses')
        .select('id, business_name, plan_type, is_active, created_at')
        .eq('is_active', true);
      
      if (!bizError && businesses) {
        backupData.data.active_businesses = businesses;
        console.log(`  ✅ ${businesses.length} negocios respaldados`);
      }
      
      // 3. Backup de planes de suscripción
      console.log('📋 Respaldando planes de suscripción...');
      const { data: plans, error: plansError } = await supabase
        .from('subscription_plans')
        .select('*')
        .eq('is_active', true);
      
      if (!plansError && plans) {
        backupData.data.subscription_plans = plans;
        console.log(`  ✅ ${plans.length} planes respaldados`);
      }
      
      // 4. Estadísticas generales
      console.log('📋 Calculando estadísticas...');
      const stats = {};
      
      // Total de usuarios
      const { count: totalUsers } = await supabase
        .from('users')
        .select('id', { count: 'exact', head: true });
      stats.total_users = totalUsers || 0;
      
      // Total de conversaciones
      const { count: totalConvs } = await supabase
        .from('conversations')
        .select('id', { count: 'exact', head: true });
      stats.total_conversations = totalConvs || 0;
      
      // Total de mensajes
      const { count: totalMsgs } = await supabase
        .from('messages')
        .select('id', { count: 'exact', head: true });
      stats.total_messages = totalMsgs || 0;
      
      backupData.data.statistics = stats;
      console.log('  ✅ Estadísticas calculadas');
      
      // Guardar archivo JSON
      fs.writeFileSync(backupFile, JSON.stringify(backupData, null, 2), 'utf-8');
      console.log(`💾 Backup guardado: ${backupFile}`);
      
      // Limpiar backups antiguos (mantener solo últimos 7 días)
      const files = fs.readdirSync(backupDir);
      const backupFiles = files.filter(f => f.startsWith('backup_') && f.endsWith('.json'));
      
      if (backupFiles.length > 7) {
        // Ordenar por fecha (nombre del archivo)
        backupFiles.sort();
        
        // Borrar los más viejos
        const toDelete = backupFiles.slice(0, backupFiles.length - 7);
        toDelete.forEach(file => {
          const filePath = path.join(backupDir, file);
          fs.unlinkSync(filePath);
          console.log(`🗑️ Backup antiguo eliminado: ${file}`);
        });
      }
      
      console.log('✅ [BACKUP] Completado exitosamente');
      
    } catch (error) {
      console.error('❌ [BACKUP] Error fatal:', error);
    }
  });
  
  console.log('🕐 [BACKUP] Job programado: Todos los días a las 03:00');
}

module.exports = { startBackupJob };
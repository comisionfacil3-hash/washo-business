// backend/src/server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const session = require('express-session');
const passport = require('./config/passport');
const http = require('http');
const socketIO = require('socket.io');
const knowledgeRoutes = require('./routes/knowledge.routes');
const analyticsRoutes = require('./routes/analytics.routes');

// ==================== JOBS AUTOMATIZADOS ====================
const { startDemoCleanupJob } = require('./jobs/demo-cleanup.job');
const { startDemoResetJob } = require('./jobs/demo-reset.job');
const { startRetentionJob } = require('./jobs/retention.job');
const { startDemoExpiringAlertJob } = require('./jobs/demo-expiring-alert.job');
const { startBackupJob } = require('./jobs/backup.job');
// ============================================================


// Crear app Express
const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3000;

// Configurar Socket.IO
const io = socketIO(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true
  }
});

// Middlewares
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session para Passport
app.use(session({  // ✅ CORREGIDO: Removido paréntesis extra
  secret: process.env.JWT_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000
  }
}));

// Inicializar Passport
app.use(passport.initialize());
app.use(passport.session());

// Hacer io accesible en las rutas
app.set('io', io);

// WebSocket - Manejar conexiones
io.on('connection', (socket) => {
  console.log('🔌 Cliente conectado:', socket.id);

  // Unirse a room del negocio
  socket.on('join-business', (businessId) => {
    socket.join(`business_${businessId}`);
    console.log(`✅ Socket ${socket.id} unido a business_${businessId}`);
  });

  // Desconexión
  socket.on('disconnect', () => {
    console.log('🔌 Cliente desconectado:', socket.id);
  });
});

// Rutas
const authRoutes = require('./routes/auth.routes');
const conversationRoutes = require('./routes/conversation.routes');
const whatsappRoutes = require('./routes/whatsapp.routes');
const adminRoutes = require('./routes/admin.routes');
const businessRoutes = require('./routes/business.routes');
const labelsRoutes = require('./routes/labels.routes');



app.use('/api/auth', authRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/whatsapp', whatsappRoutes);
app.use('/api/knowledge', knowledgeRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/business', businessRoutes);
app.use('/api/labels', labelsRoutes);



// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// 404
app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

// Error handler
app.use((error, req, res, next) => {
  console.error('Server error:', error);
  res.status(500).json({ 
    error: 'Error interno del servidor',
    message: process.env.NODE_ENV === 'development' ? error.message : undefined
  });
});

// Iniciar servidor
server.listen(PORT, () => {
  console.log('');
  console.log('🚀 ================================');
  console.log(`✅ Servidor corriendo en puerto ${PORT}`);
  console.log(`🔗 http://localhost:${PORT}`);
  console.log(`🌍 Ambiente: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔌 WebSockets: Habilitado`);
  console.log('🚀 ================================');
  console.log('');

  // ==================== INICIAR JOBS ====================
  console.log('🤖 Iniciando jobs automatizados...\n');
  
  try {
    startDemoCleanupJob();
    startDemoResetJob();
    startRetentionJob();
    startDemoExpiringAlertJob();
    startBackupJob();
    
    console.log('\n✅ Todos los jobs programados correctamente');
    console.log('📅 Horarios:');
    console.log('   - Demo Cleanup: 00:00 diario');
    console.log('   - Demo Reset: 00:00 diario');
    console.log('   - Retention: 02:00 diario');
    console.log('   - Demo Alert: 09:00 diario');
    console.log('   - Backup: 03:00 diario\n');
  } catch (error) {
    console.error('❌ Error al iniciar jobs:', error);
  }
  // ======================================================
});

// Manejo de errores
process.on('unhandledRejection', (error) => {
  console.error('❌ Unhandled Promise Rejection:', error);
});

process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  process.exit(1);
});
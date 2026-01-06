// backend/src/routes/whatsapp.routes.js
const express = require('express');
const router = express.Router();
const whatsappController = require('../controllers/whatsapp.controller');
const { authMiddleware } = require('../middlewares/auth.middleware');

// Todas las rutas requieren autenticación
router.use(authMiddleware);

// Conectar WhatsApp (generar QR)
router.post('/connect', whatsappController.connect);

// Desconectar WhatsApp
router.post('/disconnect', whatsappController.disconnect);

// Obtener estado de conexión
router.get('/status', whatsappController.getStatus);

// Enviar mensaje
router.post('/send', whatsappController.sendMessage);

module.exports = router;
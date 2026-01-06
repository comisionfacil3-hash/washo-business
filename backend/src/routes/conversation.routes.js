// backend/src/routes/conversation.routes.js
const express = require('express');
const router = express.Router();
const conversationController = require('../controllers/conversation.controller');
const { authMiddleware } = require('../middlewares/auth.middleware');

// Todas las rutas requieren autenticación
router.use(authMiddleware);

// Obtener todas las conversaciones
router.get('/', conversationController.getAll);

// Obtener estadísticas del dashboard
router.get('/stats', conversationController.getStats);

// Obtener una conversación específica
router.get('/:id', conversationController.getById);

// Actualizar conversación
router.patch('/:id', conversationController.update);

module.exports = router;
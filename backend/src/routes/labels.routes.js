// backend/src/routes/labels.routes.js
const express = require('express');
const router = express.Router();
const labelsController = require('../controllers/labels.controller');
const { authenticateToken } = require('../middlewares/auth.middleware');

// Todas las rutas requieren autenticación
router.use(authenticateToken);

// Obtener todas las etiquetas del negocio
router.get('/', labelsController.getLabels);

// Obtener configuración de notificaciones
router.get('/notification-settings', labelsController.getNotificationSettings);

// Actualizar configuración de notificaciones
router.put('/notification-settings', labelsController.updateNotificationSettings);

// Obtener estadísticas de etiquetas
router.get('/stats', labelsController.getLabelsStats);

// Actualizar etiqueta (solo campos permitidos)
router.put('/:labelId', labelsController.updateLabel);

module.exports = router;
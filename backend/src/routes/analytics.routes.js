// backend/src/routes/analytics.routes.js
const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analytics.controller');
const { authenticateToken } = require('../middlewares/auth.middleware');

// Todas las rutas requieren autenticación
router.use(authenticateToken);

/**
 * Dashboard principal de analytics
 * GET /api/analytics/dashboard?period=30d
 */
router.get('/dashboard', analyticsController.getAnalyticsDashboard);

/**
 * Exportar conversaciones a Excel
 * GET /api/analytics/export
 */
router.get('/export', analyticsController.exportConversations);

/**
 * Exportar reporte PDF
 * GET /api/analytics/pdf?period=30d
 */
router.get('/pdf', analyticsController.exportPDF);

module.exports = router;
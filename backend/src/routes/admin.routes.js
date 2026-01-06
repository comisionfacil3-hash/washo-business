// backend/src/routes/admin.routes.js
const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middlewares/auth.middleware');
const { requireAdmin } = require('../middlewares/admin.middleware');
const adminController = require('../controllers/admin.controller');

// Aplicar middlewares a todas las rutas
router.use(authenticateToken);
router.use(requireAdmin);

// Dashboard
router.get('/stats', adminController.getAdminStats);

// Gestión de Negocios
router.get('/businesses', adminController.getBusinesses);
router.put('/businesses/:id', adminController.updateBusiness);
router.delete('/businesses/:id', adminController.deleteBusiness);
router.post('/businesses/:id/extend-demo', adminController.extendDemo);
router.post('/businesses/:id/change-plan', adminController.changePlan);

// Gestión de Planes
router.get('/plans', adminController.getPlans);
router.post('/plans', adminController.createPlan);
router.put('/plans/:id', adminController.updatePlan);
router.delete('/plans/:id', adminController.deletePlan);

// Gestión de Pagos
router.get('/payments', adminController.getPayments);
router.put('/payments/:id/verify', adminController.verifyPayment);
router.put('/payments/:id/reject', adminController.rejectPayment);

// Configuración del Sistema
router.get('/config', adminController.getSystemConfig);
router.put('/config', adminController.updateSystemConfig);
// Gestión de Usuarios
router.get('/users', adminController.getUsers);
router.post('/users', adminController.createUser);
router.post('/users/create-admin', adminController.createAdmin);
router.delete('/users/:id', adminController.deleteUser);
// Cambiar contraseña de usuario
router.post('/users/:userId/reset-password', adminController.resetUserPassword);

// Analytics
router.get('/analytics', adminController.getAdminAnalytics);
router.get('/analytics/users', adminController.getUserActivity);
router.get('/analytics/growth', adminController.getGrowthMetrics);
router.get('/stats/enhanced', adminController.getAdminStatsEnhanced);

module.exports = router;
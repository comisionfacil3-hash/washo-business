// backend/src/routes/knowledge.routes.js
const express = require('express');
const router = express.Router();
const knowledgeController = require('../controllers/knowledge.controller');
const { authMiddleware } = require('../middlewares/auth.middleware');

// Todas las rutas requieren autenticación
router.use(authMiddleware);

/**
 * GET /api/knowledge
 * Obtener todos los items de conocimiento
 * Query params: ?type=faq|product|policy|prompt_file|all
 */
router.get('/', knowledgeController.getKnowledge);

/**
 * GET /api/knowledge/stats
 * Obtener estadísticas
 * IMPORTANTE: Esta ruta DEBE estar ANTES de /:id para evitar conflictos
 */
router.get('/stats', knowledgeController.getKnowledgeStats);

/**
 * GET /api/knowledge/search
 * Buscar en base de conocimiento
 * Query params: ?query=texto&limit=5
 */
router.get('/search', knowledgeController.searchKnowledge);

/**
 * POST /api/knowledge
 * Crear nuevo item de conocimiento
 */
router.post('/', knowledgeController.createKnowledge);

/**
 * PUT /api/knowledge/:id
 * Actualizar item de conocimiento
 */
router.put('/:id', knowledgeController.updateKnowledge);

/**
 * DELETE /api/knowledge/:id
 * Eliminar item de conocimiento
 */
router.delete('/:id', knowledgeController.deleteKnowledge);

module.exports = router;
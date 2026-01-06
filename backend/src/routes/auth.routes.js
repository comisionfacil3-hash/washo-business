// backend/src/routes/auth.routes.js
const express = require('express');
const passport = require('passport');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { authMiddleware } = require('../middlewares/auth.middleware');

// Registro con email/password
router.post('/register', authController.register);

// Login con email/password
router.post('/login', authController.login);

// Obtener usuario actual (protegido) - SOLO UNA RUTA
router.get('/me', authMiddleware, authController.me);

// Google OAuth - iniciar
router.get('/google',
  passport.authenticate('google', {
    scope: ['profile', 'email']
  })
);

// Google OAuth - callback
router.get('/google/callback',
  passport.authenticate('google', { 
    failureRedirect: `${process.env.FRONTEND_URL}/login?error=google_auth_failed`,
    session: false
  }),
  authController.googleCallback
);

module.exports = router;
// backend/src/middlewares/auth.middleware.js
const jwt = require('jsonwebtoken');

/**
 * Middleware para verificar token JWT
 */
const authenticateToken = (req, res, next) => {
  try {
    // Obtener token del header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No se proporcionó token de autenticación' });
    }

    const token = authHeader.substring(7); // Remover "Bearer "

    // Verificar token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Agregar datos del usuario al request
    req.user = {
      userId: decoded.userId,
      businessId: decoded.businessId,
      role: decoded.role
    };

    next();

  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Token inválido' });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expirado' });
    }
    
    console.error('Auth middleware error:', error);
    res.status(500).json({ error: 'Error de autenticación' });
  }
};

/**
 * Middleware para verificar que el usuario sea admin
 * (Versión legacy - usa admin.middleware.js en su lugar)
 */
const adminMiddleware = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Acceso denegado. Se requiere rol de administrador.' });
  }
  next();
};

// Exportar con ambos nombres para compatibilidad
module.exports = {
  authenticateToken,
  authMiddleware: authenticateToken, // Alias para compatibilidad
  adminMiddleware
};
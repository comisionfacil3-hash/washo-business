// backend/src/middlewares/admin.middleware.js

/**
 * Middleware para verificar que el usuario sea administrador
 * Se usa en todas las rutas del panel admin
 */
exports.requireAdmin = (req, res, next) => {
  try {
    // Verificar que existe usuario autenticado
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'No autenticado'
      });
    }

    // Verificar que el rol sea admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Acceso denegado. Solo administradores pueden acceder a esta sección.'
      });
    }

    // Usuario es admin, continuar
    next();
  } catch (error) {
    console.error('Error en middleware admin:', error);
    res.status(500).json({
      success: false,
      error: 'Error verificando permisos'
    });
  }
};
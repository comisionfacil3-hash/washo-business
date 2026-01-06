// backend/test-middlewares.js
console.log('Testing middlewares...');

try {
  const authMiddleware = require('./src/middlewares/auth.middleware');
  console.log('✅ auth.middleware loaded');
  console.log('   - authenticateToken:', typeof authMiddleware.authenticateToken);
  
  const adminMiddleware = require('./src/middlewares/admin.middleware');
  console.log('✅ admin.middleware loaded');
  console.log('   - requireAdmin:', typeof adminMiddleware.requireAdmin);
  
  if (typeof authMiddleware.authenticateToken !== 'function') {
    console.error('❌ authenticateToken no es una función');
  }
  
  if (typeof adminMiddleware.requireAdmin !== 'function') {
    console.error('❌ requireAdmin no es una función');
  }
  
  console.log('\n✅ Todos los middlewares están OK');
} catch (error) {
  console.error('❌ Error:', error.message);
}
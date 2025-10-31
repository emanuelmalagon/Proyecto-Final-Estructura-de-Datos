const express = require('express');
const router = express.Router();
const socialController = require('../controllers/socialController');
const { authenticateToken } = require('../middleware/auth');
const { validateFollowUser, validateObjectId } = require('../middleware/validation');

// Seguir/dejar de seguir usuarios
router.post('/follow/:userId', authenticateToken, validateFollowUser, socialController.followUser);
router.delete('/follow/:userId', authenticateToken, validateFollowUser, socialController.unfollowUser);

// Obtener usuarios seguidos
router.get('/following', authenticateToken, socialController.getFollowing);

// Obtener seguidores
router.get('/followers', authenticateToken, socialController.getFollowers);

// Perfil público de usuario
router.get('/users/:userId', authenticateToken, validateObjectId('userId'), socialController.getUserProfile);

// Actividad de usuarios seguidos
router.get('/activity', authenticateToken, socialController.getFollowingActivity);

// Buscar usuarios
router.get('/users', authenticateToken, socialController.searchUsers);

// Verificar estado de seguimiento
router.get('/follow/:userId/status', authenticateToken, validateFollowUser, socialController.checkFollowingStatus);

// Estadísticas sociales
router.get('/stats', authenticateToken, socialController.getSocialStats);

module.exports = router;

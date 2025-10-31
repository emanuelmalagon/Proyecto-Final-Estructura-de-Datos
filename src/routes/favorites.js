const express = require('express');
const router = express.Router();
const favoritesController = require('../controllers/favoritesController');
const { authenticateToken } = require('../middleware/auth');
const { validateAddToFavorites, validateObjectId } = require('../middleware/validation');

// Agregar a favoritos
router.post('/:cancionId', authenticateToken, validateAddToFavorites, favoritesController.addToFavorites);

// Remover de favoritos
router.delete('/:cancionId', authenticateToken, validateAddToFavorites, favoritesController.removeFromFavorites);

// Obtener favoritos del usuario
router.get('/', authenticateToken, favoritesController.getFavorites);

// Verificar si una canción está en favoritos
router.get('/:cancionId/status', authenticateToken, validateAddToFavorites, favoritesController.checkFavoriteStatus);

// Estadísticas de favoritos
router.get('/stats', authenticateToken, favoritesController.getFavoritesStats);

// Recomendaciones basadas en favoritos
router.get('/recommendations', authenticateToken, favoritesController.getRecommendationsFromFavorites);

module.exports = router;

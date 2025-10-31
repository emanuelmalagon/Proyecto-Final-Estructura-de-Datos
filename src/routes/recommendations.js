const express = require('express');
const router = express.Router();
const recommendationController = require('../controllers/recommendationController');
const { authenticateToken } = require('../middleware/auth');
const { validateObjectId, validateRadioGeneration } = require('../middleware/validation');

// Recomendaciones generales
router.get('/', authenticateToken, recommendationController.getRecommendations);

// Recomendaciones personalizadas
router.get('/personalized', authenticateToken, recommendationController.getPersonalizedRecommendations);

// Generar playlist de descubrimiento semanal
router.post('/weekly-discovery', authenticateToken, recommendationController.generateWeeklyDiscovery);

// Generar radio a partir de una canción
router.post('/radio/:cancionId', authenticateToken, validateRadioGeneration, recommendationController.generateRadio);

// Canciones similares
router.get('/similar/:cancionId', authenticateToken, validateObjectId('cancionId'), recommendationController.getSimilarSongs);

// Sugerir usuarios a seguir
router.get('/users/suggest', authenticateToken, recommendationController.suggestUsersToFollow);

// Recomendaciones por género
router.get('/genre/:genero', authenticateToken, recommendationController.getRecommendationsByGenre);

// Recomendaciones por artista
router.get('/artist/:artista', authenticateToken, recommendationController.getRecommendationsByArtist);

// Tendencias musicales
router.get('/trending', authenticateToken, recommendationController.getTrendingMusic);

module.exports = router;

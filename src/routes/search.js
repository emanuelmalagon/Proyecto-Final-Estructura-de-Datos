const express = require('express');
const router = express.Router();
const searchController = require('../controllers/searchController');
const { optionalAuth } = require('../middleware/auth');
const { validateSongSearch } = require('../middleware/validation');

// Búsqueda básica
router.get('/songs', optionalAuth, validateSongSearch, searchController.searchSongs);

// Búsqueda avanzada
router.get('/songs/advanced', optionalAuth, validateSongSearch, searchController.advancedSearch);

// Autocompletado
router.get('/autocomplete', optionalAuth, searchController.autocomplete);

// Búsqueda por características musicales
router.get('/songs/features', optionalAuth, searchController.searchByFeatures);

// Canciones populares
router.get('/songs/popular', optionalAuth, searchController.getPopularSongs);

// Géneros disponibles
router.get('/genres', optionalAuth, searchController.getGenres);

// Artistas populares
router.get('/artists/popular', optionalAuth, searchController.getPopularArtists);

module.exports = router;

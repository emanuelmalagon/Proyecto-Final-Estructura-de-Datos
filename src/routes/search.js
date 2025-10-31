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

// ==================== TRIE Autocompletado (RF-023, RF-024) ====================

// RF-023: Inicializar Trie para autocompletado
router.post('/trie/initialize', optionalAuth, searchController.inicializarTrie);

// RF-024: Buscar palabras por prefijo usando Trie
router.get('/trie/buscar-prefijo', optionalAuth, searchController.buscarPorPrefijo);

// RF-024: Autocompletado usando Trie
router.get('/trie/autocompletar', optionalAuth, searchController.autocompletarTrie);

// RF-023: Obtener estadísticas del Trie
router.get('/trie/stats', optionalAuth, searchController.obtenerEstadisticasTrie);

// RF-023: Verificar si una palabra existe en el Trie
router.get('/trie/verificar/:palabra', optionalAuth, searchController.verificarPalabra);

module.exports = router;

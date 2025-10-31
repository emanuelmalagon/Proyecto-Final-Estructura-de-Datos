const express = require('express');
const router = express.Router();
const playlistController = require('../controllers/playlistController');
const { authenticateToken, requireOwnershipOrAdmin } = require('../middleware/auth');
const { 
  validatePlaylistCreation, 
  validateObjectId, 
  validateRadioGeneration 
} = require('../middleware/validation');

// Crear playlist
router.post('/', authenticateToken, validatePlaylistCreation, playlistController.createPlaylist);

// Obtener playlists del usuario
router.get('/my', authenticateToken, playlistController.getUserPlaylists);

// Obtener playlist por ID
router.get('/:playlistId', authenticateToken, validateObjectId('playlistId'), playlistController.getPlaylistById);

// Actualizar playlist
router.put('/:playlistId', authenticateToken, validateObjectId('playlistId'), requireOwnershipOrAdmin('creador'), playlistController.updatePlaylist);

// Eliminar playlist
router.delete('/:playlistId', authenticateToken, validateObjectId('playlistId'), requireOwnershipOrAdmin('creador'), playlistController.deletePlaylist);

// Agregar canción a playlist
router.post('/:playlistId/songs', authenticateToken, validateObjectId('playlistId'), requireOwnershipOrAdmin('creador'), playlistController.addSongToPlaylist);

// Remover canción de playlist
router.delete('/:playlistId/songs', authenticateToken, validateObjectId('playlistId'), requireOwnershipOrAdmin('creador'), playlistController.removeSongFromPlaylist);

// Reordenar canciones en playlist
router.put('/:playlistId/reorder', authenticateToken, validateObjectId('playlistId'), requireOwnershipOrAdmin('creador'), playlistController.reorderPlaylistSongs);

// Generar playlist de descubrimiento semanal
router.post('/weekly-discovery', authenticateToken, playlistController.generateWeeklyDiscovery);

// Generar radio
router.post('/radio/:cancionId', authenticateToken, validateRadioGeneration, playlistController.generateRadio);

// Playlists públicas
router.get('/public', authenticateToken, playlistController.getPublicPlaylists);

// Buscar playlists
router.get('/search', authenticateToken, playlistController.searchPlaylists);

module.exports = router;

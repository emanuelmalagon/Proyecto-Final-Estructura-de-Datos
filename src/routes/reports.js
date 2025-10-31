const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const { validateReportGeneration } = require('../middleware/validation');

// Generar reporte de favoritos del usuario
router.post('/favorites', authenticateToken, validateReportGeneration, reportController.generateFavoritesReport);

// Generar reporte de actividad del usuario
router.post('/activity', authenticateToken, reportController.generateActivityReport);

// Generar reporte de canciones populares (solo administradores)
router.post('/popular-songs', authenticateToken, requireAdmin, reportController.generatePopularSongsReport);

// Descargar reporte
router.get('/download/:filename', authenticateToken, reportController.downloadReport);

// Obtener reportes del usuario
router.get('/my', authenticateToken, reportController.getUserReports);

// Eliminar reporte
router.delete('/:filename', authenticateToken, reportController.deleteReport);

// Limpiar reportes antiguos (solo administradores)
router.delete('/cleanup', authenticateToken, requireAdmin, reportController.cleanupOldReports);

// Estadísticas de reportes (solo administradores)
router.get('/stats', authenticateToken, requireAdmin, reportController.getReportStats);

module.exports = router;

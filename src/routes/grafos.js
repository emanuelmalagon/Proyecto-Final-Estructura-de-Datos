const express = require('express');
const { param, query, body } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const GrafoController = require('../controllers/grafoController');

const router = express.Router();

// Aplicar autenticación a todas las rutas
router.use(authenticateToken);

// ==================== GRAFO DE SIMILITUD ====================

// RF-019: Inicializar Grafo de Similitud
router.post('/similitud/initialize', GrafoController.inicializarGrafoSimilitud);

// RF-020: Encontrar canciones similares usando Dijkstra
router.get('/similitud/similares/:cancionId', [
  param('cancionId')
    .isMongoId()
    .withMessage('ID de canción inválido'),
  query('limite')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Límite debe estar entre 1 y 50')
], GrafoController.encontrarCancionesSimilares);

// RF-020: Encontrar camino más corto entre canciones
router.get('/similitud/camino/:cancionInicioId/:cancionDestinoId', [
  param('cancionInicioId')
    .isMongoId()
    .withMessage('ID de canción de inicio inválido'),
  param('cancionDestinoId')
    .isMongoId()
    .withMessage('ID de canción de destino inválido')
], GrafoController.encontrarCaminoMasCorto);

// RF-017: Obtener vecinos de una canción
router.get('/similitud/vecinos/:cancionId', [
  param('cancionId')
    .isMongoId()
    .withMessage('ID de canción inválido')
], GrafoController.obtenerVecinosCancion);

// RF-019: Obtener estadísticas del Grafo de Similitud
router.get('/similitud/stats', GrafoController.obtenerEstadisticasSimilitud);

// RF-019: Verificar que el grafo es no dirigido (simétrico)
router.get('/similitud/verificar-no-dirigido', GrafoController.verificarGrafoNoDirigido);

// RF-018: Demostrar funcionamiento de hashCode() de Cancion
router.get('/similitud/hashcode/:cancionId', [
  param('cancionId')
    .isMongoId()
    .withMessage('ID de canción inválido')
], GrafoController.demostrarHashCodeCancion);

// RF-018: Comparar canciones usando equals()
router.post('/similitud/compare', [
  body('cancionId1')
    .isMongoId()
    .withMessage('Primer ID de canción inválido'),
  body('cancionId2')
    .isMongoId()
    .withMessage('Segundo ID de canción inválido')
], GrafoController.compararCanciones);

// ==================== GRAFO SOCIAL ====================

// RF-021: Inicializar Grafo Social
router.post('/social/initialize', GrafoController.inicializarGrafoSocial);

// RF-022: Encontrar amigos de amigos usando BFS
router.get('/social/amigos-de-amigos/:usuarioId', [
  param('usuarioId')
    .isMongoId()
    .withMessage('ID de usuario inválido'),
  query('nivelMaximo')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('Nivel máximo debe estar entre 1 y 5')
], GrafoController.encontrarAmigosDeAmigos);

// RF-022: Encontrar camino más corto entre usuarios
router.get('/social/camino/:usuarioInicioId/:usuarioDestinoId', [
  param('usuarioInicioId')
    .isMongoId()
    .withMessage('ID de usuario de inicio inválido'),
  param('usuarioDestinoId')
    .isMongoId()
    .withMessage('ID de usuario de destino inválido')
], GrafoController.encontrarCaminoMasCortoUsuarios);

// RF-021: Obtener amigos directos de un usuario
router.get('/social/amigos-directos/:usuarioId', [
  param('usuarioId')
    .isMongoId()
    .withMessage('ID de usuario inválido')
], GrafoController.obtenerAmigosDirectos);

// RF-022: Obtener sugerencias de amigos
router.get('/social/sugerencias-amigos/:usuarioId', [
  param('usuarioId')
    .isMongoId()
    .withMessage('ID de usuario inválido'),
  query('limite')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Límite debe estar entre 1 y 50')
], GrafoController.obtenerSugerenciasAmigos);

// RF-021: Obtener estadísticas del Grafo Social
router.get('/social/stats', GrafoController.obtenerEstadisticasSocial);

// RF-021: Verificar que el grafo social es no dirigido (simétrico)
router.get('/social/verificar-no-dirigido', GrafoController.verificarGrafoSocialNoDirigido);

// RF-022: Obtener componentes conexos (comunidades)
router.get('/social/componentes-conexos', GrafoController.obtenerComponentesConexos);

// RF-022: Obtener usuarios más influyentes
router.get('/social/usuarios-influyentes', [
  query('limite')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Límite debe estar entre 1 y 100')
], GrafoController.obtenerUsuariosMasInfluyentes);

module.exports = router;

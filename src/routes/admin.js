const express = require('express');
const multer = require('multer');
const { body, param, query } = require('express-validator');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const AdminController = require('../controllers/adminController');

const router = express.Router();

// Configuración de multer para carga de archivos
const upload = multer({
  dest: 'uploads/temp/',
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB máximo
  },
  fileFilter: (req, file, cb) => {
    // Permitir solo archivos de texto
    if (file.mimetype === 'text/plain' || file.originalname.endsWith('.txt')) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten archivos de texto (.txt)'), false);
    }
  }
});

// Aplicar autenticación y autorización de administrador a todas las rutas
router.use(authenticateToken, requireAdmin);

// RF-010: Gestión del catálogo de canciones
// Crear nueva canción
router.post('/songs', [
  body('titulo')
    .notEmpty()
    .withMessage('El título es requerido')
    .isLength({ max: 100 })
    .withMessage('El título no puede exceder 100 caracteres'),
  body('artista')
    .notEmpty()
    .withMessage('El artista es requerido')
    .isLength({ max: 100 })
    .withMessage('El nombre del artista no puede exceder 100 caracteres'),
  body('genero')
    .notEmpty()
    .withMessage('El género es requerido')
    .isLength({ max: 50 })
    .withMessage('El género no puede exceder 50 caracteres'),
  body('año')
    .isInt({ min: 1900, max: new Date().getFullYear() + 1 })
    .withMessage('El año debe ser válido'),
  body('duracion')
    .isInt({ min: 1 })
    .withMessage('La duración debe ser mayor a 0 segundos'),
  body('urlAudio')
    .notEmpty()
    .withMessage('La URL del audio es requerida'),
  body('album')
    .optional()
    .isLength({ max: 100 })
    .withMessage('El nombre del álbum no puede exceder 100 caracteres'),
  body('subgenero')
    .optional()
    .isLength({ max: 50 })
    .withMessage('El subgénero no puede exceder 50 caracteres'),
  body('urlImagen')
    .optional()
    .isURL()
    .withMessage('La URL de la imagen debe ser válida'),
  body('letra')
    .optional()
    .isLength({ max: 10000 })
    .withMessage('La letra no puede exceder 10000 caracteres'),
  body('tags')
    .optional()
    .isArray()
    .withMessage('Los tags deben ser un array'),
  body('caracteristicas.tempo')
    .optional()
    .isInt({ min: 0, max: 300 })
    .withMessage('El tempo debe estar entre 0 y 300 BPM'),
  body('caracteristicas.energia')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('La energía debe estar entre 0 y 1'),
  body('caracteristicas.valencia')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('La valencia debe estar entre 0 y 1'),
  body('caracteristicas.danceability')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('La danceability debe estar entre 0 y 1'),
  body('caracteristicas.instrumentalness')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('La instrumentalness debe estar entre 0 y 1'),
  body('caracteristicas.acousticness')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('La acousticness debe estar entre 0 y 1'),
  body('caracteristicas.loudness')
    .optional()
    .isFloat({ min: -60, max: 0 })
    .withMessage('El loudness debe estar entre -60 y 0 dB'),
  body('estado')
    .optional()
    .isIn(['activo', 'inactivo', 'pendiente_revision'])
    .withMessage('El estado debe ser activo, inactivo o pendiente_revision')
], AdminController.crearCancion);

// Obtener todas las canciones con filtros y paginación
router.get('/songs', [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('La página debe ser un número mayor a 0'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('El límite debe estar entre 1 y 100'),
  query('search')
    .optional()
    .isLength({ max: 100 })
    .withMessage('La búsqueda no puede exceder 100 caracteres'),
  query('genero')
    .optional()
    .isLength({ max: 50 })
    .withMessage('El género no puede exceder 50 caracteres'),
  query('artista')
    .optional()
    .isLength({ max: 100 })
    .withMessage('El artista no puede exceder 100 caracteres'),
  query('estado')
    .optional()
    .isIn(['activo', 'inactivo', 'pendiente_revision'])
    .withMessage('El estado debe ser activo, inactivo o pendiente_revision'),
  query('sortBy')
    .optional()
    .isIn(['titulo', 'artista', 'genero', 'año', 'popularidad', 'reproducciones', 'fechaSubida'])
    .withMessage('Campo de ordenamiento inválido'),
  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('El orden debe ser asc o desc')
], AdminController.obtenerCanciones);

// Obtener canción por ID
router.get('/songs/:id', [
  param('id')
    .isMongoId()
    .withMessage('ID de canción inválido')
], AdminController.obtenerCancion);

// Actualizar canción
router.put('/songs/:id', [
  param('id')
    .isMongoId()
    .withMessage('ID de canción inválido'),
  body('titulo')
    .optional()
    .isLength({ max: 100 })
    .withMessage('El título no puede exceder 100 caracteres'),
  body('artista')
    .optional()
    .isLength({ max: 100 })
    .withMessage('El nombre del artista no puede exceder 100 caracteres'),
  body('genero')
    .optional()
    .isLength({ max: 50 })
    .withMessage('El género no puede exceder 50 caracteres'),
  body('año')
    .optional()
    .isInt({ min: 1900, max: new Date().getFullYear() + 1 })
    .withMessage('El año debe ser válido'),
  body('duracion')
    .optional()
    .isInt({ min: 1 })
    .withMessage('La duración debe ser mayor a 0 segundos'),
  body('urlAudio')
    .optional()
    .notEmpty()
    .withMessage('La URL del audio no puede estar vacía'),
  body('album')
    .optional()
    .isLength({ max: 100 })
    .withMessage('El nombre del álbum no puede exceder 100 caracteres'),
  body('subgenero')
    .optional()
    .isLength({ max: 50 })
    .withMessage('El subgénero no puede exceder 50 caracteres'),
  body('urlImagen')
    .optional()
    .isURL()
    .withMessage('La URL de la imagen debe ser válida'),
  body('letra')
    .optional()
    .isLength({ max: 10000 })
    .withMessage('La letra no puede exceder 10000 caracteres'),
  body('tags')
    .optional()
    .isArray()
    .withMessage('Los tags deben ser un array'),
  body('estado')
    .optional()
    .isIn(['activo', 'inactivo', 'pendiente_revision'])
    .withMessage('El estado debe ser activo, inactivo o pendiente_revision')
], AdminController.actualizarCancion);

// Eliminar canción
router.delete('/songs/:id', [
  param('id')
    .isMongoId()
    .withMessage('ID de canción inválido')
], AdminController.eliminarCancion);

// RF-011: Gestión de usuarios
// Obtener todos los usuarios con filtros y paginación
router.get('/users', [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('La página debe ser un número mayor a 0'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('El límite debe estar entre 1 y 100'),
  query('search')
    .optional()
    .isLength({ max: 100 })
    .withMessage('La búsqueda no puede exceder 100 caracteres'),
  query('role')
    .optional()
    .isIn(['usuario', 'administrador'])
    .withMessage('El rol debe ser usuario o administrador'),
  query('activo')
    .optional()
    .isBoolean()
    .withMessage('El estado activo debe ser true o false'),
  query('sortBy')
    .optional()
    .isIn(['username', 'email', 'role', 'activo', 'createdAt', 'ultimaActividad'])
    .withMessage('Campo de ordenamiento inválido'),
  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('El orden debe ser asc o desc')
], AdminController.obtenerUsuarios);

// Obtener usuario por ID
router.get('/users/:id', [
  param('id')
    .isMongoId()
    .withMessage('ID de usuario inválido')
], AdminController.obtenerUsuario);

// Eliminar usuario
router.delete('/users/:id', [
  param('id')
    .isMongoId()
    .withMessage('ID de usuario inválido')
], AdminController.eliminarUsuario);

// Activar/Desactivar usuario
router.patch('/users/:id/toggle-active', [
  param('id')
    .isMongoId()
    .withMessage('ID de usuario inválido'),
  body('activo')
    .isBoolean()
    .withMessage('El estado activo debe ser true o false')
], AdminController.toggleUsuarioActivo);

// RF-012: Carga masiva de canciones
router.post('/songs/bulk-upload', upload.single('file'), AdminController.cargarCancionesMasivamente);

// Estadísticas del sistema
router.get('/stats', AdminController.obtenerEstadisticas);

module.exports = router;

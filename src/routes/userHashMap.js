const express = require('express');
const { body, param, query } = require('express-validator');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const UserHashMapController = require('../controllers/userHashMapController');

const router = express.Router();

// Aplicar autenticación a todas las rutas
router.use(authenticateToken);

// Inicializar HashMap de usuarios
router.post('/initialize', UserHashMapController.initializeHashMap);

// RF-014: Obtener usuario por username con acceso O(1)
router.get('/username/:username', [
  param('username')
    .notEmpty()
    .withMessage('Username es requerido')
    .isLength({ min: 3, max: 30 })
    .withMessage('Username debe tener entre 3 y 30 caracteres')
], UserHashMapController.getUserByUsername);

// RF-014: Verificar existencia de usuario con acceso O(1)
router.get('/exists/:username', [
  param('username')
    .notEmpty()
    .withMessage('Username es requerido')
    .isLength({ min: 3, max: 30 })
    .withMessage('Username debe tener entre 3 y 30 caracteres')
], UserHashMapController.checkUserExists);

// RF-015: Comparar usuarios usando equals()
router.post('/compare', [
  body('username1')
    .notEmpty()
    .withMessage('Primer username es requerido')
    .isLength({ min: 3, max: 30 })
    .withMessage('Primer username debe tener entre 3 y 30 caracteres'),
  body('username2')
    .notEmpty()
    .withMessage('Segundo username es requerido')
    .isLength({ min: 3, max: 30 })
    .withMessage('Segundo username debe tener entre 3 y 30 caracteres')
], UserHashMapController.compareUsers);

// RF-014: Obtener estadísticas del HashMap
router.get('/stats', UserHashMapController.getHashMapStats);

// RF-014: Buscar usuarios por patrón
router.get('/search', [
  query('pattern')
    .notEmpty()
    .withMessage('Patrón de búsqueda es requerido')
    .isLength({ min: 1, max: 50 })
    .withMessage('Patrón debe tener entre 1 y 50 caracteres')
], UserHashMapController.searchUsersByPattern);

// RF-014: Obtener usuarios por rango de hash
router.get('/hash-range', [
  query('minHash')
    .isInt()
    .withMessage('minHash debe ser un número entero'),
  query('maxHash')
    .isInt()
    .withMessage('maxHash debe ser un número entero')
], UserHashMapController.getUsersByHashRange);

// RF-014: Obtener usuarios más activos
router.get('/top-active', [
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Límite debe estar entre 1 y 100')
], UserHashMapController.getTopActiveUsers);

// RF-014: Sincronizar HashMap con base de datos
router.post('/sync', UserHashMapController.syncHashMap);

// RF-014: Obtener todos los usuarios del HashMap
router.get('/all', [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('La página debe ser un número mayor a 0'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('El límite debe estar entre 1 y 100')
], UserHashMapController.getAllUsersFromHashMap);

// RF-015: Demostrar funcionamiento de hashCode()
router.get('/hash/:username', [
  param('username')
    .notEmpty()
    .withMessage('Username es requerido')
    .isLength({ min: 3, max: 30 })
    .withMessage('Username debe tener entre 3 y 30 caracteres')
], UserHashMapController.demonstrateHashCode);

module.exports = router;


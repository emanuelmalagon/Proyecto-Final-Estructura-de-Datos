const { body, param, query, validationResult } = require('express-validator');

// Middleware para manejar errores de validación
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Datos de entrada inválidos',
      errors: errors.array().map(error => ({
        field: error.path,
        message: error.msg,
        value: error.value
      }))
    });
  }
  next();
};

// Validaciones para registro de usuario
const validateUserRegistration = [
  body('username')
    .trim()
    .isLength({ min: 3, max: 30 })
    .withMessage('El nombre de usuario debe tener entre 3 y 30 caracteres')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('El nombre de usuario solo puede contener letras, números y guiones bajos'),
  
  body('email')
    .isEmail()
    .withMessage('Debe proporcionar un email válido')
    .normalizeEmail(),
  
  body('password')
    .isLength({ min: 6 })
    .withMessage('La contraseña debe tener al menos 6 caracteres')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('La contraseña debe contener al menos una letra minúscula, una mayúscula y un número'),
  
  body('profile.nombre')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('El nombre no puede exceder 50 caracteres'),
  
  body('profile.bio')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('La biografía no puede exceder 500 caracteres'),
  
  body('profile.generosFavoritos')
    .optional()
    .isArray()
    .withMessage('Los géneros favoritos deben ser un array'),
  
  body('profile.generosFavoritos.*')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Cada género no puede exceder 50 caracteres'),
  
  handleValidationErrors
];

// Validaciones para login
const validateUserLogin = [
  body('email')
    .isEmail()
    .withMessage('Debe proporcionar un email válido')
    .normalizeEmail(),
  
  body('password')
    .notEmpty()
    .withMessage('La contraseña es requerida'),
  
  handleValidationErrors
];

// Validaciones para actualización de perfil
const validateProfileUpdate = [
  body('profile.nombre')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('El nombre no puede exceder 50 caracteres'),
  
  body('profile.bio')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('La biografía no puede exceder 500 caracteres'),
  
  body('profile.generosFavoritos')
    .optional()
    .isArray()
    .withMessage('Los géneros favoritos deben ser un array'),
  
  body('profile.generosFavoritos.*')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Cada género no puede exceder 50 caracteres'),
  
  body('profile.fechaNacimiento')
    .optional()
    .isISO8601()
    .withMessage('La fecha de nacimiento debe ser válida'),
  
  body('configuracion.privacidad')
    .optional()
    .isIn(['publico', 'privado', 'solo_amigos'])
    .withMessage('La privacidad debe ser: publico, privado o solo_amigos'),
  
  handleValidationErrors
];

// Validaciones para búsqueda de canciones
const validateSongSearch = [
  query('q')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('El término de búsqueda debe tener entre 1 y 100 caracteres'),
  
  query('artista')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('El nombre del artista no puede exceder 100 caracteres'),
  
  query('genero')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('El género no puede exceder 50 caracteres'),
  
  query('año')
    .optional()
    .isInt({ min: 1900, max: new Date().getFullYear() + 1 })
    .withMessage('El año debe ser válido'),
  
  query('añoDesde')
    .optional()
    .isInt({ min: 1900, max: new Date().getFullYear() + 1 })
    .withMessage('El año desde debe ser válido'),
  
  query('añoHasta')
    .optional()
    .isInt({ min: 1900, max: new Date().getFullYear() + 1 })
    .withMessage('El año hasta debe ser válido'),
  
  query('operador')
    .optional()
    .isIn(['AND', 'OR'])
    .withMessage('El operador debe ser AND u OR'),
  
  query('limite')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('El límite debe estar entre 1 y 100'),
  
  query('pagina')
    .optional()
    .isInt({ min: 1 })
    .withMessage('La página debe ser mayor a 0'),
  
  handleValidationErrors
];

// Validaciones para playlist
const validatePlaylistCreation = [
  body('nombre')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('El nombre de la playlist debe tener entre 1 y 100 caracteres'),
  
  body('descripcion')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('La descripción no puede exceder 500 caracteres'),
  
  body('configuracion.esPublica')
    .optional()
    .isBoolean()
    .withMessage('esPublica debe ser un valor booleano'),
  
  body('configuracion.permiteColaboracion')
    .optional()
    .isBoolean()
    .withMessage('permiteColaboracion debe ser un valor booleano'),
  
  body('configuracion.ordenReproduccion')
    .optional()
    .isIn(['secuencial', 'aleatorio', 'reproduccion_por_popularidad'])
    .withMessage('El orden de reproducción debe ser: secuencial, aleatorio o reproduccion_por_popularidad'),
  
  body('tags')
    .optional()
    .isArray()
    .withMessage('Los tags deben ser un array'),
  
  body('tags.*')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Cada tag no puede exceder 50 caracteres'),
  
  handleValidationErrors
];

// Validaciones para parámetros de ID
const validateObjectId = (paramName = 'id') => [
  param(paramName)
    .isMongoId()
    .withMessage(`El ${paramName} debe ser un ID válido de MongoDB`),
  
  handleValidationErrors
];

// Validaciones para seguir/dejar de seguir usuarios
const validateFollowUser = [
  param('userId')
    .isMongoId()
    .withMessage('El ID del usuario debe ser válido'),
  
  handleValidationErrors
];

// Validaciones para agregar canción a favoritos
const validateAddToFavorites = [
  param('cancionId')
    .isMongoId()
    .withMessage('El ID de la canción debe ser válido'),
  
  handleValidationErrors
];

// Validaciones para generación de radio
const validateRadioGeneration = [
  param('cancionId')
    .isMongoId()
    .withMessage('El ID de la canción debe ser válido'),
  
  query('limite')
    .optional()
    .isInt({ min: 5, max: 50 })
    .withMessage('El límite debe estar entre 5 y 50 canciones'),
  
  handleValidationErrors
];

// Validaciones para reportes
const validateReportGeneration = [
  query('formato')
    .optional()
    .isIn(['csv', 'json'])
    .withMessage('El formato debe ser csv o json'),
  
  query('incluirHistorial')
    .optional()
    .isBoolean()
    .withMessage('incluirHistorial debe ser un valor booleano'),
  
  handleValidationErrors
];

module.exports = {
  handleValidationErrors,
  validateUserRegistration,
  validateUserLogin,
  validateProfileUpdate,
  validateSongSearch,
  validatePlaylistCreation,
  validateObjectId,
  validateFollowUser,
  validateAddToFavorites,
  validateRadioGeneration,
  validateReportGeneration
};

const Cancion = require('../models/Cancion');
const User = require('../models/User');
const fs = require('fs');
const path = require('path');
const { validationResult } = require('express-validator');

// RF-010: Gestión del catálogo de canciones (CRUD)
class AdminController {
  
  // Crear nueva canción
  static async crearCancion(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Errores de validación',
          errors: errors.array()
        });
      }

      const cancionData = {
        ...req.body,
        subidoPor: req.user._id
      };

      const cancion = new Cancion(cancionData);
      await cancion.save();

      res.status(201).json({
        success: true,
        message: 'Canción creada exitosamente',
        data: cancion
      });
    } catch (error) {
      console.error('Error al crear canción:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Obtener todas las canciones con paginación y filtros
  static async obtenerCanciones(req, res) {
    try {
      const {
        page = 1,
        limit = 20,
        search = '',
        genero = '',
        artista = '',
        estado = '',
        sortBy = 'fechaSubida',
        sortOrder = 'desc'
      } = req.query;

      const query = {};
      
      // Filtros
      if (search) {
        query.$or = [
          { titulo: { $regex: search, $options: 'i' } },
          { artista: { $regex: search, $options: 'i' } },
          { album: { $regex: search, $options: 'i' } }
        ];
      }
      
      if (genero) query.genero = genero;
      if (artista) query.artista = { $regex: artista, $options: 'i' };
      if (estado) query.estado = estado;

      const sortOptions = {};
      sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

      const skip = (parseInt(page) - 1) * parseInt(limit);

      const [canciones, total] = await Promise.all([
        Cancion.find(query)
          .populate('subidoPor', 'username email')
          .sort(sortOptions)
          .skip(skip)
          .limit(parseInt(limit)),
        Cancion.countDocuments(query)
      ]);

      res.json({
        success: true,
        data: {
          canciones,
          pagination: {
            currentPage: parseInt(page),
            totalPages: Math.ceil(total / parseInt(limit)),
            totalItems: total,
            itemsPerPage: parseInt(limit)
          }
        }
      });
    } catch (error) {
      console.error('Error al obtener canciones:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  // Obtener canción por ID
  static async obtenerCancion(req, res) {
    try {
      const { id } = req.params;
      const cancion = await Cancion.findById(id).populate('subidoPor', 'username email');
      
      if (!cancion) {
        return res.status(404).json({
          success: false,
          message: 'Canción no encontrada'
        });
      }

      res.json({
        success: true,
        data: cancion
      });
    } catch (error) {
      console.error('Error al obtener canción:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  // Actualizar canción
  static async actualizarCancion(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Errores de validación',
          errors: errors.array()
        });
      }

      const { id } = req.params;
      const cancion = await Cancion.findById(id);
      
      if (!cancion) {
        return res.status(404).json({
          success: false,
          message: 'Canción no encontrada'
        });
      }

      Object.assign(cancion, req.body);
      await cancion.save();

      res.json({
        success: true,
        message: 'Canción actualizada exitosamente',
        data: cancion
      });
    } catch (error) {
      console.error('Error al actualizar canción:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  // Eliminar canción
  static async eliminarCancion(req, res) {
    try {
      const { id } = req.params;
      const cancion = await Cancion.findById(id);
      
      if (!cancion) {
        return res.status(404).json({
          success: false,
          message: 'Canción no encontrada'
        });
      }

      await Cancion.findByIdAndDelete(id);

      res.json({
        success: true,
        message: 'Canción eliminada exitosamente'
      });
    } catch (error) {
      console.error('Error al eliminar canción:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  // RF-011: Gestión de usuarios
  // Obtener todos los usuarios con paginación y filtros
  static async obtenerUsuarios(req, res) {
    try {
      const {
        page = 1,
        limit = 20,
        search = '',
        role = '',
        activo = '',
        sortBy = 'createdAt',
        sortOrder = 'desc'
      } = req.query;

      const query = {};
      
      // Filtros
      if (search) {
        query.$or = [
          { username: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } },
          { 'profile.nombre': { $regex: search, $options: 'i' } }
        ];
      }
      
      if (role) query.role = role;
      if (activo !== '') query.activo = activo === 'true';

      const sortOptions = {};
      sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

      const skip = (parseInt(page) - 1) * parseInt(limit);

      const [usuarios, total] = await Promise.all([
        User.find(query)
          .select('-password')
          .sort(sortOptions)
          .skip(skip)
          .limit(parseInt(limit)),
        User.countDocuments(query)
      ]);

      res.json({
        success: true,
        data: {
          usuarios,
          pagination: {
            currentPage: parseInt(page),
            totalPages: Math.ceil(total / parseInt(limit)),
            totalItems: total,
            itemsPerPage: parseInt(limit)
          }
        }
      });
    } catch (error) {
      console.error('Error al obtener usuarios:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  // Obtener usuario por ID
  static async obtenerUsuario(req, res) {
    try {
      const { id } = req.params;
      const usuario = await User.findById(id).select('-password');
      
      if (!usuario) {
        return res.status(404).json({
          success: false,
          message: 'Usuario no encontrado'
        });
      }

      res.json({
        success: true,
        data: usuario
      });
    } catch (error) {
      console.error('Error al obtener usuario:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  // Eliminar usuario
  static async eliminarUsuario(req, res) {
    try {
      const { id } = req.params;
      
      // No permitir eliminar el propio usuario administrador
      if (id === req.user._id.toString()) {
        return res.status(400).json({
          success: false,
          message: 'No puedes eliminar tu propia cuenta'
        });
      }

      const usuario = await User.findById(id);
      
      if (!usuario) {
        return res.status(404).json({
          success: false,
          message: 'Usuario no encontrado'
        });
      }

      // Verificar si es administrador
      if (usuario.role === 'administrador') {
        return res.status(400).json({
          success: false,
          message: 'No se puede eliminar a otro administrador'
        });
      }

      await User.findByIdAndDelete(id);

      res.json({
        success: true,
        message: 'Usuario eliminado exitosamente'
      });
    } catch (error) {
      console.error('Error al eliminar usuario:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  // Activar/Desactivar usuario
  static async toggleUsuarioActivo(req, res) {
    try {
      const { id } = req.params;
      const { activo } = req.body;
      
      // No permitir desactivar el propio usuario administrador
      if (id === req.user._id.toString() && activo === false) {
        return res.status(400).json({
          success: false,
          message: 'No puedes desactivar tu propia cuenta'
        });
      }

      const usuario = await User.findById(id);
      
      if (!usuario) {
        return res.status(404).json({
          success: false,
          message: 'Usuario no encontrado'
        });
      }

      usuario.activo = activo;
      await usuario.save();

      res.json({
        success: true,
        message: `Usuario ${activo ? 'activado' : 'desactivado'} exitosamente`,
        data: { activo: usuario.activo }
      });
    } catch (error) {
      console.error('Error al cambiar estado del usuario:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  // RF-012: Carga masiva de canciones desde archivo de texto
  static async cargarCancionesMasivamente(req, res) {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'Archivo requerido'
        });
      }

      const filePath = req.file.path;
      const fileContent = fs.readFileSync(filePath, 'utf8');
      const lines = fileContent.split('\n').filter(line => line.trim());
      
      const canciones = [];
      const errores = [];
      
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        try {
          // Formato esperado: titulo|artista|album|genero|año|duracion|urlAudio
          const parts = line.split('|');
          
          if (parts.length < 6) {
            errores.push(`Línea ${i + 1}: Formato incorrecto. Se esperan al menos 6 campos separados por |`);
            continue;
          }

          const cancionData = {
            titulo: parts[0].trim(),
            artista: parts[1].trim(),
            album: parts[2].trim() || undefined,
            genero: parts[3].trim(),
            año: parseInt(parts[4]),
            duracion: parseInt(parts[5]),
            urlAudio: parts[6] ? parts[6].trim() : '',
            subidoPor: req.user._id,
            estado: 'activo'
          };

          // Validaciones básicas
          if (!cancionData.titulo || !cancionData.artista || !cancionData.genero) {
            errores.push(`Línea ${i + 1}: Título, artista y género son requeridos`);
            continue;
          }

          if (isNaN(cancionData.año) || cancionData.año < 1900 || cancionData.año > new Date().getFullYear() + 1) {
            errores.push(`Línea ${i + 1}: Año inválido`);
            continue;
          }

          if (isNaN(cancionData.duracion) || cancionData.duracion <= 0) {
            errores.push(`Línea ${i + 1}: Duración inválida`);
            continue;
          }

          canciones.push(cancionData);
        } catch (error) {
          errores.push(`Línea ${i + 1}: Error al procesar - ${error.message}`);
        }
      }

      // Eliminar archivo temporal
      fs.unlinkSync(filePath);

      if (canciones.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'No se encontraron canciones válidas en el archivo',
          errores
        });
      }

      // Insertar canciones en lote
      const cancionesCreadas = await Cancion.insertMany(canciones, { ordered: false });

      res.json({
        success: true,
        message: `Carga masiva completada. ${cancionesCreadas.length} canciones creadas`,
        data: {
          totalProcesadas: lines.length,
          cancionesCreadas: cancionesCreadas.length,
          errores: errores.length,
          detallesErrores: errores
        }
      });
    } catch (error) {
      console.error('Error en carga masiva:', error);
      
      // Limpiar archivo temporal si existe
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Obtener estadísticas del sistema
  static async obtenerEstadisticas(req, res) {
    try {
      const [
        totalUsuarios,
        totalCanciones,
        usuariosActivos,
        cancionesActivas,
        cancionesPorGenero,
        usuariosPorRol,
        cancionesRecientes
      ] = await Promise.all([
        User.countDocuments(),
        Cancion.countDocuments(),
        User.countDocuments({ activo: true }),
        Cancion.countDocuments({ estado: 'activo' }),
        Cancion.aggregate([
          { $match: { estado: 'activo' } },
          { $group: { _id: '$genero', count: { $sum: 1 } } },
          { $sort: { count: -1 } }
        ]),
        User.aggregate([
          { $group: { _id: '$role', count: { $sum: 1 } } }
        ]),
        Cancion.find({ estado: 'activo' })
          .sort({ fechaSubida: -1 })
          .limit(5)
          .select('titulo artista genero fechaSubida')
      ]);

      res.json({
        success: true,
        data: {
          usuarios: {
            total: totalUsuarios,
            activos: usuariosActivos,
            inactivos: totalUsuarios - usuariosActivos,
            porRol: usuariosPorRol
          },
          canciones: {
            total: totalCanciones,
            activas: cancionesActivas,
            inactivas: totalCanciones - cancionesActivas,
            porGenero: cancionesPorGenero
          },
          cancionesRecientes
        }
      });
    } catch (error) {
      console.error('Error al obtener estadísticas:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }
}

module.exports = AdminController;

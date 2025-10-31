const Playlist = require('../models/Playlist');
const Cancion = require('../models/Cancion');
const User = require('../models/User');
const recommendationService = require('../services/recommendationService');

// Crear nueva playlist
const createPlaylist = async (req, res) => {
  try {
    const { nombre, descripcion, configuracion, tags } = req.body;
    const creador = req.user._id;

    const playlist = new Playlist({
      nombre,
      descripcion,
      creador,
      configuracion: configuracion || {},
      tags: tags || []
    });

    await playlist.save();

    res.status(201).json({
      success: true,
      message: 'Playlist creada exitosamente',
      data: {
        playlist
      }
    });
  } catch (error) {
    console.error('Error creando playlist:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Obtener playlists del usuario
const getUserPlaylists = async (req, res) => {
  try {
    const userId = req.user._id;
    const { limite = 20, pagina = 1, tipo } = req.query;
    const skip = (pagina - 1) * limite;

    let query = { creador: userId };
    if (tipo) {
      query.tipo = tipo;
    }

    const playlists = await Playlist.find(query)
      .populate('canciones.cancion', 'titulo artista genero duracion urlImagen')
      .sort({ ultimaModificacion: -1 })
      .skip(skip)
      .limit(parseInt(limite));

    const total = await Playlist.countDocuments(query);

    res.json({
      success: true,
      data: {
        playlists,
        paginacion: {
          pagina: parseInt(pagina),
          limite: parseInt(limite),
          total,
          paginas: Math.ceil(total / limite)
        }
      }
    });
  } catch (error) {
    console.error('Error obteniendo playlists:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Obtener playlist por ID
const getPlaylistById = async (req, res) => {
  try {
    const { playlistId } = req.params;

    const playlist = await Playlist.findById(playlistId)
      .populate('creador', 'username profile.nombre profile.avatar')
      .populate('canciones.cancion', 'titulo artista album genero año duracion urlImagen urlAudio');

    if (!playlist) {
      return res.status(404).json({
        success: false,
        message: 'Playlist no encontrada'
      });
    }

    // Verificar permisos de acceso
    if (!playlist.configuracion.esPublica && playlist.creador._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permisos para acceder a esta playlist'
      });
    }

    res.json({
      success: true,
      data: {
        playlist
      }
    });
  } catch (error) {
    console.error('Error obteniendo playlist:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Actualizar playlist
const updatePlaylist = async (req, res) => {
  try {
    const { playlistId } = req.params;
    const { nombre, descripcion, configuracion, tags } = req.body;

    const playlist = await Playlist.findById(playlistId);
    if (!playlist) {
      return res.status(404).json({
        success: false,
        message: 'Playlist no encontrada'
      });
    }

    // Verificar permisos
    if (playlist.creador.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permisos para modificar esta playlist'
      });
    }

    const updateData = {};
    if (nombre !== undefined) updateData.nombre = nombre;
    if (descripcion !== undefined) updateData.descripcion = descripcion;
    if (configuracion !== undefined) updateData.configuracion = configuracion;
    if (tags !== undefined) updateData.tags = tags;

    const playlistActualizada = await Playlist.findByIdAndUpdate(
      playlistId,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      message: 'Playlist actualizada exitosamente',
      data: {
        playlist: playlistActualizada
      }
    });
  } catch (error) {
    console.error('Error actualizando playlist:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Eliminar playlist
const deletePlaylist = async (req, res) => {
  try {
    const { playlistId } = req.params;

    const playlist = await Playlist.findById(playlistId);
    if (!playlist) {
      return res.status(404).json({
        success: false,
        message: 'Playlist no encontrada'
      });
    }

    // Verificar permisos
    if (playlist.creador.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permisos para eliminar esta playlist'
      });
    }

    await Playlist.findByIdAndDelete(playlistId);

    res.json({
      success: true,
      message: 'Playlist eliminada exitosamente'
    });
  } catch (error) {
    console.error('Error eliminando playlist:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Agregar canción a playlist
const addSongToPlaylist = async (req, res) => {
  try {
    const { playlistId } = req.params;
    const { cancionId } = req.body;

    const playlist = await Playlist.findById(playlistId);
    if (!playlist) {
      return res.status(404).json({
        success: false,
        message: 'Playlist no encontrada'
      });
    }

    // Verificar permisos
    if (playlist.creador.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permisos para modificar esta playlist'
      });
    }

    // Verificar si la canción existe
    const cancion = await Cancion.findById(cancionId);
    if (!cancion) {
      return res.status(404).json({
        success: false,
        message: 'Canción no encontrada'
      });
    }

    // Verificar si la canción ya está en la playlist
    const cancionExistente = playlist.canciones.find(
      c => c.cancion.toString() === cancionId
    );

    if (cancionExistente) {
      return res.status(400).json({
        success: false,
        message: 'La canción ya está en la playlist'
      });
    }

    await playlist.agregarCancion(cancionId);
    await playlist.calcularDuracionTotal();

    res.json({
      success: true,
      message: 'Canción agregada a la playlist exitosamente'
    });
  } catch (error) {
    console.error('Error agregando canción a playlist:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Remover canción de playlist
const removeSongFromPlaylist = async (req, res) => {
  try {
    const { playlistId } = req.params;
    const { cancionId } = req.body;

    const playlist = await Playlist.findById(playlistId);
    if (!playlist) {
      return res.status(404).json({
        success: false,
        message: 'Playlist no encontrada'
      });
    }

    // Verificar permisos
    if (playlist.creador.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permisos para modificar esta playlist'
      });
    }

    await playlist.removerCancion(cancionId);
    await playlist.calcularDuracionTotal();

    res.json({
      success: true,
      message: 'Canción removida de la playlist exitosamente'
    });
  } catch (error) {
    console.error('Error removiendo canción de playlist:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Reordenar canciones en playlist
const reorderPlaylistSongs = async (req, res) => {
  try {
    const { playlistId } = req.params;
    const { nuevoOrden } = req.body;

    const playlist = await Playlist.findById(playlistId);
    if (!playlist) {
      return res.status(404).json({
        success: false,
        message: 'Playlist no encontrada'
      });
    }

    // Verificar permisos
    if (playlist.creador.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permisos para modificar esta playlist'
      });
    }

    await playlist.reordenarCanciones(nuevoOrden);

    res.json({
      success: true,
      message: 'Orden de canciones actualizado exitosamente'
    });
  } catch (error) {
    console.error('Error reordenando canciones:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Generar playlist de descubrimiento semanal
const generateWeeklyDiscovery = async (req, res) => {
  try {
    const userId = req.user._id;

    const result = await recommendationService.generateWeeklyDiscovery(userId);

    res.json({
      success: true,
      message: 'Playlist de descubrimiento generada exitosamente',
      data: {
        playlist: result.playlist,
        recomendaciones: result.recommendations
      }
    });
  } catch (error) {
    console.error('Error generando descubrimiento semanal:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Error interno del servidor'
    });
  }
};

// Generar radio a partir de una canción
const generateRadio = async (req, res) => {
  try {
    const { cancionId } = req.params;
    const { limite = 20 } = req.query;

    const result = await recommendationService.generateRadioFromSong(
      cancionId,
      parseInt(limite)
    );

    res.json({
      success: true,
      message: 'Radio generada exitosamente',
      data: {
        cancionInicial: result.cancionInicial,
        colaReproduccion: result.colaReproduccion
      }
    });
  } catch (error) {
    console.error('Error generando radio:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Error interno del servidor'
    });
  }
};

// Obtener playlists públicas
const getPublicPlaylists = async (req, res) => {
  try {
    const { limite = 20, pagina = 1, ordenar = 'recientes' } = req.query;
    const skip = (pagina - 1) * limite;

    let sortCriteria = {};
    switch (ordenar) {
      case 'populares':
        sortCriteria = { 'estadisticas.reproducciones': -1 };
        break;
      case 'me_gusta':
        sortCriteria = { 'estadisticas.meGusta': -1 };
        break;
      case 'seguidores':
        sortCriteria = { 'estadisticas.seguidores': -1 };
        break;
      case 'recientes':
      default:
        sortCriteria = { fechaCreacion: -1 };
        break;
    }

    const playlists = await Playlist.find({
      'configuracion.esPublica': true,
      activa: true
    })
    .populate('creador', 'username profile.nombre profile.avatar')
    .populate('canciones.cancion', 'titulo artista genero duracion urlImagen')
    .sort(sortCriteria)
    .skip(skip)
    .limit(parseInt(limite));

    const total = await Playlist.countDocuments({
      'configuracion.esPublica': true,
      activa: true
    });

    res.json({
      success: true,
      data: {
        playlists,
        paginacion: {
          pagina: parseInt(pagina),
          limite: parseInt(limite),
          total,
          paginas: Math.ceil(total / limite)
        }
      }
    });
  } catch (error) {
    console.error('Error obteniendo playlists públicas:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Buscar playlists
const searchPlaylists = async (req, res) => {
  try {
    const { q, limite = 20, pagina = 1 } = req.query;
    const skip = (pagina - 1) * limite;

    if (!q || q.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'El término de búsqueda debe tener al menos 2 caracteres'
      });
    }

    const query = {
      $text: { $search: q },
      'configuracion.esPublica': true,
      activa: true
    };

    const playlists = await Playlist.find(query)
      .populate('creador', 'username profile.nombre profile.avatar')
      .populate('canciones.cancion', 'titulo artista genero duracion urlImagen')
      .sort({ score: { $meta: 'textScore' } })
      .skip(skip)
      .limit(parseInt(limite));

    const total = await Playlist.countDocuments(query);

    res.json({
      success: true,
      data: {
        playlists,
        paginacion: {
          pagina: parseInt(pagina),
          limite: parseInt(limite),
          total,
          paginas: Math.ceil(total / limite)
        }
      }
    });
  } catch (error) {
    console.error('Error buscando playlists:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

module.exports = {
  createPlaylist,
  getUserPlaylists,
  getPlaylistById,
  updatePlaylist,
  deletePlaylist,
  addSongToPlaylist,
  removeSongFromPlaylist,
  reorderPlaylistSongs,
  generateWeeklyDiscovery,
  generateRadio,
  getPublicPlaylists,
  searchPlaylists
};

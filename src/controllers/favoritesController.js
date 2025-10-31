const User = require('../models/User');
const Cancion = require('../models/Cancion');

// Agregar canción a favoritos
const addToFavorites = async (req, res) => {
  try {
    const { cancionId } = req.params;
    const userId = req.user._id;

    // Verificar si la canción existe
    const cancion = await Cancion.findById(cancionId);
    if (!cancion) {
      return res.status(404).json({
        success: false,
        message: 'Canción no encontrada'
      });
    }

    const user = await User.findById(userId);

    // Verificar si ya está en favoritos
    if (user.cancionesFavoritas.includes(cancionId)) {
      return res.status(400).json({
        success: false,
        message: 'La canción ya está en tus favoritos'
      });
    }

    // Agregar a favoritos
    user.cancionesFavoritas.push(cancionId);
    await user.save();

    // Actualizar contador de me gusta de la canción
    cancion.meGusta += 1;
    cancion.actualizarPopularidad();
    await cancion.save();

    res.json({
      success: true,
      message: 'Canción agregada a favoritos exitosamente',
      data: {
        cancion: {
          _id: cancion._id,
          titulo: cancion.titulo,
          artista: cancion.artista,
          genero: cancion.genero,
          duracion: cancion.duracion,
          urlImagen: cancion.urlImagen
        }
      }
    });
  } catch (error) {
    console.error('Error agregando a favoritos:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Remover canción de favoritos
const removeFromFavorites = async (req, res) => {
  try {
    const { cancionId } = req.params;
    const userId = req.user._id;

    const user = await User.findById(userId);

    // Verificar si está en favoritos
    if (!user.cancionesFavoritas.includes(cancionId)) {
      return res.status(400).json({
        success: false,
        message: 'La canción no está en tus favoritos'
      });
    }

    // Remover de favoritos
    user.cancionesFavoritas = user.cancionesFavoritas.filter(
      id => id.toString() !== cancionId
    );
    await user.save();

    // Actualizar contador de me gusta de la canción
    const cancion = await Cancion.findById(cancionId);
    if (cancion) {
      cancion.meGusta = Math.max(0, cancion.meGusta - 1);
      cancion.actualizarPopularidad();
      await cancion.save();
    }

    res.json({
      success: true,
      message: 'Canción removida de favoritos exitosamente'
    });
  } catch (error) {
    console.error('Error removiendo de favoritos:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Obtener canciones favoritas del usuario
const getFavorites = async (req, res) => {
  try {
    const userId = req.user._id;
    const { limite = 20, pagina = 1, ordenar = 'recientes' } = req.query;
    const skip = (pagina - 1) * limite;

    const user = await User.findById(userId)
      .populate({
        path: 'cancionesFavoritas',
        select: 'titulo artista album genero año duracion urlImagen urlAudio popularidad reproducciones',
        options: {
          skip,
          limit: parseInt(limite)
        }
      });

    let canciones = user.cancionesFavoritas;

    // Aplicar ordenamiento
    switch (ordenar) {
      case 'titulo':
        canciones.sort((a, b) => a.titulo.localeCompare(b.titulo));
        break;
      case 'artista':
        canciones.sort((a, b) => a.artista.localeCompare(b.artista));
        break;
      case 'genero':
        canciones.sort((a, b) => a.genero.localeCompare(b.genero));
        break;
      case 'año':
        canciones.sort((a, b) => b.año - a.año);
        break;
      case 'duracion':
        canciones.sort((a, b) => b.duracion - a.duracion);
        break;
      case 'popularidad':
        canciones.sort((a, b) => b.popularidad - a.popularidad);
        break;
      case 'recientes':
      default:
        // Mantener orden de agregado (más recientes primero)
        break;
    }

    const total = user.cancionesFavoritas.length;

    res.json({
      success: true,
      data: {
        canciones,
        paginacion: {
          pagina: parseInt(pagina),
          limite: parseInt(limite),
          total,
          paginas: Math.ceil(total / limite)
        }
      }
    });
  } catch (error) {
    console.error('Error obteniendo favoritos:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Verificar si una canción está en favoritos
const checkFavoriteStatus = async (req, res) => {
  try {
    const { cancionId } = req.params;
    const userId = req.user._id;

    const user = await User.findById(userId);
    const isFavorite = user.cancionesFavoritas.includes(cancionId);

    res.json({
      success: true,
      data: {
        esFavorita: isFavorite
      }
    });
  } catch (error) {
    console.error('Error verificando estado de favorito:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Obtener estadísticas de favoritos
const getFavoritesStats = async (req, res) => {
  try {
    const userId = req.user._id;

    const user = await User.findById(userId).populate('cancionesFavoritas');
    const favoritas = user.cancionesFavoritas;

    // Calcular estadísticas
    const stats = {
      totalCanciones: favoritas.length,
      generos: {},
      artistas: {},
      años: {},
      duracionTotal: 0
    };

    favoritas.forEach(cancion => {
      // Contar géneros
      stats.generos[cancion.genero] = (stats.generos[cancion.genero] || 0) + 1;

      // Contar artistas
      stats.artistas[cancion.artista] = (stats.artistas[cancion.artista] || 0) + 1;

      // Contar años
      stats.años[cancion.año] = (stats.años[cancion.año] || 0) + 1;

      // Sumar duración
      stats.duracionTotal += cancion.duracion;
    });

    // Obtener top géneros y artistas
    const topGeneros = Object.entries(stats.generos)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([genero, count]) => ({ genero, count }));

    const topArtistas = Object.entries(stats.artistas)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([artista, count]) => ({ artista, count }));

    const topAños = Object.entries(stats.años)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([año, count]) => ({ año: parseInt(año), count }));

    res.json({
      success: true,
      data: {
        estadisticas: {
          ...stats,
          topGeneros,
          topArtistas,
          topAños,
          duracionTotalFormateada: this.formatDuration(stats.duracionTotal)
        }
      }
    });
  } catch (error) {
    console.error('Error obteniendo estadísticas de favoritos:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Función auxiliar para formatear duración
const formatDuration = (seconds) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m ${secs}s`;
  } else if (minutes > 0) {
    return `${minutes}m ${secs}s`;
  } else {
    return `${secs}s`;
  }
};

// Obtener recomendaciones basadas en favoritos
const getRecommendationsFromFavorites = async (req, res) => {
  try {
    const userId = req.user._id;
    const { limite = 20 } = req.query;

    const user = await User.findById(userId).populate('cancionesFavoritas');
    if (user.cancionesFavoritas.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No tienes canciones favoritas para generar recomendaciones'
      });
    }

    // Obtener géneros y artistas favoritos
    const generosFavoritos = [...new Set(user.cancionesFavoritas.map(c => c.genero))];
    const artistasFavoritos = [...new Set(user.cancionesFavoritas.map(c => c.artista))];

    // Buscar canciones similares
    const cancionesSimilares = await Cancion.find({
      _id: { $nin: user.cancionesFavoritas.map(c => c._id) },
      $or: [
        { genero: { $in: generosFavoritos } },
        { artista: { $in: artistasFavoritos } }
      ],
      estado: 'activo'
    })
    .sort({ popularidad: -1, reproducciones: -1 })
    .limit(parseInt(limite));

    res.json({
      success: true,
      data: {
        recomendaciones: cancionesSimilares,
        basadoEn: {
          generos: generosFavoritos,
          artistas: artistasFavoritos
        }
      }
    });
  } catch (error) {
    console.error('Error obteniendo recomendaciones de favoritos:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

module.exports = {
  addToFavorites,
  removeFromFavorites,
  getFavorites,
  checkFavoriteStatus,
  getFavoritesStats,
  getRecommendationsFromFavorites,
  formatDuration
};

const recommendationService = require('../services/recommendationService');
const Playlist = require('../models/Playlist');

// Generar recomendaciones para el usuario
const getRecommendations = async (req, res) => {
  try {
    const userId = req.user._id;
    const { limite = 20, algoritmo = 'hybrid' } = req.query;

    const recommendations = await recommendationService.generateHybridRecommendations(
      userId,
      { limite: parseInt(limite) }
    );

    res.json({
      success: true,
      data: {
        recommendations,
        algoritmo,
        total: recommendations.length
      }
    });
  } catch (error) {
    console.error('Error obteniendo recomendaciones:', error);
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
        recommendations: result.recommendations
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

// Obtener canciones similares
const getSimilarSongs = async (req, res) => {
  try {
    const { cancionId } = req.params;
    const { limite = 10 } = req.query;

    const Cancion = require('../models/Cancion');
    const cancionReferencia = await Cancion.findById(cancionId);
    
    if (!cancionReferencia) {
      return res.status(404).json({
        success: false,
        message: 'Canción no encontrada'
      });
    }

    const cancionesSimilares = await recommendationService.findSimilarSongs(
      cancionReferencia,
      parseInt(limite)
    );

    res.json({
      success: true,
      data: {
        cancionReferencia,
        cancionesSimilares
      }
    });
  } catch (error) {
    console.error('Error obteniendo canciones similares:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Sugerir usuarios a seguir
const suggestUsersToFollow = async (req, res) => {
  try {
    const userId = req.user._id;
    const { limite = 10 } = req.query;

    const sugerencias = await recommendationService.suggestUsersToFollow(
      userId,
      parseInt(limite)
    );

    res.json({
      success: true,
      data: {
        sugerencias,
        total: sugerencias.length
      }
    });
  } catch (error) {
    console.error('Error sugiriendo usuarios:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Obtener recomendaciones basadas en género
const getRecommendationsByGenre = async (req, res) => {
  try {
    const { genero } = req.params;
    const { limite = 20 } = req.query;

    const Cancion = require('../models/Cancion');
    const canciones = await Cancion.find({
      genero: { $regex: genero, $options: 'i' },
      estado: 'activo'
    })
    .sort({ popularidad: -1, reproducciones: -1 })
    .limit(parseInt(limite));

    res.json({
      success: true,
      data: {
        genero,
        canciones,
        total: canciones.length
      }
    });
  } catch (error) {
    console.error('Error obteniendo recomendaciones por género:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Obtener recomendaciones basadas en artista
const getRecommendationsByArtist = async (req, res) => {
  try {
    const { artista } = req.params;
    const { limite = 20 } = req.query;

    const Cancion = require('../models/Cancion');
    const canciones = await Cancion.find({
      artista: { $regex: artista, $options: 'i' },
      estado: 'activo'
    })
    .sort({ popularidad: -1, reproducciones: -1 })
    .limit(parseInt(limite));

    res.json({
      success: true,
      data: {
        artista,
        canciones,
        total: canciones.length
      }
    });
  } catch (error) {
    console.error('Error obteniendo recomendaciones por artista:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Obtener tendencias musicales
const getTrendingMusic = async (req, res) => {
  try {
    const { limite = 20, periodo = 'semana' } = req.query;

    const Cancion = require('../models/Cancion');
    let fechaLimite;

    switch (periodo) {
      case 'dia':
        fechaLimite = new Date(Date.now() - 24 * 60 * 60 * 1000);
        break;
      case 'semana':
        fechaLimite = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'mes':
        fechaLimite = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        fechaLimite = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    }

    const canciones = await Cancion.find({
      estado: 'activo',
      ultimaReproduccion: { $gte: fechaLimite }
    })
    .sort({ reproducciones: -1, popularidad: -1 })
    .limit(parseInt(limite));

    res.json({
      success: true,
      data: {
        periodo,
        canciones,
        total: canciones.length
      }
    });
  } catch (error) {
    console.error('Error obteniendo tendencias:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Obtener recomendaciones personalizadas por características
const getPersonalizedRecommendations = async (req, res) => {
  try {
    const userId = req.user._id;
    const { 
      limite = 20,
      incluirGeneros = true,
      incluirArtistas = true,
      incluirCaracteristicas = true,
      incluirColaborativo = true
    } = req.query;

    const options = {
      limite: parseInt(limite),
      incluirGenerosFavoritos: incluirGeneros === 'true',
      incluirArtistasFavoritos: incluirArtistas === 'true',
      incluirCaracteristicas: incluirCaracteristicas === 'true',
      incluirColaborativo: incluirColaborativo === 'true'
    };

    const recommendations = await recommendationService.generateHybridRecommendations(
      userId,
      options
    );

    res.json({
      success: true,
      data: {
        recommendations,
        opciones: options,
        total: recommendations.length
      }
    });
  } catch (error) {
    console.error('Error obteniendo recomendaciones personalizadas:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

module.exports = {
  getRecommendations,
  generateWeeklyDiscovery,
  generateRadio,
  getSimilarSongs,
  suggestUsersToFollow,
  getRecommendationsByGenre,
  getRecommendationsByArtist,
  getTrendingMusic,
  getPersonalizedRecommendations
};

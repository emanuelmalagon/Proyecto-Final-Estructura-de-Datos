const User = require('../models/User');
const Cancion = require('../models/Cancion');
const Playlist = require('../models/Playlist');

class RecommendationService {
  constructor() {
    this.similarityThreshold = parseFloat(process.env.SIMILARITY_THRESHOLD) || 0.7;
    this.algorithm = process.env.RECOMMENDATION_ALGORITHM || 'hybrid';
  }

  // Generar recomendaciones híbridas
  async generateHybridRecommendations(userId, options = {}) {
    try {
      const {
        limite = 20,
        incluirGenerosFavoritos = true,
        incluirArtistasFavoritos = true,
        incluirCaracteristicas = true,
        incluirColaborativo = true
      } = options;

      const user = await User.findById(userId).populate('cancionesFavoritas');
      if (!user || user.cancionesFavoritas.length === 0) {
        return await this.getPopularRecommendations(limite);
      }

      const recommendations = new Map();

      // 1. Recomendaciones basadas en contenido
      if (incluirCaracteristicas) {
        const contentBased = await this.getContentBasedRecommendations(user, limite * 2);
        contentBased.forEach(rec => {
          recommendations.set(rec._id.toString(), {
            ...rec,
            score: rec.score || 0,
            source: 'content'
          });
        });
      }

      // 2. Recomendaciones basadas en géneros favoritos
      if (incluirGenerosFavoritos) {
        const genreBased = await this.getGenreBasedRecommendations(user, limite);
        genreBased.forEach(rec => {
          const existing = recommendations.get(rec._id.toString());
          if (existing) {
            existing.score += rec.score * 0.3;
            existing.sources = [...(existing.sources || ['content']), 'genre'];
          } else {
            recommendations.set(rec._id.toString(), {
              ...rec,
              source: 'genre'
            });
          }
        });
      }

      // 3. Recomendaciones basadas en artistas favoritos
      if (incluirArtistasFavoritos) {
        const artistBased = await this.getArtistBasedRecommendations(user, limite);
        artistBased.forEach(rec => {
          const existing = recommendations.get(rec._id.toString());
          if (existing) {
            existing.score += rec.score * 0.4;
            existing.sources = [...(existing.sources || ['content']), 'artist'];
          } else {
            recommendations.set(rec._id.toString(), {
              ...rec,
              source: 'artist'
            });
          }
        });
      }

      // 4. Recomendaciones colaborativas
      if (incluirColaborativo) {
        const collaborative = await this.getCollaborativeRecommendations(userId, limite);
        collaborative.forEach(rec => {
          const existing = recommendations.get(rec._id.toString());
          if (existing) {
            existing.score += rec.score * 0.5;
            existing.sources = [...(existing.sources || ['content']), 'collaborative'];
          } else {
            recommendations.set(rec._id.toString(), {
              ...rec,
              source: 'collaborative'
            });
          }
        });
      }

      // Convertir a array y ordenar por score
      const finalRecommendations = Array.from(recommendations.values())
        .sort((a, b) => b.score - a.score)
        .slice(0, limite);

      return finalRecommendations;
    } catch (error) {
      console.error('Error generando recomendaciones híbridas:', error);
      return await this.getPopularRecommendations(limite);
    }
  }

  // Recomendaciones basadas en contenido (características musicales)
  async getContentBasedRecommendations(user, limite) {
    try {
      const favoritas = user.cancionesFavoritas;
      if (favoritas.length === 0) return [];

      // Obtener todas las canciones excepto las favoritas
      const favoritasIds = favoritas.map(c => c._id);
      const todasLasCanciones = await Cancion.find({
        _id: { $nin: favoritasIds },
        estado: 'activo'
      }).limit(limite * 3);

      const recommendations = [];

      for (const cancion of todasLasCanciones) {
        let similitudPromedio = 0;
        let contador = 0;

        // Calcular similitud con cada canción favorita
        for (const favorita of favoritas) {
          if (favorita.caracteristicas && cancion.caracteristicas) {
            const similitud = this.calculateFeatureSimilarity(favorita.caracteristicas, cancion.caracteristicas);
            similitudPromedio += similitud;
            contador++;
          }
        }

        if (contador > 0) {
          const score = similitudPromedio / contador;
          if (score >= this.similarityThreshold) {
            recommendations.push({
              ...cancion.toObject(),
              score,
              similarity: score
            });
          }
        }
      }

      return recommendations.sort((a, b) => b.score - a.score);
    } catch (error) {
      console.error('Error en recomendaciones basadas en contenido:', error);
      return [];
    }
  }

  // Recomendaciones basadas en géneros
  async getGenreBasedRecommendations(user, limite) {
    try {
      const generosFavoritos = user.profile.generosFavoritos || [];
      if (generosFavoritos.length === 0) return [];

      const favoritasIds = user.cancionesFavoritas.map(c => c._id);
      
      const canciones = await Cancion.find({
        _id: { $nin: favoritasIds },
        genero: { $in: generosFavoritos },
        estado: 'activo'
      })
      .sort({ popularidad: -1, reproducciones: -1 })
      .limit(limite);

      return canciones.map(cancion => ({
        ...cancion.toObject(),
        score: 0.8, // Score alto para géneros favoritos
        similarity: 0.8
      }));
    } catch (error) {
      console.error('Error en recomendaciones basadas en géneros:', error);
      return [];
    }
  }

  // Recomendaciones basadas en artistas
  async getArtistBasedRecommendations(user, limite) {
    try {
      const favoritas = user.cancionesFavoritas;
      if (favoritas.length === 0) return [];

      const artistasFavoritos = [...new Set(favoritas.map(c => c.artista))];
      const favoritasIds = favoritas.map(c => c._id);

      const canciones = await Cancion.find({
        _id: { $nin: favoritasIds },
        artista: { $in: artistasFavoritos },
        estado: 'activo'
      })
      .sort({ popularidad: -1, reproducciones: -1 })
      .limit(limite);

      return canciones.map(cancion => ({
        ...cancion.toObject(),
        score: 0.9, // Score muy alto para artistas favoritos
        similarity: 0.9
      }));
    } catch (error) {
      console.error('Error en recomendaciones basadas en artistas:', error);
      return [];
    }
  }

  // Recomendaciones colaborativas
  async getCollaborativeRecommendations(userId, limite) {
    try {
      const user = await User.findById(userId).populate('cancionesFavoritas');
      if (!user || user.cancionesFavoritas.length === 0) return [];

      // Encontrar usuarios similares
      const usuariosSimilares = await this.findSimilarUsers(user, 10);
      if (usuariosSimilares.length === 0) return [];

      // Obtener canciones de usuarios similares
      const cancionesRecomendadas = [];
      const favoritasIds = user.cancionesFavoritas.map(c => c._id.toString());

      for (const usuarioSimilar of usuariosSimilares) {
        const cancionesUsuario = await User.findById(usuarioSimilar._id)
          .populate('cancionesFavoritas')
          .then(u => u.cancionesFavoritas);

        for (const cancion of cancionesUsuario) {
          if (!favoritasIds.includes(cancion._id.toString())) {
            cancionesRecomendadas.push({
              ...cancion.toObject(),
              score: usuarioSimilar.similarity * 0.7, // Ponderar por similitud del usuario
              similarity: usuarioSimilar.similarity
            });
          }
        }
      }

      // Eliminar duplicados y ordenar
      const cancionesUnicas = this.removeDuplicates(cancionesRecomendadas, '_id');
      return cancionesUnicas
        .sort((a, b) => b.score - a.score)
        .slice(0, limite);
    } catch (error) {
      console.error('Error en recomendaciones colaborativas:', error);
      return [];
    }
  }

  // Encontrar usuarios similares
  async findSimilarUsers(user, limite) {
    try {
      const favoritasIds = user.cancionesFavoritas.map(c => c._id);
      
      // Buscar usuarios que tengan canciones favoritas en común
      const usuariosSimilares = await User.aggregate([
        {
          $match: {
            _id: { $ne: user._id },
            'cancionesFavoritas': { $in: favoritasIds }
          }
        },
        {
          $addFields: {
            cancionesComunes: {
              $size: {
                $setIntersection: ['$cancionesFavoritas', favoritasIds]
              }
            }
          }
        },
        {
          $match: {
            cancionesComunes: { $gte: 1 }
          }
        },
        {
          $addFields: {
            similarity: {
              $divide: ['$cancionesComunes', { $size: '$cancionesFavoritas' }]
            }
          }
        },
        {
          $sort: { similarity: -1 }
        },
        {
          $limit: limite
        }
      ]);

      return usuariosSimilares;
    } catch (error) {
      console.error('Error encontrando usuarios similares:', error);
      return [];
    }
  }

  // Generar playlist de descubrimiento semanal
  async generateWeeklyDiscovery(userId) {
    try {
      const recommendations = await this.generateHybridRecommendations(userId, { limite: 20 });
      
      if (recommendations.length === 0) {
        throw new Error('No se pudieron generar recomendaciones');
      }

      // Crear playlist de descubrimiento
      const playlist = await Playlist.generarDescubrimientoSemanal(userId, this.algorithm);
      
      return {
        playlist,
        recommendations: recommendations.slice(0, 20)
      };
    } catch (error) {
      console.error('Error generando descubrimiento semanal:', error);
      throw error;
    }
  }

  // Generar radio a partir de una canción
  async generateRadioFromSong(cancionId, limite = 20) {
    try {
      const cancionInicial = await Cancion.findById(cancionId);
      if (!cancionInicial) {
        throw new Error('Canción no encontrada');
      }

      // Buscar canciones similares
      const cancionesSimilares = await this.findSimilarSongs(cancionInicial, limite);
      
      return {
        cancionInicial,
        colaReproduccion: cancionesSimilares
      };
    } catch (error) {
      console.error('Error generando radio:', error);
      throw error;
    }
  }

  // Encontrar canciones similares
  async findSimilarSongs(cancionReferencia, limite) {
    try {
      const todasLasCanciones = await Cancion.find({
        _id: { $ne: cancionReferencia._id },
        estado: 'activo'
      }).limit(limite * 3);

      const cancionesConSimilitud = [];

      for (const cancion of todasLasCanciones) {
        if (cancion.caracteristicas && cancionReferencia.caracteristicas) {
          const similitud = this.calculateFeatureSimilarity(
            cancionReferencia.caracteristicas,
            cancion.caracteristicas
          );

          if (similitud >= this.similarityThreshold) {
            cancionesConSimilitud.push({
              ...cancion.toObject(),
              similarity: similitud
            });
          }
        }
      }

      return cancionesConSimilitud
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, limite);
    } catch (error) {
      console.error('Error encontrando canciones similares:', error);
      return [];
    }
  }

  // Calcular similitud entre características musicales
  calculateFeatureSimilarity(features1, features2) {
    const weights = {
      tempo: 0.15,
      energia: 0.20,
      valencia: 0.20,
      danceability: 0.15,
      instrumentalness: 0.10,
      acousticness: 0.10,
      loudness: 0.10
    };

    let similitud = 0;
    let totalWeight = 0;

    for (const [feature, weight] of Object.entries(weights)) {
      if (features1[feature] !== undefined && features2[feature] !== undefined) {
        let diff;
        
        if (feature === 'tempo') {
          // Normalizar tempo (0-300 BPM)
          diff = Math.abs(features1[feature] - features2[feature]) / 300;
        } else if (feature === 'loudness') {
          // Normalizar loudness (-60 a 0 dB)
          diff = Math.abs(features1[feature] - features2[feature]) / 60;
        } else {
          // Características ya normalizadas (0-1)
          diff = Math.abs(features1[feature] - features2[feature]);
        }

        similitud += weight * (1 - diff);
        totalWeight += weight;
      }
    }

    return totalWeight > 0 ? similitud / totalWeight : 0;
  }

  // Obtener recomendaciones populares como fallback
  async getPopularRecommendations(limite) {
    try {
      const canciones = await Cancion.find({ estado: 'activo' })
        .sort({ popularidad: -1, reproducciones: -1 })
        .limit(limite);

      return canciones.map(cancion => ({
        ...cancion.toObject(),
        score: 0.5, // Score neutral para canciones populares
        source: 'popular'
      }));
    } catch (error) {
      console.error('Error obteniendo recomendaciones populares:', error);
      return [];
    }
  }

  // Eliminar duplicados de un array
  removeDuplicates(array, key) {
    const seen = new Set();
    return array.filter(item => {
      const value = item[key];
      if (seen.has(value)) {
        return false;
      }
      seen.add(value);
      return true;
    });
  }

  // Sugerir usuarios a seguir
  async suggestUsersToFollow(userId, limite = 10) {
    try {
      const user = await User.findById(userId);
      if (!user) return [];

      // Encontrar usuarios con gustos similares
      const usuariosSimilares = await this.findSimilarUsers(user, limite * 2);
      
      // Filtrar usuarios que ya se siguen
      const siguiendoIds = user.siguiendo.map(id => id.toString());
      const sugerencias = usuariosSimilares
        .filter(u => !siguiendoIds.includes(u._id.toString()))
        .slice(0, limite);

      return sugerencias.map(usuario => ({
        _id: usuario._id,
        username: usuario.username,
        profile: usuario.profile,
        similarity: usuario.similarity,
        cancionesFavoritas: usuario.cancionesFavoritas?.length || 0
      }));
    } catch (error) {
      console.error('Error sugiriendo usuarios:', error);
      return [];
    }
  }
}

module.exports = new RecommendationService();

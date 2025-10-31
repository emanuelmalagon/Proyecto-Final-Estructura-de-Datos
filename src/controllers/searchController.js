const Cancion = require('../models/Cancion');
const trieAutocompletadoService = require('../services/trieAutocompletadoService');

// Búsqueda básica con autocompletado
const searchSongs = async (req, res) => {
  try {
    const { q, limite = 20, pagina = 1 } = req.query;
    const skip = (pagina - 1) * limite;

    if (!q || q.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'El término de búsqueda es requerido'
      });
    }

    // Búsqueda con texto completo
    const searchQuery = {
      $text: { $search: q },
      estado: 'activo'
    };

    const canciones = await Cancion.find(searchQuery)
      .select('titulo artista album genero año duracion urlImagen popularidad')
      .sort({ score: { $meta: 'textScore' }, popularidad: -1 })
      .skip(skip)
      .limit(parseInt(limite));

    const total = await Cancion.countDocuments(searchQuery);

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
    console.error('Error en búsqueda de canciones:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Búsqueda avanzada con múltiples filtros
const advancedSearch = async (req, res) => {
  try {
    const {
      q,
      artista,
      genero,
      año,
      añoDesde,
      añoHasta,
      operador = 'AND',
      limite = 20,
      pagina = 1,
      ordenar = 'relevancia'
    } = req.query;

    const skip = (pagina - 1) * limite;
    let query = { estado: 'activo' };
    let sortCriteria = {};

    // Construir query de búsqueda
    const searchConditions = [];

    // Búsqueda por texto
    if (q && q.trim().length > 0) {
      searchConditions.push({
        $text: { $search: q }
      });
    }

    // Filtros específicos
    if (artista) {
      searchConditions.push({
        artista: { $regex: artista, $options: 'i' }
      });
    }

    if (genero) {
      searchConditions.push({
        genero: { $regex: genero, $options: 'i' }
      });
    }

    if (año) {
      searchConditions.push({ año: parseInt(año) });
    } else if (añoDesde || añoHasta) {
      const añoFilter = {};
      if (añoDesde) añoFilter.$gte = parseInt(añoDesde);
      if (añoHasta) añoFilter.$lte = parseInt(añoHasta);
      searchConditions.push({ año: añoFilter });
    }

    // Aplicar operador lógico
    if (searchConditions.length > 0) {
      if (operador === 'OR') {
        query.$or = searchConditions;
      } else {
        query.$and = searchConditions;
      }
    }

    // Criterios de ordenamiento
    switch (ordenar) {
      case 'popularidad':
        sortCriteria = { popularidad: -1, reproducciones: -1 };
        break;
      case 'reproducciones':
        sortCriteria = { reproducciones: -1, popularidad: -1 };
        break;
      case 'año':
        sortCriteria = { año: -1 };
        break;
      case 'titulo':
        sortCriteria = { titulo: 1 };
        break;
      case 'artista':
        sortCriteria = { artista: 1 };
        break;
      case 'relevancia':
      default:
        if (q && q.trim().length > 0) {
          sortCriteria = { score: { $meta: 'textScore' }, popularidad: -1 };
        } else {
          sortCriteria = { popularidad: -1, reproducciones: -1 };
        }
        break;
    }

    const canciones = await Cancion.find(query)
      .select('titulo artista album genero año duracion urlImagen popularidad reproducciones')
      .sort(sortCriteria)
      .skip(skip)
      .limit(parseInt(limite));

    const total = await Cancion.countDocuments(query);

    res.json({
      success: true,
      data: {
        canciones,
        paginacion: {
          pagina: parseInt(pagina),
          limite: parseInt(limite),
          total,
          paginas: Math.ceil(total / limite)
        },
        filtros: {
          q,
          artista,
          genero,
          año,
          añoDesde,
          añoHasta,
          operador,
          ordenar
        }
      }
    });
  } catch (error) {
    console.error('Error en búsqueda avanzada:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Autocompletado para búsquedas
const autocomplete = async (req, res) => {
  try {
    const { q, tipo = 'titulo', limite = 10 } = req.query;

    if (!q || q.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'El término de búsqueda debe tener al menos 2 caracteres'
      });
    }

    let searchField = 'titulo';
    let selectFields = 'titulo artista genero';

    switch (tipo) {
      case 'artista':
        searchField = 'artista';
        selectFields = 'artista';
        break;
      case 'genero':
        searchField = 'genero';
        selectFields = 'genero';
        break;
      case 'album':
        searchField = 'album';
        selectFields = 'album artista';
        break;
      default:
        searchField = 'titulo';
        selectFields = 'titulo artista genero';
        break;
    }

    const regex = new RegExp(q, 'i');
    const query = {
      [searchField]: regex,
      estado: 'activo'
    };

    const results = await Cancion.find(query)
      .select(selectFields)
      .sort({ popularidad: -1, reproducciones: -1 })
      .limit(parseInt(limite));

    // Obtener valores únicos para autocompletado
    const uniqueResults = [...new Set(results.map(item => item[searchField]))]
      .slice(0, parseInt(limite))
      .map(value => ({ value, tipo }));

    res.json({
      success: true,
      data: {
        sugerencias: uniqueResults
      }
    });
  } catch (error) {
    console.error('Error en autocompletado:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Búsqueda por características musicales
const searchByFeatures = async (req, res) => {
  try {
    const {
      tempo,
      energia,
      valencia,
      danceability,
      instrumentalness,
      acousticness,
      tolerancia = 0.1,
      limite = 20,
      pagina = 1
    } = req.query;

    const skip = (pagina - 1) * limite;
    let query = { estado: 'activo' };

    // Construir filtros por características
    const featureFilters = {};

    if (tempo) {
      const tempoValue = parseFloat(tempo);
      featureFilters['caracteristicas.tempo'] = {
        $gte: tempoValue - (tempoValue * parseFloat(tolerancia)),
        $lte: tempoValue + (tempoValue * parseFloat(tolerancia))
      };
    }

    if (energia) {
      const energiaValue = parseFloat(energia);
      const toleranciaValue = parseFloat(tolerancia);
      featureFilters['caracteristicas.energia'] = {
        $gte: Math.max(0, energiaValue - toleranciaValue),
        $lte: Math.min(1, energiaValue + toleranciaValue)
      };
    }

    if (valencia) {
      const valenciaValue = parseFloat(valencia);
      const toleranciaValue = parseFloat(tolerancia);
      featureFilters['caracteristicas.valencia'] = {
        $gte: Math.max(0, valenciaValue - toleranciaValue),
        $lte: Math.min(1, valenciaValue + toleranciaValue)
      };
    }

    if (danceability) {
      const danceabilityValue = parseFloat(danceability);
      const toleranciaValue = parseFloat(tolerancia);
      featureFilters['caracteristicas.danceability'] = {
        $gte: Math.max(0, danceabilityValue - toleranciaValue),
        $lte: Math.min(1, danceabilityValue + toleranciaValue)
      };
    }

    if (instrumentalness) {
      const instrumentalnessValue = parseFloat(instrumentalness);
      const toleranciaValue = parseFloat(tolerancia);
      featureFilters['caracteristicas.instrumentalness'] = {
        $gte: Math.max(0, instrumentalnessValue - toleranciaValue),
        $lte: Math.min(1, instrumentalnessValue + toleranciaValue)
      };
    }

    if (acousticness) {
      const acousticnessValue = parseFloat(acousticness);
      const toleranciaValue = parseFloat(tolerancia);
      featureFilters['caracteristicas.acousticness'] = {
        $gte: Math.max(0, acousticnessValue - toleranciaValue),
        $lte: Math.min(1, acousticnessValue + toleranciaValue)
      };
    }

    // Aplicar filtros
    if (Object.keys(featureFilters).length > 0) {
      query = { ...query, ...featureFilters };
    }

    const canciones = await Cancion.find(query)
      .select('titulo artista album genero año duracion urlImagen caracteristicas popularidad')
      .sort({ popularidad: -1 })
      .skip(skip)
      .limit(parseInt(limite));

    const total = await Cancion.countDocuments(query);

    res.json({
      success: true,
      data: {
        canciones,
        paginacion: {
          pagina: parseInt(pagina),
          limite: parseInt(limite),
          total,
          paginas: Math.ceil(total / limite)
        },
        filtros: {
          tempo,
          energia,
          valencia,
          danceability,
          instrumentalness,
          acousticness,
          tolerancia
        }
      }
    });
  } catch (error) {
    console.error('Error en búsqueda por características:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Obtener canciones populares
const getPopularSongs = async (req, res) => {
  try {
    const { limite = 20, genero } = req.query;

    let query = { estado: 'activo' };
    if (genero) {
      query.genero = { $regex: genero, $options: 'i' };
    }

    const canciones = await Cancion.find(query)
      .select('titulo artista album genero año duracion urlImagen popularidad reproducciones')
      .sort({ popularidad: -1, reproducciones: -1 })
      .limit(parseInt(limite));

    res.json({
      success: true,
      data: {
        canciones
      }
    });
  } catch (error) {
    console.error('Error obteniendo canciones populares:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Obtener géneros disponibles
const getGenres = async (req, res) => {
  try {
    const generos = await Cancion.distinct('genero', { estado: 'activo' });
    
    res.json({
      success: true,
      data: {
        generos: generos.sort()
      }
    });
  } catch (error) {
    console.error('Error obteniendo géneros:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Obtener artistas populares
const getPopularArtists = async (req, res) => {
  try {
    const { limite = 20 } = req.query;

    const artistas = await Cancion.aggregate([
      { $match: { estado: 'activo' } },
      {
        $group: {
          _id: '$artista',
          totalReproducciones: { $sum: '$reproducciones' },
          totalCanciones: { $sum: 1 },
          promedioPopularidad: { $avg: '$popularidad' }
        }
      },
      {
        $sort: {
          totalReproducciones: -1,
          promedioPopularidad: -1
        }
      },
      {
        $limit: parseInt(limite)
      },
      {
        $project: {
          artista: '$_id',
          totalReproducciones: 1,
          totalCanciones: 1,
          promedioPopularidad: { $round: ['$promedioPopularidad', 2] }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        artistas
      }
    });
  } catch (error) {
    console.error('Error obteniendo artistas populares:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// ==================== TRIE Autocompletado (RF-023, RF-024) ====================

/**
 * RF-023: Inicializar Trie para autocompletado
 */
const inicializarTrie = async (req, res) => {
  try {
    const { tipo = 'titulo' } = req.body;

    if (!['titulo', 'artista', 'album', 'genero'].includes(tipo)) {
      return res.status(400).json({
        success: false,
        message: 'Tipo inválido. Debe ser: titulo, artista, album o genero'
      });
    }

    const resultado = await trieAutocompletadoService.initialize(tipo);

    res.json({
      success: true,
      message: `Trie inicializado para tipo: ${tipo}`,
      data: {
        ...resultado,
        requerimiento: 'RF-023: Árbol de Prefijos (Trie)'
      }
    });
  } catch (error) {
    console.error('Error al inicializar Trie:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * RF-024: Buscar palabras por prefijo usando Trie
 */
const buscarPorPrefijo = async (req, res) => {
  try {
    const { prefijo, limite = 10 } = req.query;

    if (!prefijo || prefijo.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'El prefijo es requerido'
      });
    }

    // RF-024: Buscar todas las palabras que comienzan con el prefijo
    const palabras = trieAutocompletadoService.buscarPorPrefijo(prefijo, parseInt(limite));

    res.json({
      success: true,
      message: `Palabras encontradas con prefijo "${prefijo}"`,
      data: {
        prefijo,
        palabras,
        total: palabras.length,
        requerimiento: 'RF-024: Búsqueda por prefijo',
        algoritmo: 'Trie (Árbol de Prefijos)'
      }
    });
  } catch (error) {
    console.error('Error al buscar por prefijo:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

/**
 * RF-024: Autocompletado usando Trie
 */
const autocompletarTrie = async (req, res) => {
  try {
    const { q, tipo = 'titulo', limite = 10 } = req.query;

    if (!q || q.trim().length < 1) {
      return res.status(400).json({
        success: false,
        message: 'El término de búsqueda es requerido'
      });
    }

    // Inicializar Trie si no está inicializado o si cambió el tipo
    if (!trieAutocompletadoService.isInitialized || trieAutocompletadoService.trieType !== tipo) {
      await trieAutocompletadoService.initialize(tipo);
    }

    // RF-024: Autocompletar usando Trie
    const sugerencias = await trieAutocompletadoService.autocompletar(q, parseInt(limite));

    res.json({
      success: true,
      message: 'Sugerencias de autocompletado',
      data: {
        prefijo: q,
        sugerencias,
        total: sugerencias.length,
        tipo,
        requerimiento: 'RF-024: Autocompletado con Trie',
        algoritmo: 'Trie (Árbol de Prefijos)'
      }
    });
  } catch (error) {
    console.error('Error en autocompletado Trie:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

/**
 * RF-023: Obtener estadísticas del Trie
 */
const obtenerEstadisticasTrie = async (req, res) => {
  try {
    const estadisticas = trieAutocompletadoService.getEstadisticas();

    res.json({
      success: true,
      data: {
        ...estadisticas,
        requerimiento: 'RF-023: Árbol de Prefijos (Trie)',
        descripcion: 'Estadísticas del Trie para autocompletado'
      }
    });
  } catch (error) {
    console.error('Error al obtener estadísticas del Trie:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

/**
 * RF-023: Verificar si una palabra existe en el Trie
 */
const verificarPalabra = async (req, res) => {
  try {
    const { palabra } = req.params;

    if (!palabra) {
      return res.status(400).json({
        success: false,
        message: 'La palabra es requerida'
      });
    }

    const existe = trieAutocompletadoService.buscarPalabra(palabra);

    res.json({
      success: true,
      data: {
        palabra,
        existe,
        requerimiento: 'RF-023: Verificación en Trie'
      }
    });
  } catch (error) {
    console.error('Error al verificar palabra:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

module.exports = {
  searchSongs,
  advancedSearch,
  autocomplete,
  searchByFeatures,
  getPopularSongs,
  getGenres,
  getPopularArtists,
  // Trie Autocompletado (RF-023, RF-024)
  inicializarTrie,
  buscarPorPrefijo,
  autocompletarTrie,
  obtenerEstadisticasTrie,
  verificarPalabra
};

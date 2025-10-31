const grafoSimilitudService = require('../services/grafoSimilitudService');
const grafoSocialService = require('../services/grafoSocialService');
const Cancion = require('../models/Cancion');
const User = require('../models/User');

/**
 * Controlador para los grafos de similitud y social
 * Implementa los requerimientos RF-016 a RF-022
 */
class GrafoController {
  
  // ==================== GRAFO DE SIMILITUD ====================
  
  /**
   * RF-019: Inicializar Grafo de Similitud
   */
  static async inicializarGrafoSimilitud(req, res) {
    try {
      const nodos = await grafoSimilitudService.initialize();
      
      res.json({
        success: true,
        message: 'Grafo de Similitud inicializado exitosamente',
        data: {
          nodos,
          estadisticas: grafoSimilitudService.getEstadisticas()
        }
      });
    } catch (error) {
      console.error('Error al inicializar Grafo de Similitud:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * RF-020: Encontrar canciones similares usando Dijkstra
   */
  static async encontrarCancionesSimilares(req, res) {
    try {
      const { cancionId } = req.params;
      const { limite = 10 } = req.query;
      
      if (!cancionId) {
        return res.status(400).json({
          success: false,
          message: 'ID de canción es requerido'
        });
      }

      const cancion = await Cancion.findById(cancionId);
      if (!cancion) {
        return res.status(404).json({
          success: false,
          message: 'Canción no encontrada'
        });
      }

      const cancionesSimilares = await grafoSimilitudService.encontrarCancionesSimilares(
        cancion, 
        parseInt(limite)
      );

      res.json({
        success: true,
        message: `Canciones similares a "${cancion.titulo}"`,
        data: {
          cancionOriginal: {
            id: cancion._id,
            titulo: cancion.titulo,
            artista: cancion.artista,
            genero: cancion.genero
          },
          cancionesSimilares,
          algoritmo: 'Dijkstra para mayor similitud'
        }
      });
    } catch (error) {
      console.error('Error al encontrar canciones similares:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  /**
   * RF-020: Encontrar camino más corto entre canciones
   */
  static async encontrarCaminoMasCorto(req, res) {
    try {
      const { cancionInicioId, cancionDestinoId } = req.params;
      
      if (!cancionInicioId || !cancionDestinoId) {
        return res.status(400).json({
          success: false,
          message: 'IDs de canción de inicio y destino son requeridos'
        });
      }

      const [cancionInicio, cancionDestino] = await Promise.all([
        Cancion.findById(cancionInicioId),
        Cancion.findById(cancionDestinoId)
      ]);

      if (!cancionInicio || !cancionDestino) {
        return res.status(404).json({
          success: false,
          message: 'Una o ambas canciones no fueron encontradas'
        });
      }

      const resultado = await grafoSimilitudService.encontrarCaminoMasCorto(
        cancionInicio, 
        cancionDestino
      );

      res.json({
        success: true,
        message: 'Camino más corto encontrado',
        data: {
          cancionInicio: {
            id: cancionInicio._id,
            titulo: cancionInicio.titulo,
            artista: cancionInicio.artista
          },
          cancionDestino: {
            id: cancionDestino._id,
            titulo: cancionDestino.titulo,
            artista: cancionDestino.artista
          },
          ...resultado,
          algoritmo: 'Dijkstra'
        }
      });
    } catch (error) {
      console.error('Error al encontrar camino más corto:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  /**
   * RF-017: Obtener vecinos de una canción
   */
  static async obtenerVecinosCancion(req, res) {
    try {
      const { cancionId } = req.params;
      
      if (!cancionId) {
        return res.status(400).json({
          success: false,
          message: 'ID de canción es requerido'
        });
      }

      const cancion = await Cancion.findById(cancionId);
      if (!cancion) {
        return res.status(404).json({
          success: false,
          message: 'Canción no encontrada'
        });
      }

      const vecinos = grafoSimilitudService.getVecinos(cancion);
      
      // Obtener información de los vecinos
      const vecinosConInfo = [];
      for (const vecino of vecinos) {
        const cancionVecina = await Cancion.findById(vecino.id)
          .select('titulo artista genero');
        
        if (cancionVecina) {
          vecinosConInfo.push({
            cancion: cancionVecina,
            similitud: vecino.similitud
          });
        }
      }

      res.json({
        success: true,
        message: `Vecinos de "${cancion.titulo}"`,
        data: {
          cancion: {
            id: cancion._id,
            titulo: cancion.titulo,
            artista: cancion.artista
          },
          vecinos: vecinosConInfo,
          totalVecinos: vecinosConInfo.length
        }
      });
    } catch (error) {
      console.error('Error al obtener vecinos:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  /**
   * RF-019: Obtener estadísticas del Grafo de Similitud
   */
  static async obtenerEstadisticasSimilitud(req, res) {
    try {
      const estadisticas = grafoSimilitudService.getEstadisticas();
      
      res.json({
        success: true,
        data: {
          ...estadisticas,
          descripcion: 'Estadísticas del Grafo de Similitud (Ponderado No Dirigido - RF-019)'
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

  /**
   * RF-019: Verificar que el grafo es no dirigido (simétrico)
   */
  static async verificarGrafoNoDirigido(req, res) {
    try {
      const verificacion = grafoSimilitudService.verificarNoDirigido();
      
      res.json({
        success: true,
        message: verificacion.esNoDirigido 
          ? 'El grafo es correctamente no dirigido (RF-019)' 
          : 'El grafo tiene inconsistencias',
        data: {
          ...verificacion,
          requerimiento: 'RF-019: Grafo Ponderado No Dirigido',
          descripcion: 'Verificación de simetría: para toda arista (A,B) con peso w, debe existir (B,A) con peso w'
        }
      });
    } catch (error) {
      console.error('Error al verificar grafo:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  /**
   * RF-018: Demostrar funcionamiento de hashCode() de Cancion
   */
  static async demostrarHashCodeCancion(req, res) {
    try {
      const { cancionId } = req.params;
      
      if (!cancionId) {
        return res.status(400).json({
          success: false,
          message: 'ID de canción es requerido'
        });
      }

      const cancion = await Cancion.findById(cancionId);
      if (!cancion) {
        return res.status(404).json({
          success: false,
          message: 'Canción no encontrada'
        });
      }

      // Usar método hashCode() del modelo (RF-018)
      const hash = cancion.hashCode();
      const hashServicio = grafoSimilitudService.hashCode(cancionId);

      res.json({
        success: true,
        message: 'HashCode de canción calculado',
        data: {
          cancion: {
            id: cancion._id,
            titulo: cancion.titulo,
            artista: cancion.artista
          },
          hashModelo: hash,
          hashServicio: hashServicio,
          hashCoincide: hash === hashServicio,
          metodo: 'hashCode() basado en id (RF-018)'
        }
      });
    } catch (error) {
      console.error('Error al demostrar hashCode:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  /**
   * RF-018: Comparar canciones usando equals()
   */
  static async compararCanciones(req, res) {
    try {
      const { cancionId1, cancionId2 } = req.body;
      
      if (!cancionId1 || !cancionId2) {
        return res.status(400).json({
          success: false,
          message: 'Se requieren dos IDs de canción para comparar'
        });
      }

      const cancion1 = await Cancion.findById(cancionId1);
      const cancion2 = await Cancion.findById(cancionId2);

      if (!cancion1 || !cancion2) {
        return res.status(404).json({
          success: false,
          message: 'Una o ambas canciones no encontradas'
        });
      }

      // Usar método equals() del modelo (RF-018)
      const sonIguales = cancion1.equals(cancion2);
      const sonIgualesServicio = grafoSimilitudService.equals(cancion1, cancion2);
      
      // Calcular hashCodes para comparación
      const hash1 = cancion1.hashCode();
      const hash2 = cancion2.hashCode();

      res.json({
        success: true,
        message: 'Comparación de canciones completada',
        data: {
          cancion1: {
            id: cancion1._id,
            titulo: cancion1.titulo,
            artista: cancion1.artista,
            hashCode: hash1
          },
          cancion2: {
            id: cancion2._id,
            titulo: cancion2.titulo,
            artista: cancion2.artista,
            hashCode: hash2
          },
          sonIgualesModelo: sonIguales,
          sonIgualesServicio: sonIgualesServicio,
          hashCodeIguales: hash1 === hash2,
          metodo: 'equals() basado en id (RF-018)'
        }
      });
    } catch (error) {
      console.error('Error al comparar canciones:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  // ==================== GRAFO SOCIAL ====================

  /**
   * RF-021: Inicializar Grafo Social
   */
  static async inicializarGrafoSocial(req, res) {
    try {
      const nodos = await grafoSocialService.initialize();
      
      res.json({
        success: true,
        message: 'Grafo Social inicializado exitosamente',
        data: {
          nodos,
          estadisticas: grafoSocialService.getEstadisticas()
        }
      });
    } catch (error) {
      console.error('Error al inicializar Grafo Social:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * RF-022: Encontrar amigos de amigos usando BFS
   */
  static async encontrarAmigosDeAmigos(req, res) {
    try {
      const { usuarioId } = req.params;
      const { nivelMaximo = 2 } = req.query;
      
      if (!usuarioId) {
        return res.status(400).json({
          success: false,
          message: 'ID de usuario es requerido'
        });
      }

      const usuario = await User.findById(usuarioId);
      if (!usuario) {
        return res.status(404).json({
          success: false,
          message: 'Usuario no encontrado'
        });
      }

      const resultado = await grafoSocialService.encontrarAmigosDeAmigos(
        usuario, 
        parseInt(nivelMaximo)
      );

      res.json({
        success: true,
        message: `Amigos de amigos de "${usuario.username}"`,
        data: {
          usuario: {
            id: usuario._id,
            username: usuario.username,
            nombre: usuario.profile?.nombre
          },
          ...resultado,
          algoritmo: 'BFS (Breadth-First Search - RF-022)',
          descripcion: 'Amigos encontrados usando recorrido BFS nivel por nivel'
        }
      });
    } catch (error) {
      console.error('Error al encontrar amigos de amigos:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  /**
   * RF-022: Encontrar camino más corto entre usuarios
   */
  static async encontrarCaminoMasCortoUsuarios(req, res) {
    try {
      const { usuarioInicioId, usuarioDestinoId } = req.params;
      
      if (!usuarioInicioId || !usuarioDestinoId) {
        return res.status(400).json({
          success: false,
          message: 'IDs de usuario de inicio y destino son requeridos'
        });
      }

      const [usuarioInicio, usuarioDestino] = await Promise.all([
        User.findById(usuarioInicioId),
        User.findById(usuarioDestinoId)
      ]);

      if (!usuarioInicio || !usuarioDestino) {
        return res.status(404).json({
          success: false,
          message: 'Uno o ambos usuarios no fueron encontrados'
        });
      }

      const resultado = grafoSocialService.encontrarCaminoMasCorto(
        usuarioInicio, 
        usuarioDestino
      );

      // Obtener información de los usuarios en el camino
      const usuariosEnCamino = [];
      for (const id of resultado.camino) {
        const usuario = await User.findById(id)
          .select('username profile.nombre');
        
        if (usuario) {
          usuariosEnCamino.push(usuario);
        }
      }

      res.json({
        success: true,
        message: 'Camino más corto entre usuarios encontrado',
        data: {
          usuarioInicio: {
            id: usuarioInicio._id,
            username: usuarioInicio.username,
            nombre: usuarioInicio.profile?.nombre
          },
          usuarioDestino: {
            id: usuarioDestino._id,
            username: usuarioDestino.username,
            nombre: usuarioDestino.profile?.nombre
          },
          ...resultado,
          usuarios: usuariosEnCamino,
          algoritmo: 'BFS (Breadth-First Search - RF-022)',
          descripcion: 'Camino más corto encontrado usando algoritmo BFS'
        }
      });
    } catch (error) {
      console.error('Error al encontrar camino entre usuarios:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  /**
   * RF-021: Obtener amigos directos de un usuario
   */
  static async obtenerAmigosDirectos(req, res) {
    try {
      const { usuarioId } = req.params;
      
      if (!usuarioId) {
        return res.status(400).json({
          success: false,
          message: 'ID de usuario es requerido'
        });
      }

      const usuario = await User.findById(usuarioId);
      if (!usuario) {
        return res.status(404).json({
          success: false,
          message: 'Usuario no encontrado'
        });
      }

      const amigosIds = grafoSocialService.getAmigosDirectos(usuario);
      
      // Obtener información de los amigos
      const amigos = [];
      for (const amigoId of amigosIds) {
        const amigo = await User.findById(amigoId)
          .select('username profile.nombre profile.avatar ultimaActividad');
        
        if (amigo) {
          amigos.push(amigo);
        }
      }

      res.json({
        success: true,
        message: `Amigos directos de "${usuario.username}"`,
        data: {
          usuario: {
            id: usuario._id,
            username: usuario.username,
            nombre: usuario.profile?.nombre
          },
          amigos,
          totalAmigos: amigos.length
        }
      });
    } catch (error) {
      console.error('Error al obtener amigos directos:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  /**
   * RF-022: Obtener sugerencias de amigos
   */
  static async obtenerSugerenciasAmigos(req, res) {
    try {
      const { usuarioId } = req.params;
      const { limite = 10 } = req.query;
      
      if (!usuarioId) {
        return res.status(400).json({
          success: false,
          message: 'ID de usuario es requerido'
        });
      }

      const usuario = await User.findById(usuarioId);
      if (!usuario) {
        return res.status(404).json({
          success: false,
          message: 'Usuario no encontrado'
        });
      }

      const sugerencias = await grafoSocialService.obtenerSugerenciasAmigos(
        usuario, 
        parseInt(limite)
      );

      res.json({
        success: true,
        message: `Sugerencias de amigos para "${usuario.username}"`,
        data: {
          usuario: {
            id: usuario._id,
            username: usuario.username,
            nombre: usuario.profile?.nombre
          },
          sugerencias,
          totalSugerencias: sugerencias.length,
          algoritmo: 'BFS - Amigos de amigos'
        }
      });
    } catch (error) {
      console.error('Error al obtener sugerencias de amigos:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  /**
   * RF-021: Obtener estadísticas del Grafo Social
   */
  static async obtenerEstadisticasSocial(req, res) {
    try {
      const estadisticas = grafoSocialService.getEstadisticas();
      
      res.json({
        success: true,
        data: {
          ...estadisticas,
          descripcion: 'Estadísticas del Grafo Social (No Dirigido - RF-021)'
        }
      });
    } catch (error) {
      console.error('Error al obtener estadísticas sociales:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  /**
   * RF-021: Verificar que el grafo social es no dirigido (simétrico)
   */
  static async verificarGrafoSocialNoDirigido(req, res) {
    try {
      const verificacion = grafoSocialService.verificarNoDirigido();
      
      res.json({
        success: true,
        message: verificacion.esNoDirigido 
          ? 'El grafo social es correctamente no dirigido (RF-021)' 
          : 'El grafo tiene inconsistencias',
        data: {
          ...verificacion,
          requerimiento: 'RF-021: Grafo No Dirigido',
          descripcion: 'Verificación de simetría: para toda conexión (A,B), debe existir (B,A)'
        }
      });
    } catch (error) {
      console.error('Error al verificar grafo social:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  /**
   * RF-022: Obtener componentes conexos (comunidades)
   */
  static async obtenerComponentesConexos(req, res) {
    try {
      const componentes = grafoSocialService.getComponentesConexos();
      
      // Obtener información de los usuarios en cada componente
      const componentesConInfo = [];
      for (const componente of componentes) {
        const usuarios = [];
        for (const usuarioId of componente.usuarios) {
          const usuario = await User.findById(usuarioId)
            .select('username profile.nombre');
          
          if (usuario) {
            usuarios.push(usuario);
          }
        }
        
        componentesConInfo.push({
          usuarios,
          tamaño: componente.tamaño
        });
      }

      res.json({
        success: true,
        message: 'Componentes conexos (comunidades) encontrados',
        data: {
          componentes: componentesConInfo,
          totalComponentes: componentesConInfo.length,
          componenteMasGrande: componentesConInfo[0]?.tamaño || 0
        }
      });
    } catch (error) {
      console.error('Error al obtener componentes conexos:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  /**
   * RF-022: Obtener usuarios más influyentes
   */
  static async obtenerUsuariosMasInfluyentes(req, res) {
    try {
      const { limite = 10 } = req.query;
      const usuariosInfluyentes = grafoSocialService.getUsuariosMasInfluyentes(parseInt(limite));
      
      // Obtener información de los usuarios
      const usuariosConInfo = [];
      for (const usuario of usuariosInfluyentes) {
        const usuarioInfo = await User.findById(usuario.id)
          .select('username profile.nombre profile.avatar');
        
        if (usuarioInfo) {
          usuariosConInfo.push({
            usuario: usuarioInfo,
            grado: usuario.grado,
            amigos: usuario.amigos
          });
        }
      }

      res.json({
        success: true,
        message: 'Usuarios más influyentes encontrados',
        data: {
          usuarios: usuariosConInfo,
          totalUsuarios: usuariosConInfo.length,
          criterio: 'Mayor grado de conexión'
        }
      });
    } catch (error) {
      console.error('Error al obtener usuarios influyentes:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }
}

module.exports = GrafoController;

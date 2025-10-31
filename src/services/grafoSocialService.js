const User = require('../models/User');

/**
 * Servicio de Grafo Social - Grafo No Dirigido
 * Implementa los requerimientos RF-021 y RF-022
 * 
 * RF-021: Grafo No Dirigido
 * - Estructura: Map<idUsuario, Set<idUsuario>>
 * - Cada arista representa una conexión social bidireccional
 * - Si A está conectado con B, entonces B está conectado con A
 * - Las conexiones se basan en relaciones de seguimiento (si A sigue a B, están conectados)
 * - No hay bucles (self-loops) - un usuario no está conectado consigo mismo
 * 
 * RF-022: Recorrido BFS (Breadth-First Search)
 * - Implementa BFS para encontrar "amigos de amigos"
 * - Explora el grafo por niveles (amigos directos, amigos de amigos, etc.)
 * - Retorna usuarios agrupados por nivel de conexión
 * - Útil para sugerencias de amigos y encontrar rutas sociales
 */
class GrafoSocialService {
  constructor() {
    // RF-021: Grafo representado como Map<idUsuario, Set<idUsuario>>
    // Esta estructura garantiza que el grafo sea no dirigido (simétrico)
    this.grafo = new Map();
    this.isInitialized = false;
  }

  /**
   * RF-021: Inicializar el grafo social cargando usuarios y sus conexiones
   */
  async initialize() {
    try {
      console.log('🔄 Inicializando Grafo Social...');
      
      const usuarios = await User.find({ activo: true })
        .select('_id username siguiendo seguidores');
      
      this.grafo.clear();
      
      // Crear nodos para cada usuario
      for (const usuario of usuarios) {
        this.grafo.set(usuario._id.toString(), new Set());
      }
      
      // Crear aristas basadas en relaciones de seguimiento
      await this._construirAristas(usuarios);
      
      this.isInitialized = true;
      console.log(`✅ Grafo Social inicializado con ${this.grafo.size} nodos`);
      
      return this.grafo.size;
    } catch (error) {
      console.error('❌ Error al inicializar Grafo Social:', error);
      throw error;
    }
  }

  /**
   * RF-021: Construir aristas del grafo no dirigido basado en relaciones sociales
   * 
   * Características del grafo no dirigido:
   * - Si A sigue a B, entonces A y B están conectados (bidireccional)
   * - Las conexiones se crean en ambas direcciones para mantener la simetría
   * - Cada relación de seguimiento crea una única conexión bidireccional
   */
  async _construirAristas(usuarios) {
    let aristasCreadas = 0;
    const conexionesProcesadas = new Set(); // Evitar duplicados
    
    for (const usuario of usuarios) {
      const idUsuario = usuario._id.toString();
      
      // RF-021: Agregar conexiones bidireccionales (grafo no dirigido)
      // Si A sigue a B, entonces A y B están conectados
      for (const siguiendoId of usuario.siguiendo) {
        const idSiguiendo = siguiendoId.toString();
        
        // Verificar que el usuario seguido existe en el grafo
        if (!this.grafo.has(idSiguiendo)) {
          continue;
        }
        
        // Crear clave única para evitar procesar la misma conexión dos veces
        const conexionKey = [idUsuario, idSiguiendo].sort().join('-');
        if (conexionesProcesadas.has(conexionKey)) {
          continue;
        }
        conexionesProcesadas.add(conexionKey);
        
        // RF-021: Agregar conexión bidireccional (A <-> B)
        this.grafo.get(idUsuario).add(idSiguiendo);
        this.grafo.get(idSiguiendo).add(idUsuario);
        
        aristasCreadas++;
      }
    }
    
    console.log(`🔗 Creadas ${aristasCreadas} conexiones bidireccionales en el grafo social`);
  }

  /**
   * RF-022: Implementar recorrido BFS para encontrar "amigos de amigos"
   * 
   * Algoritmo BFS (Breadth-First Search):
   * - Explora el grafo nivel por nivel desde el usuario inicial
   * - Nivel 0: Usuario inicial
   * - Nivel 1: Amigos directos
   * - Nivel 2: Amigos de amigos
   * - Nivel N: Amigos a N grados de separación
   * 
   * Complejidad: O(V + E) donde V es número de usuarios y E es número de conexiones
   * 
   * @param {string|Object} usuarioId - ID o instancia de User
   * @param {number} nivelMaximo - Nivel máximo de exploración (por defecto 2)
   * @returns {Object} - {amigos: Array, niveles: Object, totalAmigos: number}
   */
  bfsAmigosDeAmigos(usuarioId, nivelMaximo = 2) {
    if (!this.isInitialized) {
      throw new Error('Grafo no inicializado. Llama a initialize() primero.');
    }

    const idUsuario = usuarioId._id?.toString() || usuarioId;
    
    if (!this.grafo.has(idUsuario)) {
      return { amigos: [], niveles: {}, totalAmigos: 0 };
    }

    // RF-022: Inicializar estructuras para BFS
    const visitados = new Set();
    const cola = [{ id: idUsuario, nivel: 0 }]; // Cola FIFO para BFS
    const amigosPorNivel = {};
    const todosLosAmigos = [];

    // Inicializar niveles
    for (let i = 0; i <= nivelMaximo; i++) {
      amigosPorNivel[i] = [];
    }

    // RF-022: Algoritmo BFS principal
    while (cola.length > 0) {
      // Extraer el primer elemento de la cola (FIFO)
      const { id: actual, nivel } = cola.shift();

      // Si ya fue visitado o excede el nivel máximo, continuar
      if (visitados.has(actual) || nivel > nivelMaximo) continue;
      
      // Marcar como visitado
      visitados.add(actual);

      // No incluir al usuario original en los resultados
      if (actual !== idUsuario && nivel > 0) {
        todosLosAmigos.push({ id: actual, nivel });
        amigosPorNivel[nivel].push(actual);
      }

      // RF-022: Agregar amigos al siguiente nivel (si no excedemos el máximo)
      if (nivel < nivelMaximo) {
        const amigos = this.grafo.get(actual);
        for (const amigo of amigos) {
          // Solo agregar si no ha sido visitado
          if (!visitados.has(amigo)) {
            cola.push({ id: amigo, nivel: nivel + 1 });
          }
        }
      }
    }

    return {
      amigos: todosLosAmigos,
      niveles: amigosPorNivel,
      totalAmigos: todosLosAmigos.length,
      algoritmo: 'BFS (Breadth-First Search)',
      nivelMaximo
    };
  }

  /**
   * RF-022: Encontrar amigos de amigos con información detallada
   */
  async encontrarAmigosDeAmigos(usuarioId, nivelMaximo = 2) {
    const resultado = this.bfsAmigosDeAmigos(usuarioId, nivelMaximo);
    
    // Obtener información detallada de los usuarios
    const amigosConInfo = [];
    for (const amigo of resultado.amigos) {
      const usuario = await User.findById(amigo.id)
        .select('username profile.nombre profile.avatar ultimaActividad');
      
      if (usuario) {
        amigosConInfo.push({
          usuario,
          nivel: amigo.nivel,
          esAmigoDirecto: amigo.nivel === 1,
          esAmigoDeAmigo: amigo.nivel === 2
        });
      }
    }

    return {
      amigos: amigosConInfo,
      niveles: resultado.niveles,
      totalAmigos: resultado.totalAmigos,
      resumen: {
        amigosDirectos: amigosConInfo.filter(a => a.nivel === 1).length,
        amigosDeAmigos: amigosConInfo.filter(a => a.nivel === 2).length
      }
    };
  }

  /**
   * RF-022: Encontrar camino más corto entre dos usuarios usando BFS
   */
  encontrarCaminoMasCorto(usuarioInicio, usuarioDestino) {
    if (!this.isInitialized) {
      throw new Error('Grafo no inicializado. Llama a initialize() primero.');
    }

    const idInicio = usuarioInicio._id?.toString() || usuarioInicio;
    const idDestino = usuarioDestino._id?.toString() || usuarioDestino;

    if (!this.grafo.has(idInicio) || !this.grafo.has(idDestino)) {
      return { camino: [], distancia: -1, encontrado: false };
    }

    if (idInicio === idDestino) {
      return { camino: [idInicio], distancia: 0, encontrado: true };
    }

    const visitados = new Set();
    const cola = [{ id: idInicio, camino: [idInicio] }];
    visitados.add(idInicio);

    while (cola.length > 0) {
      const { id: actual, camino } = cola.shift();

      const amigos = this.grafo.get(actual);
      for (const amigo of amigos) {
        if (amigo === idDestino) {
          return {
            camino: [...camino, amigo],
            distancia: camino.length,
            encontrado: true
          };
        }

        if (!visitados.has(amigo)) {
          visitados.add(amigo);
          cola.push({ id: amigo, camino: [...camino, amigo] });
        }
      }
    }

    return { camino: [], distancia: -1, encontrado: false };
  }

  /**
   * RF-021: Obtener amigos directos de un usuario
   */
  getAmigosDirectos(usuarioId) {
    if (!this.isInitialized) {
      throw new Error('Grafo no inicializado. Llama a initialize() primero.');
    }

    const id = usuarioId._id?.toString() || usuarioId;
    const amigos = this.grafo.get(id);
    
    return amigos ? Array.from(amigos) : [];
  }

  /**
   * RF-021: Verificar si dos usuarios están conectados
   */
  estanConectados(usuario1, usuario2) {
    if (!this.isInitialized) {
      throw new Error('Grafo no inicializado. Llama a initialize() primero.');
    }

    const id1 = usuario1._id?.toString() || usuario1;
    const id2 = usuario2._id?.toString() || usuario2;

    const amigos1 = this.grafo.get(id1);
    return amigos1 ? amigos1.has(id2) : false;
  }

  /**
   * RF-021: Agregar conexión entre usuarios
   */
  agregarConexion(usuario1, usuario2) {
    if (!this.isInitialized) {
      throw new Error('Grafo no inicializado. Llama a initialize() primero.');
    }

    const id1 = usuario1._id?.toString() || usuario1;
    const id2 = usuario2._id?.toString() || usuario2;

    if (!this.grafo.has(id1) || !this.grafo.has(id2)) {
      return false;
    }

    // Agregar conexión bidireccional (grafo no dirigido)
    this.grafo.get(id1).add(id2);
    this.grafo.get(id2).add(id1);
    
    return true;
  }

  /**
   * RF-021: Remover conexión entre usuarios
   */
  removerConexion(usuario1, usuario2) {
    if (!this.isInitialized) {
      throw new Error('Grafo no inicializado. Llama a initialize() primero.');
    }

    const id1 = usuario1._id?.toString() || usuario1;
    const id2 = usuario2._id?.toString() || usuario2;

    if (!this.grafo.has(id1) || !this.grafo.has(id2)) {
      return false;
    }

    // Remover conexión bidireccional
    this.grafo.get(id1).delete(id2);
    this.grafo.get(id2).delete(id1);
    
    return true;
  }

  /**
   * RF-021: Verificar que el grafo es no dirigido (simétrico)
   * Verifica que para toda conexión (A, B), existe (B, A)
   * @returns {Object} - {esNoDirigido: boolean, errores: Array}
   */
  verificarNoDirigido() {
    if (!this.isInitialized) {
      return { esNoDirigido: false, error: 'Grafo no inicializado' };
    }

    const errores = [];
    
    for (const [usuarioA, amigosA] of this.grafo.entries()) {
      for (const usuarioB of amigosA) {
        // Verificar que existe conexión bidireccional
        const amigosB = this.grafo.get(usuarioB);
        if (!amigosB || !amigosB.has(usuarioA)) {
          errores.push(`Falta conexión bidireccional: ${usuarioB} -> ${usuarioA}`);
        }
      }
    }

    return {
      esNoDirigido: errores.length === 0,
      errores,
      totalVerificaciones: this.grafo.size
    };
  }

  /**
   * RF-021: Obtener estadísticas del grafo social no dirigido
   */
  getEstadisticas() {
    if (!this.isInitialized) {
      return { error: 'Grafo no inicializado' };
    }

    let totalConexiones = 0;
    let gradoPromedio = 0;
    let gradoMaximo = 0;
    let gradoMinimo = Infinity;
    const distribucionGrados = {};
    let usuariosAislados = 0;

    for (const [usuario, amigos] of this.grafo.entries()) {
      const grado = amigos.size;
      totalConexiones += grado;
      gradoMaximo = Math.max(gradoMaximo, grado);
      gradoMinimo = Math.min(gradoMinimo, grado);
      
      // Contar usuarios aislados (sin conexiones)
      if (grado === 0) {
        usuariosAislados++;
      }
      
      // Distribución de grados
      distribucionGrados[grado] = (distribucionGrados[grado] || 0) + 1;
    }

    gradoPromedio = this.grafo.size > 0 ? totalConexiones / this.grafo.size : 0;
    
    // RF-021: Dividir por 2 porque es grafo no dirigido (cada conexión se cuenta dos veces)
    const conexionesUnicas = totalConexiones / 2;

    return {
      usuarios: this.grafo.size,
      conexiones: conexionesUnicas,
      gradoPromedio: Math.round(gradoPromedio * 100) / 100,
      gradoMaximo,
      gradoMinimo,
      usuariosAislados,
      distribucionGrados,
      densidad: this.grafo.size > 1 ? 
        conexionesUnicas / (this.grafo.size * (this.grafo.size - 1) / 2) : 0,
      tipoGrafo: 'No Dirigido (RF-021)'
    };
  }

  /**
   * RF-022: Encontrar usuarios más influyentes (mayor grado)
   */
  getUsuariosMasInfluyentes(limite = 10) {
    if (!this.isInitialized) {
      throw new Error('Grafo no inicializado. Llama a initialize() primero.');
    }

    const usuariosConGrado = [];
    
    for (const [usuario, amigos] of this.grafo.entries()) {
      usuariosConGrado.push({
        id: usuario,
        grado: amigos.size,
        amigos: Array.from(amigos)
      });
    }

    return usuariosConGrado
      .sort((a, b) => b.grado - a.grado)
      .slice(0, limite);
  }

  /**
   * RF-022: Encontrar componentes conexos (comunidades)
   */
  getComponentesConexos() {
    if (!this.isInitialized) {
      throw new Error('Grafo no inicializado. Llama a initialize() primero.');
    }

    const visitados = new Set();
    const componentes = [];

    for (const usuario of this.grafo.keys()) {
      if (!visitados.has(usuario)) {
        const componente = [];
        this._dfs(usuario, visitados, componente);
        componentes.push({
          usuarios: componente,
          tamaño: componente.length
        });
      }
    }

    return componentes.sort((a, b) => b.tamaño - a.tamaño);
  }

  /**
   * DFS para encontrar componentes conexos
   */
  _dfs(usuario, visitados, componente) {
    visitados.add(usuario);
    componente.push(usuario);

    const amigos = this.grafo.get(usuario);
    for (const amigo of amigos) {
      if (!visitados.has(amigo)) {
        this._dfs(amigo, visitados, componente);
      }
    }
  }

  /**
   * RF-022: Encontrar sugerencias de amigos basadas en amigos de amigos
   */
  async obtenerSugerenciasAmigos(usuarioId, limite = 10) {
    const resultado = this.bfsAmigosDeAmigos(usuarioId, 2);
    
    // Filtrar solo amigos de amigos (nivel 2)
    const amigosDeAmigos = resultado.amigos.filter(a => a.nivel === 2);
    
    // Obtener información de los usuarios sugeridos
    const sugerencias = [];
    for (const amigo of amigosDeAmigos.slice(0, limite)) {
      const usuario = await User.findById(amigo.id)
        .select('username profile.nombre profile.avatar');
      
      if (usuario) {
        sugerencias.push({
          usuario,
          razon: 'Amigo de un amigo',
          nivel: amigo.nivel
        });
      }
    }

    return sugerencias;
  }

  /**
   * RF-021: Sincronizar grafo con base de datos
   */
  async sincronizarConBaseDatos() {
    try {
      console.log('🔄 Sincronizando Grafo Social con base de datos...');
      
      const usuarios = await User.find({ activo: true })
        .select('_id username siguiendo seguidores');
      
      // Limpiar grafo
      this.grafo.clear();
      
      // Recrear nodos
      for (const usuario of usuarios) {
        this.grafo.set(usuario._id.toString(), new Set());
      }
      
      // Recrear aristas
      await this._construirAristas(usuarios);
      
      console.log(`✅ Grafo Social sincronizado. Total usuarios: ${this.grafo.size}`);
      return this.grafo.size;
    } catch (error) {
      console.error('❌ Error al sincronizar Grafo Social:', error);
      throw error;
    }
  }
}

// Crear instancia singleton
const grafoSocialService = new GrafoSocialService();

module.exports = grafoSocialService;

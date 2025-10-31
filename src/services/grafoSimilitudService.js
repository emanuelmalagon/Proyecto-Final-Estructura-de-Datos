const Cancion = require('../models/Cancion');

/**
 * Servicio de Grafo de Similitud - Grafo Ponderado No Dirigido
 * Implementa los requerimientos RF-017, RF-018, RF-019, RF-020
 */
class GrafoSimilitudService {
  constructor() {
    // Grafo representado como Map<idCancion, Map<idCancion, peso>>
    this.grafo = new Map();
    this.isInitialized = false;
    this.umbralSimilitud = 0.3; // Umbral mínimo de similitud para crear arista
  }

  /**
   * RF-018: Implementar hashCode() basado en id de canción
   */
  hashCode(cancionId) {
    if (!cancionId) return 0;
    
    let hash = 0;
    const idString = cancionId.toString();
    for (let i = 0; i < idString.length; i++) {
      const char = idString.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convertir a entero de 32 bits
    }
    return Math.abs(hash);
  }

  /**
   * RF-018: Implementar equals() basado en id de canción
   */
  equals(cancion1, cancion2) {
    if (!cancion1 || !cancion2) return false;
    
    const id1 = typeof cancion1 === 'string' ? cancion1 : cancion1._id?.toString();
    const id2 = typeof cancion2 === 'string' ? cancion2 : cancion2._id?.toString();
    
    return id1 === id2;
  }

  /**
   * RF-017: Inicializar el grafo de similitud cargando canciones
   */
  async initialize() {
    try {
      console.log('🔄 Inicializando Grafo de Similitud...');
      
      const canciones = await Cancion.find({ estado: 'activo' })
        .select('_id titulo artista genero año duracion caracteristicas');
      
      this.grafo.clear();
      
      // Crear nodos para cada canción
      for (const cancion of canciones) {
        this.grafo.set(cancion._id.toString(), new Map());
      }
      
      // Calcular similitudes y crear aristas
      await this._construirAristas(canciones);
      
      this.isInitialized = true;
      console.log(`✅ Grafo de Similitud inicializado con ${this.grafo.size} nodos`);
      
      return this.grafo.size;
    } catch (error) {
      console.error('❌ Error al inicializar Grafo de Similitud:', error);
      throw error;
    }
  }

  /**
   * RF-019: Construir aristas del grafo ponderado no dirigido
   */
  async _construirAristas(canciones) {
    const totalCanciones = canciones.length;
    let aristasCreadas = 0;
    
    for (let i = 0; i < totalCanciones; i++) {
      for (let j = i + 1; j < totalCanciones; j++) {
        const cancion1 = canciones[i];
        const cancion2 = canciones[j];
        
        // Calcular similitud
        const similitud = this._calcularSimilitud(cancion1, cancion2);
        
        // Crear arista si la similitud supera el umbral
        if (similitud > this.umbralSimilitud) {
          const id1 = cancion1._id.toString();
          const id2 = cancion2._id.toString();
          
          // Agregar arista en ambas direcciones (grafo no dirigido)
          this.grafo.get(id1).set(id2, similitud);
          this.grafo.get(id2).set(id1, similitud);
          
          aristasCreadas++;
        }
      }
    }
    
    console.log(`🔗 Creadas ${aristasCreadas} aristas en el grafo`);
  }

  /**
   * RF-017: Calcular similitud entre dos canciones
   */
  _calcularSimilitud(cancion1, cancion2) {
    const features1 = cancion1.caracteristicas;
    const features2 = cancion2.caracteristicas;
    
    if (!features1 || !features2) return 0;
    
    const weights = {
      tempo: 0.1,
      energia: 0.2,
      valencia: 0.2,
      danceability: 0.15,
      instrumentalness: 0.1,
      acousticness: 0.15,
      loudness: 0.1
    };
    
    let similitud = 0;
    let totalWeight = 0;
    
    for (const [feature, weight] of Object.entries(weights)) {
      if (features1[feature] !== undefined && features2[feature] !== undefined) {
        const diff = Math.abs(features1[feature] - features2[feature]);
        const normalizedDiff = feature === 'tempo' ? diff / 300 : diff;
        similitud += weight * (1 - normalizedDiff);
        totalWeight += weight;
      }
    }
    
    return totalWeight > 0 ? similitud / totalWeight : 0;
  }

  /**
   * RF-020: Implementar algoritmo Dijkstra para encontrar rutas de mayor similitud
   */
  dijkstra(cancionInicio, cancionDestino) {
    if (!this.isInitialized) {
      throw new Error('Grafo no inicializado. Llama a initialize() primero.');
    }

    const idInicio = cancionInicio._id?.toString() || cancionInicio;
    const idDestino = cancionDestino._id?.toString() || cancionDestino;

    if (!this.grafo.has(idInicio) || !this.grafo.has(idDestino)) {
      return { path: [], distance: Infinity, found: false };
    }

    // Inicializar distancias (mayor distancia = menor similitud)
    const distancias = new Map();
    const anteriores = new Map();
    const visitados = new Set();
    const colaPrioridad = [];

    // Inicializar todas las distancias como infinito
    for (const nodo of this.grafo.keys()) {
      distancias.set(nodo, Infinity);
    }
    distancias.set(idInicio, 0);

    // Agregar nodo inicial a la cola
    colaPrioridad.push({ nodo: idInicio, distancia: 0 });

    while (colaPrioridad.length > 0) {
      // Ordenar por distancia (menor primero)
      colaPrioridad.sort((a, b) => a.distancia - b.distancia);
      const { nodo: actual, distancia: distActual } = colaPrioridad.shift();

      if (visitados.has(actual)) continue;
      visitados.add(actual);

      // Si llegamos al destino, construir el camino
      if (actual === idDestino) {
        const path = this._construirCamino(anteriores, idInicio, idDestino);
        return {
          path,
          distance: distActual,
          similarity: 1 - distActual, // Convertir distancia a similitud
          found: true
        };
      }

      // Explorar vecinos
      const vecinos = this.grafo.get(actual);
      for (const [vecino, peso] of vecinos.entries()) {
        if (visitados.has(vecino)) continue;

        // La distancia es 1 - similitud (mayor similitud = menor distancia)
        const nuevaDistancia = distActual + (1 - peso);

        if (nuevaDistancia < distancias.get(vecino)) {
          distancias.set(vecino, nuevaDistancia);
          anteriores.set(vecino, actual);
          colaPrioridad.push({ nodo: vecino, distancia: nuevaDistancia });
        }
      }
    }

    return { path: [], distance: Infinity, found: false };
  }

  /**
   * Construir camino desde el destino hasta el inicio
   */
  _construirCamino(anteriores, inicio, destino) {
    const path = [];
    let actual = destino;

    while (actual !== undefined) {
      path.unshift(actual);
      actual = anteriores.get(actual);
    }

    return path;
  }

  /**
   * RF-020: Encontrar canciones más similares usando Dijkstra
   */
  async encontrarCancionesSimilares(cancionId, limite = 10) {
    if (!this.isInitialized) {
      await this.initialize();
    }

    const idCancion = cancionId._id?.toString() || cancionId;
    
    if (!this.grafo.has(idCancion)) {
      return [];
    }

    const resultados = [];
    const visitados = new Set();
    const colaPrioridad = [{ nodo: idCancion, distancia: 0 }];

    while (colaPrioridad.length > 0 && resultados.length < limite) {
      colaPrioridad.sort((a, b) => a.distancia - b.distancia);
      const { nodo: actual, distancia: distActual } = colaPrioridad.shift();

      if (visitados.has(actual) || actual === idCancion) continue;
      visitados.add(actual);

      // Obtener información de la canción
      const cancion = await Cancion.findById(actual).select('titulo artista genero');
      if (cancion) {
        resultados.push({
          cancion,
          similitud: 1 - distActual,
          distancia: distActual
        });
      }

      // Agregar vecinos a la cola
      const vecinos = this.grafo.get(actual);
      for (const [vecino, peso] of vecinos.entries()) {
        if (!visitados.has(vecino)) {
          colaPrioridad.push({
            nodo: vecino,
            distancia: distActual + (1 - peso)
          });
        }
      }
    }

    return resultados.sort((a, b) => b.similitud - a.similitud);
  }

  /**
   * RF-019: Obtener vecinos de una canción
   */
  getVecinos(cancionId) {
    if (!this.isInitialized) {
      throw new Error('Grafo no inicializado. Llama a initialize() primero.');
    }

    const id = cancionId._id?.toString() || cancionId;
    const vecinos = this.grafo.get(id);
    
    return vecinos ? Array.from(vecinos.entries()).map(([idVecino, peso]) => ({
      id: idVecino,
      similitud: peso
    })) : [];
  }

  /**
   * RF-019: Obtener estadísticas del grafo
   */
  getEstadisticas() {
    if (!this.isInitialized) {
      return { error: 'Grafo no inicializado' };
    }

    let totalAristas = 0;
    let gradoPromedio = 0;
    let gradoMaximo = 0;
    let gradoMinimo = Infinity;

    for (const [nodo, vecinos] of this.grafo.entries()) {
      const grado = vecinos.size;
      totalAristas += grado;
      gradoMaximo = Math.max(gradoMaximo, grado);
      gradoMinimo = Math.min(gradoMinimo, grado);
    }

    gradoPromedio = this.grafo.size > 0 ? totalAristas / this.grafo.size : 0;

    return {
      nodos: this.grafo.size,
      aristas: totalAristas / 2, // Dividir por 2 porque es no dirigido
      gradoPromedio: Math.round(gradoPromedio * 100) / 100,
      gradoMaximo,
      gradoMinimo,
      densidad: this.grafo.size > 1 ? 
        (totalAristas / 2) / (this.grafo.size * (this.grafo.size - 1) / 2) : 0,
      umbralSimilitud: this.umbralSimilitud
    };
  }

  /**
   * RF-019: Agregar nueva canción al grafo
   */
  async agregarCancion(cancion) {
    if (!this.isInitialized) {
      await this.initialize();
    }

    const idCancion = cancion._id.toString();
    
    if (this.grafo.has(idCancion)) {
      return false; // Ya existe
    }

    // Agregar nodo
    this.grafo.set(idCancion, new Map());

    // Obtener todas las canciones para calcular similitudes
    const todasLasCanciones = await Cancion.find({ estado: 'activo' })
      .select('_id titulo artista genero año duracion caracteristicas');

    // Calcular similitudes con todas las canciones existentes
    for (const otraCancion of todasLasCanciones) {
      if (otraCancion._id.toString() === idCancion) continue;

      const similitud = this._calcularSimilitud(cancion, otraCancion);
      
      if (similitud > this.umbralSimilitud) {
        const idOtra = otraCancion._id.toString();
        this.grafo.get(idCancion).set(idOtra, similitud);
        this.grafo.get(idOtra).set(idCancion, similitud);
      }
    }

    return true;
  }

  /**
   * RF-019: Remover canción del grafo
   */
  removerCancion(cancionId) {
    if (!this.isInitialized) {
      throw new Error('Grafo no inicializado. Llama a initialize() primero.');
    }

    const id = cancionId._id?.toString() || cancionId;
    
    if (!this.grafo.has(id)) {
      return false;
    }

    // Remover aristas con otros nodos
    const vecinos = this.grafo.get(id);
    for (const vecino of vecinos.keys()) {
      this.grafo.get(vecino).delete(id);
    }

    // Remover nodo
    this.grafo.delete(id);
    return true;
  }

  /**
   * RF-020: Encontrar camino más corto entre dos canciones
   */
  async encontrarCaminoMasCorto(cancionInicio, cancionDestino) {
    const resultado = this.dijkstra(cancionInicio, cancionDestino);
    
    if (!resultado.found) {
      return resultado;
    }

    // Obtener información de las canciones en el camino
    const cancionesEnCamino = [];
    for (const id of resultado.path) {
      const cancion = await Cancion.findById(id).select('titulo artista genero');
      if (cancion) {
        cancionesEnCamino.push(cancion);
      }
    }

    return {
      ...resultado,
      canciones: cancionesEnCamino
    };
  }

  /**
   * RF-019: Obtener componentes conexos del grafo
   */
  getComponentesConexos() {
    if (!this.isInitialized) {
      throw new Error('Grafo no inicializado. Llama a initialize() primero.');
    }

    const visitados = new Set();
    const componentes = [];

    for (const nodo of this.grafo.keys()) {
      if (!visitados.has(nodo)) {
        const componente = [];
        this._dfs(nodo, visitados, componente);
        componentes.push(componente);
      }
    }

    return componentes;
  }

  /**
   * DFS para encontrar componentes conexos
   */
  _dfs(nodo, visitados, componente) {
    visitados.add(nodo);
    componente.push(nodo);

    const vecinos = this.grafo.get(nodo);
    for (const vecino of vecinos.keys()) {
      if (!visitados.has(vecino)) {
        this._dfs(vecino, visitados, componente);
      }
    }
  }
}

// Crear instancia singleton
const grafoSimilitudService = new GrafoSimilitudService();

module.exports = grafoSimilitudService;

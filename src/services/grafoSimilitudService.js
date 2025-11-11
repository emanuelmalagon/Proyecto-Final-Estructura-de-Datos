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

const Cancion = require('../models/Cancion');

/**
 * Servicio de Grafo de Similitud - Grafo Ponderado No Dirigido
 * Implementa los requerimientos RF-017, RF-018, RF-019, RF-020
 * 
 * RF-019: Grafo Ponderado No Dirigido
 * - Estructura: Map<idCancion, Map<idCancion, peso>>
 * - Cada arista tiene un peso que representa la similitud (0-1)
 * - Las aristas son bidireccionales: si A está conectado a B con peso w,
 *   entonces B está conectado a A con el mismo peso w
 * - No hay bucles (self-loops) - una canción no está conectada consigo misma
 * 
 * RF-020: Algoritmo Dijkstra
 * - Encuentra el camino de menor costo (mayor similitud) entre dos nodos
 * - La distancia se calcula como 1 - similitud, por lo que menor distancia = mayor similitud
 * - Retorna el camino completo y la similitud total del camino
 */
class GrafoSimilitudService {
  constructor() {
    // RF-019: Grafo representado como Map<idCancion, Map<idCancion, peso>>
    // Esta estructura garantiza que el grafo sea no dirigido (simétrico)
    this.grafo = new Map();
    this.isInitialized = false;
    this.umbralSimilitud = 0.3; // Umbral mínimo de similitud para crear arista
  }

  /**
   * RF-018: Implementar hashCode() basado en id de canción
   * Utiliza el método hashCode() del modelo Cancion si está disponible
   */
  hashCode(cancionId) {
    if (!cancionId) return 0;
    
    // Si cancionId es una instancia de Cancion con método hashCode(), usarlo
    if (typeof cancionId.hashCode === 'function') {
      return cancionId.hashCode();
    }
    
    // Fallback: cálculo manual del hash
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
   * Utiliza el método equals() del modelo Cancion si está disponible
   */
  equals(cancion1, cancion2) {
    if (!cancion1 || !cancion2) return false;
    
    // Si cancion1 tiene método equals(), usarlo (método del modelo)
    if (typeof cancion1.equals === 'function') {
      return cancion1.equals(cancion2);
    }
    
    // Fallback: comparación manual por id
    const id1 = typeof cancion1 === 'string' ? cancion1 : cancion1._id?.toString();
    const id2 = typeof cancion2 === 'string' ? cancion2 : cancion2._id?.toString();
    
    return id1 === id2;
  }

  /**
   * RF-017: Inicializar el grafo de similitud cargando canciones
   * Cada canción funciona como nodo en el grafo (RF-017)
   */
  async initialize() {
    try {
      console.log('🔄 Inicializando Grafo de Similitud...');
      
      const canciones = await Cancion.find({ estado: 'activo' })
        .select('_id titulo artista genero año duracion caracteristicas');
      
      this.grafo.clear();
      
      // RF-017: Crear nodos para cada canción que pueda ser nodo
      for (const cancion of canciones) {
        // Usar método del modelo si está disponible
        const idCancion = typeof cancion.getIdAsString === 'function' 
          ? cancion.getIdAsString() 
          : cancion._id.toString();
        
        // Verificar si puede ser nodo usando método del modelo
        const puedeSerNodo = typeof cancion.puedeSerNodo === 'function'
          ? cancion.puedeSerNodo()
          : (cancion.caracteristicas && Object.keys(cancion.caracteristicas).length > 0);
        
        if (puedeSerNodo) {
          this.grafo.set(idCancion, new Map());
        }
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
   * 
   * Características del grafo no dirigido:
   * - Si hay una arista entre A y B con peso w, también existe entre B y A con peso w
   * - Las aristas se crean bidireccionalmente para mantener la simetría
   * - El peso representa la similitud musical entre dos canciones (0-1)
   */
  async _construirAristas(canciones) {
    const totalCanciones = canciones.length;
    let aristasCreadas = 0;
    
    // Solo procesar pares únicos (i < j) para evitar duplicados
    for (let i = 0; i < totalCanciones; i++) {
      for (let j = i + 1; j < totalCanciones; j++) {
        const cancion1 = canciones[i];
        const cancion2 = canciones[j];
        
        // Verificar que ambas canciones pueden ser nodos
        const id1 = typeof cancion1.getIdAsString === 'function' 
          ? cancion1.getIdAsString() 
          : cancion1._id.toString();
        const id2 = typeof cancion2.getIdAsString === 'function' 
          ? cancion2.getIdAsString() 
          : cancion2._id.toString();
        
        if (!this.grafo.has(id1) || !this.grafo.has(id2)) {
          continue;
        }
        
        // Calcular similitud (RF-019: peso de la arista)
        const similitud = this._calcularSimilitud(cancion1, cancion2);
        
        // RF-019: Crear arista si la similitud supera el umbral
        // Las aristas se crean bidireccionalmente (grafo no dirigido)
        if (similitud > this.umbralSimilitud) {
          // Arista A -> B con peso w
          this.grafo.get(id1).set(id2, similitud);
          // Arista B -> A con peso w (simetría)
          this.grafo.get(id2).set(id1, similitud);
          
          aristasCreadas++;
        }
      }
    }
    
    console.log(`🔗 Creadas ${aristasCreadas} aristas bidireccionales en el grafo`);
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
   * 
   * El algoritmo encuentra el camino de menor costo entre dos nodos,
   * donde el costo se calcula como 1 - similitud. Por lo tanto:
   * - Menor distancia = Mayor similitud acumulada
   * - El camino retornado es el de mayor similitud total
   * 
   * Complejidad: O(V^2) donde V es el número de nodos
   * (Se puede optimizar a O((V + E) log V) con un heap binario)
   * 
   * @param {string|Object} cancionInicio - ID o instancia de Cancion de inicio
   * @param {string|Object} cancionDestino - ID o instancia de Cancion de destino
   * @returns {Object} - {path: string[], distance: number, similarity: number, found: boolean}
   */
  dijkstra(cancionInicio, cancionDestino) {
    if (!this.isInitialized) {
      throw new Error('Grafo no inicializado. Llama a initialize() primero.');
    }

    const idInicio = cancionInicio._id?.toString() || cancionInicio;
    const idDestino = cancionDestino._id?.toString() || cancionDestino;

    // Verificar que ambos nodos existen en el grafo
    if (!this.grafo.has(idInicio) || !this.grafo.has(idDestino)) {
      return { path: [], distance: Infinity, similarity: 0, found: false };
    }

    // Caso especial: mismo nodo
    if (idInicio === idDestino) {
      return { 
        path: [idInicio], 
        distance: 0, 
        similarity: 1, 
        found: true 
      };
    }

    // RF-020: Inicializar estructuras para Dijkstra
    const distancias = new Map();      // Distancia mínima desde el inicio
    const anteriores = new Map();      // Nodo anterior en el camino óptimo
    const visitados = new Set();       // Nodos ya visitados
    const colaPrioridad = [];          // Cola de prioridad (distancia, nodo)

    // Inicializar todas las distancias como infinito
    for (const nodo of this.grafo.keys()) {
      distancias.set(nodo, Infinity);
    }
    distancias.set(idInicio, 0);

    // Agregar nodo inicial a la cola de prioridad
    colaPrioridad.push({ nodo: idInicio, distancia: 0 });

    // RF-020: Algoritmo Dijkstra principal
    while (colaPrioridad.length > 0) {
      // Extraer nodo con menor distancia (menor primero = mayor similitud)
      colaPrioridad.sort((a, b) => a.distancia - b.distancia);
      const { nodo: actual, distancia: distActual } = colaPrioridad.shift();

      // Si ya fue visitado, continuar
      if (visitados.has(actual)) continue;
      visitados.add(actual);

      // RF-020: Si llegamos al destino, construir y retornar el camino
      if (actual === idDestino) {
        const path = this._construirCamino(anteriores, idInicio, idDestino);
        const similitudTotal = this._calcularSimilitudCamino(path);
        return {
          path,
          distance: distActual,
          similarity: similitudTotal,
          found: true
        };
      }

      // RF-020: Explorar vecinos del nodo actual
      const vecinos = this.grafo.get(actual);
      for (const [vecino, similitud] of vecinos.entries()) {
        if (visitados.has(vecino)) continue;

        // Calcular nueva distancia: distancia actual + (1 - similitud)
        // Mayor similitud = menor distancia
        const nuevaDistancia = distActual + (1 - similitud);

        // Si encontramos un camino mejor, actualizar
        if (nuevaDistancia < distancias.get(vecino)) {
          distancias.set(vecino, nuevaDistancia);
          anteriores.set(vecino, actual);
          colaPrioridad.push({ nodo: vecino, distancia: nuevaDistancia });
        }
      }
    }

    // No se encontró camino
    return { path: [], distance: Infinity, similarity: 0, found: false };
  }

  /**
   * Calcular similitud total de un camino en el grafo
   * @private
   */
  _calcularSimilitudCamino(path) {
    if (path.length < 2) return path.length === 1 ? 1 : 0;
    
    let similitudTotal = 1;
    for (let i = 0; i < path.length - 1; i++) {
      const nodoActual = path[i];
      const nodoSiguiente = path[i + 1];
      const vecinos = this.grafo.get(nodoActual);
      if (vecinos && vecinos.has(nodoSiguiente)) {
        // Multiplicar similitudes (cadena de similitud)
        similitudTotal *= vecinos.get(nodoSiguiente);
      }
    }
    return similitudTotal;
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
   * RF-019: Verificar que el grafo es no dirigido (simétrico)
   * Verifica que para toda arista (A, B) con peso w, existe (B, A) con peso w
   * @returns {Object} - {esNoDirigido: boolean, errores: Array}
   */
  verificarNoDirigido() {
    if (!this.isInitialized) {
      return { esNoDirigido: false, error: 'Grafo no inicializado' };
    }

    const errores = [];
    
    for (const [nodoA, vecinos] of this.grafo.entries()) {
      for (const [nodoB, pesoAB] of vecinos.entries()) {
        // Verificar que existe arista bidireccional
        const vecinosB = this.grafo.get(nodoB);
        if (!vecinosB || !vecinosB.has(nodoA)) {
          errores.push(`Falta arista bidireccional: ${nodoB} -> ${nodoA}`);
          continue;
        }
        
        // Verificar que los pesos son iguales
        const pesoBA = vecinosB.get(nodoA);
        if (pesoAB !== pesoBA) {
          errores.push(`Pesos asimétricos: ${nodoA}-${nodoB} (${pesoAB} vs ${pesoBA})`);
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
   * RF-019: Obtener estadísticas del grafo ponderado no dirigido
   */
  getEstadisticas() {
    if (!this.isInitialized) {
      return { error: 'Grafo no inicializado' };
    }

    let totalAristas = 0;
    let gradoPromedio = 0;
    let gradoMaximo = 0;
    let gradoMinimo = Infinity;
    let pesoPromedio = 0;
    let pesoMaximo = 0;
    let pesoMinimo = Infinity;
    let totalPesos = 0;

    for (const [nodo, vecinos] of this.grafo.entries()) {
      const grado = vecinos.size;
      totalAristas += grado;
      gradoMaximo = Math.max(gradoMaximo, grado);
      gradoMinimo = Math.min(gradoMinimo, grado);
      
      // Calcular estadísticas de pesos
      for (const peso of vecinos.values()) {
        pesoPromedio += peso;
        pesoMaximo = Math.max(pesoMaximo, peso);
        pesoMinimo = Math.min(pesoMinimo, peso);
        totalPesos++;
      }
    }

    gradoPromedio = this.grafo.size > 0 ? totalAristas / this.grafo.size : 0;
    pesoPromedio = totalPesos > 0 ? pesoPromedio / totalPesos : 0;
    
    // RF-019: Dividir por 2 porque es grafo no dirigido (cada arista se cuenta dos veces)
    const aristasUnicas = totalAristas / 2;

    return {
      nodos: this.grafo.size,
      aristas: aristasUnicas,
      gradoPromedio: Math.round(gradoPromedio * 100) / 100,
      gradoMaximo,
      gradoMinimo,
      pesoPromedio: Math.round(pesoPromedio * 1000) / 1000,
      pesoMaximo: Math.round(pesoMaximo * 1000) / 1000,
      pesoMinimo: Math.round(pesoMinimo * 1000) / 1000,
      densidad: this.grafo.size > 1 ? 
        aristasUnicas / (this.grafo.size * (this.grafo.size - 1) / 2) : 0,
      umbralSimilitud: this.umbralSimilitud,
      tipoGrafo: 'Ponderado No Dirigido (RF-019)'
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
   * RF-020: Encontrar camino más corto entre dos canciones usando Dijkstra
   * Retorna el camino de mayor similitud entre dos canciones
   */
  async encontrarCaminoMasCorto(cancionInicio, cancionDestino) {
    // RF-020: Usar algoritmo Dijkstra para encontrar el camino óptimo
    const resultado = this.dijkstra(cancionInicio, cancionDestino);
    
    if (!resultado.found) {
      return resultado;
    }

    // Obtener información detallada de las canciones en el camino
    const cancionesEnCamino = [];
    for (const id of resultado.path) {
      const cancion = await Cancion.findById(id)
        .select('titulo artista genero año duracion');
      if (cancion) {
        cancionesEnCamino.push({
          id: cancion._id,
          titulo: cancion.titulo,
          artista: cancion.artista,
          genero: cancion.genero,
          año: cancion.año,
          duracion: cancion.duracion
        });
      }
    }

    // Calcular similitudes entre nodos consecutivos en el camino
    const similitudesAristas = [];
    for (let i = 0; i < resultado.path.length - 1; i++) {
      const nodoA = resultado.path[i];
      const nodoB = resultado.path[i + 1];
      const vecinos = this.grafo.get(nodoA);
      if (vecinos && vecinos.has(nodoB)) {
        similitudesAristas.push({
          desde: nodoA,
          hasta: nodoB,
          similitud: vecinos.get(nodoB)
        });
      }
    }

    return {
      ...resultado,
      canciones: cancionesEnCamino,
      similitudesAristas,
      algoritmo: 'Dijkstra (RF-020)',
      descripcion: 'Camino de mayor similitud encontrado usando algoritmo Dijkstra'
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

const Cancion = require('../models/Cancion');

/**
 * Nodo del Trie (Árbol de Prefijos)
 * Cada nodo representa un carácter en el árbol
 */
class TrieNode {
  constructor() {
    this.children = new Map(); // Map<caracter, TrieNode>
    this.isEndOfWord = false;  // Indica si este nodo marca el final de una palabra
    this.words = [];            // Lista de palabras completas que terminan en este nodo
  }
}

/**
 * Servicio de Trie para Autocompletado - Árbol de Prefijos
 * Implementa los requerimientos RF-023 y RF-024
 * 
 * RF-023: Implementarse como un Árbol de Prefijos (Trie)
 * - Estructura de árbol donde cada nodo representa un carácter
 * - Los hijos de un nodo representan los posibles caracteres siguientes
 * - Eficiente para búsquedas por prefijo
 * 
 * RF-024: Devolver todas las palabras que comiencen con un prefijo dado
 * - Dado un prefijo, recorre el Trie hasta encontrar el nodo correspondiente
 * - Desde ese nodo, recorre todos los caminos para encontrar palabras completas
 * - Retorna todas las palabras que comienzan con el prefijo
 */
class TrieAutocompletadoService {
  constructor() {
    // RF-023: Raíz del Trie (nodo vacío que representa el inicio)
    this.root = new TrieNode();
    this.isInitialized = false;
    this.totalWords = 0;
    this.trieType = 'titulo'; // Por defecto indexa títulos de canciones
  }

  /**
   * RF-023: Insertar una palabra en el Trie
   * @param {string} word - Palabra a insertar
   * @param {Object} metadata - Metadatos asociados a la palabra (opcional)
   */
  insert(word, metadata = null) {
    if (!word || typeof word !== 'string') return false;

    // Normalizar la palabra (minúsculas, sin espacios extra)
    const normalizedWord = word.trim().toLowerCase();
    if (normalizedWord.length === 0) return false;

    let currentNode = this.root;

    // RF-023: Recorrer el Trie carácter por carácter
    for (const char of normalizedWord) {
      // Si no existe el hijo para este carácter, crearlo
      if (!currentNode.children.has(char)) {
        currentNode.children.set(char, new TrieNode());
      }
      
      // Mover al siguiente nodo
      currentNode = currentNode.children.get(char);
    }

    // RF-023: Marcar el nodo final como fin de palabra
    currentNode.isEndOfWord = true;
    
    // Agregar la palabra original (no normalizada) a la lista
    const wordEntry = {
      word: word.trim(),
      normalized: normalizedWord,
      metadata: metadata
    };
    
    // Evitar duplicados
    const exists = currentNode.words.some(w => w.normalized === normalizedWord);
    if (!exists) {
      currentNode.words.push(wordEntry);
      this.totalWords++;
    }

    return true;
  }

  /**
   * RF-024: Buscar todas las palabras que comiencen con un prefijo dado
   * @param {string} prefix - Prefijo a buscar
   * @param {number} limit - Límite de resultados (opcional)
   * @returns {Array} - Array de palabras que comienzan con el prefijo
   */
  buscarPorPrefijo(prefix, limit = null) {
    if (!prefix || typeof prefix !== 'string') return [];

    const normalizedPrefix = prefix.trim().toLowerCase();
    if (normalizedPrefix.length === 0) return [];

    let currentNode = this.root;

    // RF-024: Navegar hasta el nodo correspondiente al prefijo
    for (const char of normalizedPrefix) {
      if (!currentNode.children.has(char)) {
        // Si no existe el prefijo, no hay palabras que comiencen con él
        return [];
      }
      currentNode = currentNode.children.get(char);
    }

    // RF-024: Desde el nodo del prefijo, encontrar todas las palabras
    const results = [];
    this._findAllWords(currentNode, normalizedPrefix, results, limit);

    return results;
  }

  /**
   * RF-024: Método auxiliar para encontrar todas las palabras desde un nodo
   * @private
   */
  _findAllWords(node, currentPrefix, results, limit) {
    // Si hemos alcanzado el límite, detener
    if (limit !== null && results.length >= limit) return;

    // RF-024: Si este nodo marca el fin de una palabra, agregar todas las palabras
    if (node.isEndOfWord) {
      for (const wordEntry of node.words) {
        if (limit !== null && results.length >= limit) break;
        results.push(wordEntry);
      }
    }

    // RF-024: Recorrer recursivamente todos los hijos
    for (const [char, childNode] of node.children.entries()) {
      this._findAllWords(childNode, currentPrefix + char, results, limit);
    }
  }

  /**
   * RF-023: Verificar si una palabra existe en el Trie
   * @param {string} word - Palabra a buscar
   * @returns {boolean} - True si la palabra existe
   */
  buscarPalabra(word) {
    if (!word || typeof word !== 'string') return false;

    const normalizedWord = word.trim().toLowerCase();
    let currentNode = this.root;

    // Recorrer el Trie carácter por carácter
    for (const char of normalizedWord) {
      if (!currentNode.children.has(char)) {
        return false;
      }
      currentNode = currentNode.children.get(char);
    }

    // Verificar si es una palabra completa
    return currentNode.isEndOfWord;
  }

  /**
   * RF-023: Eliminar una palabra del Trie
   * @param {string} word - Palabra a eliminar
   * @returns {boolean} - True si se eliminó correctamente
   */
  eliminarPalabra(word) {
    if (!word || typeof word !== 'string') return false;

    const normalizedWord = word.trim().toLowerCase();
    return this._eliminarRecursivo(this.root, normalizedWord, 0);
  }

  /**
   * Método auxiliar recursivo para eliminar una palabra
   * @private
   */
  _eliminarRecursivo(node, word, index) {
    if (!node) return false;

    // Si hemos llegado al final de la palabra
    if (index === word.length) {
      if (!node.isEndOfWord) return false;

      // Eliminar el marcador de fin de palabra
      node.isEndOfWord = false;
      node.words = [];

      // Si el nodo no tiene hijos, puede ser eliminado
      return node.children.size === 0;
    }

    const char = word[index];
    const childNode = node.children.get(char);

    if (!childNode) return false;

    // Recursivamente eliminar
    const shouldDeleteChild = this._eliminarRecursivo(childNode, word, index + 1);

    if (shouldDeleteChild) {
      node.children.delete(char);
      // Si el nodo actual no es fin de palabra y no tiene más hijos, puede ser eliminado
      return !node.isEndOfWord && node.children.size === 0;
    }

    return false;
  }

  /**
   * RF-023: Contar el número de palabras en el Trie
   * @returns {number} - Número total de palabras
   */
  contarPalabras() {
    return this.totalWords;
  }

  /**
   * RF-023: Obtener estadísticas del Trie
   * @returns {Object} - Estadísticas del Trie
   */
  getEstadisticas() {
    const stats = {
      totalPalabras: this.totalWords,
      totalNodos: this._contarNodos(this.root),
      altura: this._calcularAltura(this.root),
      tipo: this.trieType,
      isInitialized: this.isInitialized
    };

    return stats;
  }

  /**
   * Contar el número total de nodos en el Trie
   * @private
   */
  _contarNodos(node) {
    if (!node) return 0;

    let count = 1; // Contar el nodo actual
    for (const childNode of node.children.values()) {
      count += this._contarNodos(childNode);
    }

    return count;
  }

  /**
   * Calcular la altura máxima del Trie
   * @private
   */
  _calcularAltura(node) {
    if (!node || node.children.size === 0) return 0;

    let maxHeight = 0;
    for (const childNode of node.children.values()) {
      const height = 1 + this._calcularAltura(childNode);
      maxHeight = Math.max(maxHeight, height);
    }

    return maxHeight;
  }

  /**
   * RF-023: Limpiar el Trie
   */
  limpiar() {
    this.root = new TrieNode();
    this.totalWords = 0;
    this.isInitialized = false;
  }

  /**
   * RF-024: Inicializar el Trie con palabras de canciones
   * @param {string} tipo - Tipo de índice: 'titulo', 'artista', 'album', 'genero'
   */
  async initialize(tipo = 'titulo') {
    try {
      console.log(`🔄 Inicializando Trie para autocompletado (tipo: ${tipo})...`);
      
      this.limpiar();
      this.trieType = tipo;

      // Obtener todas las canciones activas
      const canciones = await Cancion.find({ estado: 'activo' })
        .select(`titulo artista album genero ${tipo}`);

      let palabrasInsertadas = 0;

      for (const cancion of canciones) {
        let valor = '';
        
        // Obtener el valor según el tipo
        switch (tipo) {
          case 'titulo':
            valor = cancion.titulo;
            break;
          case 'artista':
            valor = cancion.artista;
            break;
          case 'album':
            valor = cancion.album;
            break;
          case 'genero':
            valor = cancion.genero;
            break;
          default:
            valor = cancion.titulo;
        }

        if (valor && valor.trim().length > 0) {
          // Insertar la palabra con metadatos de la canción
          const inserted = this.insert(valor, {
            cancionId: cancion._id,
            titulo: cancion.titulo,
            artista: cancion.artista,
            album: cancion.album,
            genero: cancion.genero
          });

          if (inserted) {
            palabrasInsertadas++;
          }
        }
      }

      this.isInitialized = true;
      console.log(`✅ Trie inicializado con ${palabrasInsertadas} palabras únicas`);
      
      return {
        palabrasInsertadas,
        estadisticas: this.getEstadisticas()
      };
    } catch (error) {
      console.error('❌ Error al inicializar Trie:', error);
      throw error;
    }
  }

  /**
   * RF-024: Autocompletado con información de canciones
   * @param {string} prefix - Prefijo a buscar
   * @param {number} limit - Límite de resultados
   * @returns {Array} - Array de sugerencias con información de canciones
   */
  async autocompletar(prefix, limit = 10) {
    if (!this.isInitialized) {
      await this.initialize(this.trieType);
    }

    // RF-024: Buscar todas las palabras que comiencen con el prefijo
    const palabras = this.buscarPorPrefijo(prefix, limit);

    // Obtener información detallada de las canciones si hay metadatos
    const sugerencias = palabras.map(wordEntry => ({
      valor: wordEntry.word,
      tipo: this.trieType,
      metadata: wordEntry.metadata || null
    }));

    return sugerencias;
  }

  /**
   * RF-023: Obtener palabras comunes (con más ocurrencias)
   * @param {number} limit - Límite de resultados
   * @returns {Array} - Array de palabras más comunes
   */
  obtenerPalabrasComunes(limit = 10) {
    const allWords = [];
    this._findAllWords(this.root, '', allWords, null);

    // Contar ocurrencias por palabra normalizada
    const wordCounts = new Map();
    for (const wordEntry of allWords) {
      const count = wordCounts.get(wordEntry.normalized) || 0;
      wordCounts.set(wordEntry.normalized, count + wordEntry.metadata ? 1 : 1);
    }

    // Ordenar por frecuencia y retornar las más comunes
    return Array.from(wordCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([word, count]) => ({ word, count }));
  }
}

// Crear instancia singleton
const trieAutocompletadoService = new TrieAutocompletadoService();

module.exports = trieAutocompletadoService;


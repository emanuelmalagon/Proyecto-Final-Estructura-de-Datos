const User = require('../models/User');

/**
 * Servicio de gestión de usuarios con HashMap para acceso O(1)
 * Implementa los requerimientos RF-014 y RF-015
 */
class UserHashMapService {
  constructor() {
    // HashMap para acceso O(1) por username
    this.userHashMap = new Map();
    this.isInitialized = false;
  }

  /**
   * Inicializar el HashMap cargando todos los usuarios desde la base de datos
   */
  async initialize() {
    try {
      console.log('🔄 Inicializando HashMap de usuarios...');
      
      const users = await User.find({}).select('username email profile.nombre cancionesFavoritas');
      
      // Limpiar HashMap existente
      this.userHashMap.clear();
      
      // Cargar usuarios en el HashMap
      for (const user of users) {
        this.userHashMap.set(user.username, user);
      }
      
      this.isInitialized = true;
      console.log(`✅ HashMap inicializado con ${this.userHashMap.size} usuarios`);
      
      return this.userHashMap.size;
    } catch (error) {
      console.error('❌ Error al inicializar HashMap de usuarios:', error);
      throw error;
    }
  }

  /**
   * RF-015: Implementar hashCode() basado en username
   * Genera un hash consistente para el username
   */
  hashCode(username) {
    if (!username) return 0;
    
    let hash = 0;
    for (let i = 0; i < username.length; i++) {
      const char = username.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convertir a entero de 32 bits
    }
    return Math.abs(hash);
  }

  /**
   * RF-015: Implementar equals() basado en username
   * Compara dos usuarios por username
   */
  equals(user1, user2) {
    if (!user1 || !user2) return false;
    
    const username1 = typeof user1 === 'string' ? user1 : user1.username;
    const username2 = typeof user2 === 'string' ? user2 : user2.username;
    
    return username1 === username2;
  }

  /**
   * RF-014: Obtener usuario por username con acceso O(1)
   */
  getByUsername(username) {
    if (!this.isInitialized) {
      throw new Error('HashMap no inicializado. Llama a initialize() primero.');
    }
    
    return this.userHashMap.get(username) || null;
  }

  /**
   * RF-014: Verificar si existe usuario por username con acceso O(1)
   */
  hasUsername(username) {
    if (!this.isInitialized) {
      throw new Error('HashMap no inicializado. Llama a initialize() primero.');
    }
    
    return this.userHashMap.has(username);
  }

  /**
   * RF-014: Agregar usuario al HashMap
   */
  addUser(user) {
    if (!user || !user.username) {
      throw new Error('Usuario inválido: debe tener username');
    }
    
    this.userHashMap.set(user.username, user);
    return true;
  }

  /**
   * RF-014: Actualizar usuario en el HashMap
   */
  updateUser(username, updatedUser) {
    if (!this.isInitialized) {
      throw new Error('HashMap no inicializado. Llama a initialize() primero.');
    }
    
    if (!this.userHashMap.has(username)) {
      return false;
    }
    
    this.userHashMap.set(username, updatedUser);
    return true;
  }

  /**
   * RF-014: Eliminar usuario del HashMap
   */
  removeUser(username) {
    if (!this.isInitialized) {
      throw new Error('HashMap no inicializado. Llama a initialize() primero.');
    }
    
    return this.userHashMap.delete(username);
  }

  /**
   * RF-014: Obtener todos los usuarios del HashMap
   */
  getAllUsers() {
    if (!this.isInitialized) {
      throw new Error('HashMap no inicializado. Llama a initialize() primero.');
    }
    
    return Array.from(this.userHashMap.values());
  }

  /**
   * RF-014: Obtener tamaño del HashMap
   */
  size() {
    return this.userHashMap.size;
  }

  /**
   * RF-014: Limpiar HashMap
   */
  clear() {
    this.userHashMap.clear();
    this.isInitialized = false;
  }

  /**
   * RF-014: Obtener estadísticas del HashMap
   */
  getStats() {
    return {
      size: this.userHashMap.size,
      isInitialized: this.isInitialized,
      memoryUsage: process.memoryUsage(),
      hashDistribution: this.getHashDistribution()
    };
  }

  /**
   * Analizar distribución de hashes para detectar colisiones
   */
  getHashDistribution() {
    const hashCounts = new Map();
    
    for (const username of this.userHashMap.keys()) {
      const hash = this.hashCode(username);
      hashCounts.set(hash, (hashCounts.get(hash) || 0) + 1);
    }
    
    const collisions = Array.from(hashCounts.values()).filter(count => count > 1).length;
    const totalHashes = hashCounts.size;
    
    return {
      totalHashes,
      collisions,
      collisionRate: totalHashes > 0 ? (collisions / totalHashes) * 100 : 0
    };
  }

  /**
   * RF-014: Buscar usuarios por patrón en username (con acceso O(1) parcial)
   */
  searchByUsernamePattern(pattern) {
    if (!this.isInitialized) {
      throw new Error('HashMap no inicializado. Llama a initialize() primero.');
    }
    
    const results = [];
    const regex = new RegExp(pattern, 'i');
    
    for (const [username, user] of this.userHashMap.entries()) {
      if (regex.test(username)) {
        results.push(user);
      }
    }
    
    return results;
  }

  /**
   * RF-014: Obtener usuarios por rango de hash (útil para sharding)
   */
  getUsersByHashRange(minHash, maxHash) {
    if (!this.isInitialized) {
      throw new Error('HashMap no inicializado. Llama a initialize() primero.');
    }
    
    const results = [];
    
    for (const [username, user] of this.userHashMap.entries()) {
      const hash = this.hashCode(username);
      if (hash >= minHash && hash <= maxHash) {
        results.push(user);
      }
    }
    
    return results;
  }

  /**
   * RF-014: Sincronizar HashMap con la base de datos
   */
  async syncWithDatabase() {
    try {
      console.log('🔄 Sincronizando HashMap con base de datos...');
      
      const dbUsers = await User.find({}).select('username email profile.nombre cancionesFavoritas');
      const dbUsernames = new Set(dbUsers.map(user => user.username));
      
      // Agregar usuarios nuevos
      for (const user of dbUsers) {
        if (!this.userHashMap.has(user.username)) {
          this.userHashMap.set(user.username, user);
        }
      }
      
      // Remover usuarios eliminados
      for (const username of this.userHashMap.keys()) {
        if (!dbUsernames.has(username)) {
          this.userHashMap.delete(username);
        }
      }
      
      console.log(`✅ HashMap sincronizado. Total usuarios: ${this.userHashMap.size}`);
      return this.userHashMap.size;
    } catch (error) {
      console.error('❌ Error al sincronizar HashMap:', error);
      throw error;
    }
  }

  /**
   * RF-014: Obtener usuarios con mejor rendimiento (top N por actividad)
   */
  getTopActiveUsers(limit = 10) {
    if (!this.isInitialized) {
      throw new Error('HashMap no inicializado. Llama a initialize() primero.');
    }
    
    const users = Array.from(this.userHashMap.values());
    
    // Ordenar por última actividad (si está disponible)
    return users
      .sort((a, b) => {
        const dateA = a.ultimaActividad || a.createdAt || new Date(0);
        const dateB = b.ultimaActividad || b.createdAt || new Date(0);
        return dateB - dateA;
      })
      .slice(0, limit);
  }
}

// Crear instancia singleton
const userHashMapService = new UserHashMapService();

module.exports = userHashMapService;

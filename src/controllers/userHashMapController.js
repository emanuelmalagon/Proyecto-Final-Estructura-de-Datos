const userHashMapService = require('../services/userHashMapService');
const User = require('../models/User');

/**
 * Controlador para demostrar el uso del HashMap de usuarios
 * Implementa los requerimientos RF-013, RF-014 y RF-015
 */
class UserHashMapController {
  
  /**
   * Inicializar el HashMap de usuarios
   */
  static async initializeHashMap(req, res) {
    try {
      const userCount = await userHashMapService.initialize();
      
      res.json({
        success: true,
        message: 'HashMap de usuarios inicializado exitosamente',
        data: {
          userCount,
          stats: userHashMapService.getStats()
        }
      });
    } catch (error) {
      console.error('Error al inicializar HashMap:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * RF-014: Obtener usuario por username con acceso O(1)
   */
  static async getUserByUsername(req, res) {
    try {
      const { username } = req.params;
      
      if (!username) {
        return res.status(400).json({
          success: false,
          message: 'Username es requerido'
        });
      }

      const user = userHashMapService.getByUsername(username);
      
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'Usuario no encontrado'
        });
      }

      res.json({
        success: true,
        message: 'Usuario encontrado con acceso O(1)',
        data: {
          user,
          accessMethod: 'HashMap O(1)',
          hash: userHashMapService.hashCode(username)
        }
      });
    } catch (error) {
      console.error('Error al obtener usuario:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * RF-014: Verificar existencia de usuario con acceso O(1)
   */
  static async checkUserExists(req, res) {
    try {
      const { username } = req.params;
      
      if (!username) {
        return res.status(400).json({
          success: false,
          message: 'Username es requerido'
        });
      }

      const exists = userHashMapService.hasUsername(username);
      const hash = userHashMapService.hashCode(username);

      res.json({
        success: true,
        data: {
          username,
          exists,
          hash,
          accessMethod: 'HashMap O(1)'
        }
      });
    } catch (error) {
      console.error('Error al verificar usuario:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  /**
   * RF-015: Comparar usuarios usando equals()
   */
  static async compareUsers(req, res) {
    try {
      const { username1, username2 } = req.body;
      
      if (!username1 || !username2) {
        return res.status(400).json({
          success: false,
          message: 'Se requieren dos usernames para comparar'
        });
      }

      const user1 = userHashMapService.getByUsername(username1);
      const user2 = userHashMapService.getByUsername(username2);

      const areEqual = userHashMapService.equals(user1, user2);
      const hash1 = userHashMapService.hashCode(username1);
      const hash2 = userHashMapService.hashCode(username2);

      res.json({
        success: true,
        data: {
          username1,
          username2,
          areEqual,
          hash1,
          hash2,
          hashEqual: hash1 === hash2,
          comparisonMethod: 'equals() basado en username'
        }
      });
    } catch (error) {
      console.error('Error al comparar usuarios:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  /**
   * RF-014: Obtener estadísticas del HashMap
   */
  static async getHashMapStats(req, res) {
    try {
      const stats = userHashMapService.getStats();
      
      res.json({
        success: true,
        data: {
          ...stats,
          description: 'Estadísticas del HashMap de usuarios para acceso O(1)'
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
   * RF-014: Buscar usuarios por patrón
   */
  static async searchUsersByPattern(req, res) {
    try {
      const { pattern } = req.query;
      
      if (!pattern) {
        return res.status(400).json({
          success: false,
          message: 'Patrón de búsqueda es requerido'
        });
      }

      const users = userHashMapService.searchByUsernamePattern(pattern);
      
      res.json({
        success: true,
        message: `Búsqueda por patrón: "${pattern}"`,
        data: {
          users,
          count: users.length,
          searchMethod: 'HashMap con filtrado por patrón'
        }
      });
    } catch (error) {
      console.error('Error en búsqueda por patrón:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  /**
   * RF-014: Obtener usuarios por rango de hash
   */
  static async getUsersByHashRange(req, res) {
    try {
      const { minHash, maxHash } = req.query;
      
      if (!minHash || !maxHash) {
        return res.status(400).json({
          success: false,
          message: 'Se requieren minHash y maxHash'
        });
      }

      const users = userHashMapService.getUsersByHashRange(
        parseInt(minHash), 
        parseInt(maxHash)
      );
      
      res.json({
        success: true,
        data: {
          users,
          count: users.length,
          range: { minHash: parseInt(minHash), maxHash: parseInt(maxHash) },
          method: 'HashMap por rango de hash'
        }
      });
    } catch (error) {
      console.error('Error al obtener usuarios por rango:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  /**
   * RF-014: Obtener usuarios más activos
   */
  static async getTopActiveUsers(req, res) {
    try {
      const { limit = 10 } = req.query;
      const users = userHashMapService.getTopActiveUsers(parseInt(limit));
      
      res.json({
        success: true,
        data: {
          users,
          count: users.length,
          method: 'HashMap ordenado por actividad'
        }
      });
    } catch (error) {
      console.error('Error al obtener usuarios activos:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  /**
   * RF-014: Sincronizar HashMap con base de datos
   */
  static async syncHashMap(req, res) {
    try {
      const userCount = await userHashMapService.syncWithDatabase();
      
      res.json({
        success: true,
        message: 'HashMap sincronizado con base de datos',
        data: {
          userCount,
          stats: userHashMapService.getStats()
        }
      });
    } catch (error) {
      console.error('Error al sincronizar HashMap:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * RF-014: Obtener todos los usuarios del HashMap
   */
  static async getAllUsersFromHashMap(req, res) {
    try {
      const { page = 1, limit = 20 } = req.query;
      const allUsers = userHashMapService.getAllUsers();
      
      const startIndex = (parseInt(page) - 1) * parseInt(limit);
      const endIndex = startIndex + parseInt(limit);
      const users = allUsers.slice(startIndex, endIndex);
      
      res.json({
        success: true,
        data: {
          users,
          pagination: {
            currentPage: parseInt(page),
            totalPages: Math.ceil(allUsers.length / parseInt(limit)),
            totalItems: allUsers.length,
            itemsPerPage: parseInt(limit)
          },
          accessMethod: 'HashMap O(1)',
          totalInHashMap: userHashMapService.size()
        }
      });
    } catch (error) {
      console.error('Error al obtener usuarios del HashMap:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  }

  /**
   * RF-015: Demostrar funcionamiento de hashCode()
   */
  static async demonstrateHashCode(req, res) {
    try {
      const { username } = req.params;
      
      if (!username) {
        return res.status(400).json({
          success: false,
          message: 'Username es requerido'
        });
      }

      const hash = userHashMapService.hashCode(username);
      const user = userHashMapService.getByUsername(username);
      
      res.json({
        success: true,
        data: {
          username,
          hash,
          user: user ? 'Encontrado' : 'No encontrado',
          hashLength: hash.toString().length,
          hashType: typeof hash,
          method: 'hashCode() basado en username'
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
}

module.exports = UserHashMapController;


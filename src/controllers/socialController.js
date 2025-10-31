const User = require('../models/User');
const Cancion = require('../models/Cancion');
const Playlist = require('../models/Playlist');

// Seguir a un usuario
const followUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user._id;

    if (userId === currentUserId.toString()) {
      return res.status(400).json({
        success: false,
        message: 'No puedes seguirte a ti mismo'
      });
    }

    const userToFollow = await User.findById(userId);
    if (!userToFollow) {
      return res.status(404).json({
        success: false,
        message: 'Usuario no encontrado'
      });
    }

    const currentUser = await User.findById(currentUserId);

    // Verificar si ya se está siguiendo
    if (currentUser.siguiendo.includes(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Ya estás siguiendo a este usuario'
      });
    }

    // Agregar a la lista de siguiendo del usuario actual
    currentUser.siguiendo.push(userId);
    await currentUser.save();

    // Agregar a la lista de seguidores del usuario seguido
    userToFollow.seguidores.push(currentUserId);
    await userToFollow.save();

    res.json({
      success: true,
      message: `Ahora sigues a ${userToFollow.username}`,
      data: {
        usuarioSeguido: {
          _id: userToFollow._id,
          username: userToFollow.username,
          profile: userToFollow.profile
        }
      }
    });
  } catch (error) {
    console.error('Error siguiendo usuario:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Dejar de seguir a un usuario
const unfollowUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user._id;

    const userToUnfollow = await User.findById(userId);
    if (!userToUnfollow) {
      return res.status(404).json({
        success: false,
        message: 'Usuario no encontrado'
      });
    }

    const currentUser = await User.findById(currentUserId);

    // Verificar si se está siguiendo
    if (!currentUser.siguiendo.includes(userId)) {
      return res.status(400).json({
        success: false,
        message: 'No estás siguiendo a este usuario'
      });
    }

    // Remover de la lista de siguiendo del usuario actual
    currentUser.siguiendo = currentUser.siguiendo.filter(id => id.toString() !== userId);
    await currentUser.save();

    // Remover de la lista de seguidores del usuario
    userToUnfollow.seguidores = userToUnfollow.seguidores.filter(id => id.toString() !== currentUserId.toString());
    await userToUnfollow.save();

    res.json({
      success: true,
      message: `Ya no sigues a ${userToUnfollow.username}`
    });
  } catch (error) {
    console.error('Error dejando de seguir usuario:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Obtener lista de usuarios que sigue el usuario actual
const getFollowing = async (req, res) => {
  try {
    const userId = req.user._id;
    const { limite = 20, pagina = 1 } = req.query;
    const skip = (pagina - 1) * limite;

    const user = await User.findById(userId)
      .populate({
        path: 'siguiendo',
        select: 'username profile.nombre profile.bio profile.avatar ultimaActividad',
        options: {
          skip,
          limit: parseInt(limite),
          sort: { ultimaActividad: -1 }
        }
      });

    const total = user.siguiendo.length;

    res.json({
      success: true,
      data: {
        siguiendo: user.siguiendo,
        paginacion: {
          pagina: parseInt(pagina),
          limite: parseInt(limite),
          total,
          paginas: Math.ceil(total / limite)
        }
      }
    });
  } catch (error) {
    console.error('Error obteniendo usuarios seguidos:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Obtener lista de seguidores del usuario actual
const getFollowers = async (req, res) => {
  try {
    const userId = req.user._id;
    const { limite = 20, pagina = 1 } = req.query;
    const skip = (pagina - 1) * limite;

    const user = await User.findById(userId)
      .populate({
        path: 'seguidores',
        select: 'username profile.nombre profile.bio profile.avatar ultimaActividad',
        options: {
          skip,
          limit: parseInt(limite),
          sort: { ultimaActividad: -1 }
        }
      });

    const total = user.seguidores.length;

    res.json({
      success: true,
      data: {
        seguidores: user.seguidores,
        paginacion: {
          pagina: parseInt(pagina),
          limite: parseInt(limite),
          total,
          paginas: Math.ceil(total / limite)
        }
      }
    });
  } catch (error) {
    console.error('Error obteniendo seguidores:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Obtener perfil público de un usuario
const getUserProfile = async (req, res) => {
  try {
    const { userId } = req.params;
    const { incluirPlaylists = false, incluirFavoritas = false } = req.query;

    let populateFields = 'username profile.nombre profile.bio profile.avatar profile.generosFavoritos ultimaActividad';
    
    if (incluirPlaylists === 'true') {
      populateFields += ' playlists';
    }
    
    if (incluirFavoritas === 'true') {
      populateFields += ' cancionesFavoritas';
    }

    const user = await User.findById(userId)
      .select(populateFields)
      .populate('playlists', 'nombre descripcion tipo estadisticas.reproducciones')
      .populate('cancionesFavoritas', 'titulo artista genero duracion urlImagen');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Usuario no encontrado'
      });
    }

    // Verificar privacidad
    if (user.configuracion?.privacidad === 'privado') {
      return res.status(403).json({
        success: false,
        message: 'Este perfil es privado'
      });
    }

    res.json({
      success: true,
      data: {
        usuario: user.getPublicProfile()
      }
    });
  } catch (error) {
    console.error('Error obteniendo perfil de usuario:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Obtener actividad de usuarios seguidos
const getFollowingActivity = async (req, res) => {
  try {
    const userId = req.user._id;
    const { limite = 20, pagina = 1 } = req.query;
    const skip = (pagina - 1) * limite;

    const user = await User.findById(userId).populate('siguiendo');
    const siguiendoIds = user.siguiendo.map(u => u._id);

    // Obtener playlists públicas de usuarios seguidos
    const playlists = await Playlist.find({
      creador: { $in: siguiendoIds },
      'configuracion.esPublica': true
    })
    .populate('creador', 'username profile.nombre profile.avatar')
    .populate('canciones.cancion', 'titulo artista genero duracion urlImagen')
    .sort({ fechaCreacion: -1 })
    .skip(skip)
    .limit(parseInt(limite));

    const total = await Playlist.countDocuments({
      creador: { $in: siguiendoIds },
      'configuracion.esPublica': true
    });

    res.json({
      success: true,
      data: {
        actividad: playlists,
        paginacion: {
          pagina: parseInt(pagina),
          limite: parseInt(limite),
          total,
          paginas: Math.ceil(total / limite)
        }
      }
    });
  } catch (error) {
    console.error('Error obteniendo actividad:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Buscar usuarios
const searchUsers = async (req, res) => {
  try {
    const { q, limite = 20, pagina = 1 } = req.query;
    const skip = (pagina - 1) * limite;

    if (!q || q.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'El término de búsqueda debe tener al menos 2 caracteres'
      });
    }

    const query = {
      $or: [
        { username: { $regex: q, $options: 'i' } },
        { 'profile.nombre': { $regex: q, $options: 'i' } }
      ],
      activo: true
    };

    const usuarios = await User.find(query)
      .select('username profile.nombre profile.bio profile.avatar ultimaActividad')
      .sort({ ultimaActividad: -1 })
      .skip(skip)
      .limit(parseInt(limite));

    const total = await User.countDocuments(query);

    res.json({
      success: true,
      data: {
        usuarios,
        paginacion: {
          pagina: parseInt(pagina),
          limite: parseInt(limite),
          total,
          paginas: Math.ceil(total / limite)
        }
      }
    });
  } catch (error) {
    console.error('Error buscando usuarios:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Verificar si se está siguiendo a un usuario
const checkFollowingStatus = async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user._id;

    const currentUser = await User.findById(currentUserId);
    const isFollowing = currentUser.siguiendo.includes(userId);

    res.json({
      success: true,
      data: {
        siguiendo: isFollowing
      }
    });
  } catch (error) {
    console.error('Error verificando estado de seguimiento:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Obtener estadísticas sociales del usuario
const getSocialStats = async (req, res) => {
  try {
    const userId = req.user._id;

    const user = await User.findById(userId)
      .populate('siguiendo', 'username')
      .populate('seguidores', 'username');

    const stats = {
      siguiendo: user.siguiendo.length,
      seguidores: user.seguidores.length,
      playlists: user.playlists.length,
      cancionesFavoritas: user.cancionesFavoritas.length
    };

    res.json({
      success: true,
      data: {
        estadisticas: stats
      }
    });
  } catch (error) {
    console.error('Error obteniendo estadísticas sociales:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

module.exports = {
  followUser,
  unfollowUser,
  getFollowing,
  getFollowers,
  getUserProfile,
  getFollowingActivity,
  searchUsers,
  checkFollowingStatus,
  getSocialStats
};

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: [true, 'El nombre de usuario es requerido'],
    unique: true,
    trim: true,
    minlength: [3, 'El nombre de usuario debe tener al menos 3 caracteres'],
    maxlength: [30, 'El nombre de usuario no puede exceder 30 caracteres']
  },
  email: {
    type: String,
    required: [true, 'El email es requerido'],
    unique: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Email inválido']
  },
  password: {
    type: String,
    required: [true, 'La contraseña es requerida'],
    minlength: [6, 'La contraseña debe tener al menos 6 caracteres']
  },
  role: {
    type: String,
    enum: ['usuario', 'administrador'],
    default: 'usuario'
  },
  profile: {
    nombre: {
      type: String,
      trim: true,
      maxlength: [50, 'El nombre no puede exceder 50 caracteres']
    },
    bio: {
      type: String,
      maxlength: [500, 'La biografía no puede exceder 500 caracteres']
    },
    avatar: {
      type: String,
      default: null
    },
    generosFavoritos: [{
      type: String,
      trim: true
    }],
    fechaNacimiento: {
      type: Date
    }
  },
  cancionesFavoritas: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Cancion'
  }],
  playlists: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Playlist'
  }],
  siguiendo: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  seguidores: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  historialReproduccion: [{
    cancion: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Cancion'
    },
    fechaReproduccion: {
      type: Date,
      default: Date.now
    },
    duracionEscuchada: {
      type: Number, // en segundos
      default: 0
    }
  }],
  configuracion: {
    privacidad: {
      type: String,
      enum: ['publico', 'privado', 'solo_amigos'],
      default: 'publico'
    },
    notificaciones: {
      email: {
        type: Boolean,
        default: true
      },
      push: {
        type: Boolean,
        default: true
      }
    }
  },
  ultimaActividad: {
    type: Date,
    default: Date.now
  },
  activo: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Middleware para encriptar contraseña antes de guardar
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Método para comparar contraseñas
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Método para obtener datos públicos del usuario
userSchema.methods.getPublicProfile = function() {
  const userObject = this.toObject();
  delete userObject.password;
  delete userObject.historialReproduccion;
  return userObject;
};

// Índices para optimizar búsquedas
userSchema.index({ username: 1 });
userSchema.index({ email: 1 });
userSchema.index({ 'profile.generosFavoritos': 1 });
userSchema.index({ ultimaActividad: -1 });

module.exports = mongoose.model('User', userSchema);

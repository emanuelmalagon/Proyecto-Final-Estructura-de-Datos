const mongoose = require('mongoose');

const playlistSchema = new mongoose.Schema({
  nombre: {
    type: String,
    required: [true, 'El nombre de la playlist es requerido'],
    trim: true,
    maxlength: [100, 'El nombre no puede exceder 100 caracteres']
  },
  descripcion: {
    type: String,
    trim: true,
    maxlength: [500, 'La descripción no puede exceder 500 caracteres']
  },
  creador: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'El creador es requerido']
  },
  canciones: [{
    cancion: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Cancion',
      required: true
    },
    orden: {
      type: Number,
      required: true
    },
    fechaAgregada: {
      type: Date,
      default: Date.now
    }
  }],
  tipo: {
    type: String,
    enum: ['personal', 'descubrimiento_semanal', 'radio', 'colaborativa', 'publica'],
    default: 'personal'
  },
  configuracion: {
    esPublica: {
      type: Boolean,
      default: false
    },
    permiteColaboracion: {
      type: Boolean,
      default: false
    },
    ordenReproduccion: {
      type: String,
      enum: ['secuencial', 'aleatorio', 'reproduccion_por_popularidad'],
      default: 'secuencial'
    }
  },
  estadisticas: {
    reproducciones: {
      type: Number,
      default: 0,
      min: 0
    },
    meGusta: {
      type: Number,
      default: 0,
      min: 0
    },
    seguidores: {
      type: Number,
      default: 0,
      min: 0
    },
    duracionTotal: {
      type: Number, // en segundos
      default: 0,
      min: 0
    }
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  imagen: {
    type: String,
    default: null
  },
  activa: {
    type: Boolean,
    default: true
  },
  fechaCreacion: {
    type: Date,
    default: Date.now
  },
  ultimaModificacion: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Índices para optimizar búsquedas
playlistSchema.index({ nombre: 'text', descripcion: 'text' });
playlistSchema.index({ creador: 1 });
playlistSchema.index({ tipo: 1 });
playlistSchema.index({ 'configuracion.esPublica': 1 });
playlistSchema.index({ 'estadisticas.reproducciones': -1 });
playlistSchema.index({ tags: 1 });

// Middleware para actualizar fecha de modificación
playlistSchema.pre('save', function(next) {
  if (this.isModified('canciones')) {
    this.ultimaModificacion = new Date();
  }
  next();
});

// Método para agregar canción a la playlist
playlistSchema.methods.agregarCancion = function(cancionId) {
  const ordenMaximo = this.canciones.length > 0 
    ? Math.max(...this.canciones.map(c => c.orden)) 
    : 0;
  
  this.canciones.push({
    cancion: cancionId,
    orden: ordenMaximo + 1,
    fechaAgregada: new Date()
  });
  
  return this.save();
};

// Método para remover canción de la playlist
playlistSchema.methods.removerCancion = function(cancionId) {
  this.canciones = this.canciones.filter(c => c.cancion.toString() !== cancionId.toString());
  
  // Reordenar las canciones restantes
  this.canciones.forEach((cancion, index) => {
    cancion.orden = index + 1;
  });
  
  return this.save();
};

// Método para reordenar canciones
playlistSchema.methods.reordenarCanciones = function(nuevoOrden) {
  if (nuevoOrden.length !== this.canciones.length) {
    throw new Error('El nuevo orden debe incluir todas las canciones');
  }
  
  this.canciones.forEach((cancion, index) => {
    cancion.orden = nuevoOrden[index];
  });
  
  return this.save();
};

// Método para calcular duración total
playlistSchema.methods.calcularDuracionTotal = async function() {
  const Cancion = mongoose.model('Cancion');
  let duracionTotal = 0;
  
  for (const item of this.canciones) {
    const cancion = await Cancion.findById(item.cancion);
    if (cancion) {
      duracionTotal += cancion.duracion;
    }
  }
  
  this.estadisticas.duracionTotal = duracionTotal;
  return this.save();
};

// Método para obtener canciones ordenadas
playlistSchema.methods.getCancionesOrdenadas = function() {
  return this.canciones
    .sort((a, b) => a.orden - b.orden)
    .map(item => item.cancion);
};

// Método para generar playlist de descubrimiento
playlistSchema.statics.generarDescubrimientoSemanal = async function(usuarioId, algoritmo = 'hybrid') {
  const Usuario = mongoose.model('User');
  const Cancion = mongoose.model('Cancion');
  
  const usuario = await Usuario.findById(usuarioId).populate('cancionesFavoritas');
  if (!usuario) {
    throw new Error('Usuario no encontrado');
  }
  
  // Obtener canciones favoritas del usuario
  const cancionesFavoritas = usuario.cancionesFavoritas;
  if (cancionesFavoritas.length === 0) {
    throw new Error('El usuario no tiene canciones favoritas para generar recomendaciones');
  }
  
  // Generar recomendaciones basadas en el algoritmo seleccionado
  let cancionesRecomendadas = [];
  
  if (algoritmo === 'hybrid') {
    // Algoritmo híbrido: combina filtrado colaborativo y basado en contenido
    cancionesRecomendadas = await generarRecomendacionesHibridas(cancionesFavoritas);
  } else if (algoritmo === 'contenido') {
    // Algoritmo basado en contenido
    cancionesRecomendadas = await generarRecomendacionesContenido(cancionesFavoritas);
  } else if (algoritmo === 'colaborativo') {
    // Algoritmo colaborativo
    cancionesRecomendadas = await generarRecomendacionesColaborativas(usuarioId);
  }
  
  // Crear playlist de descubrimiento
  const playlist = new this({
    nombre: `Descubrimiento Semanal - ${new Date().toLocaleDateString()}`,
    descripcion: 'Playlist generada automáticamente basada en tus gustos musicales',
    creador: usuarioId,
    tipo: 'descubrimiento_semanal',
    configuracion: {
      esPublica: false,
      permiteColaboracion: false,
      ordenReproduccion: 'aleatorio'
    }
  });
  
  // Agregar canciones recomendadas
  for (let i = 0; i < cancionesRecomendadas.length; i++) {
    playlist.canciones.push({
      cancion: cancionesRecomendadas[i]._id,
      orden: i + 1,
      fechaAgregada: new Date()
    });
  }
  
  await playlist.save();
  return playlist;
};

// Función auxiliar para generar recomendaciones híbridas
async function generarRecomendacionesHibridas(cancionesFavoritas) {
  const Cancion = mongoose.model('Cancion');
  
  // Obtener géneros favoritos del usuario
  const generosFavoritos = [...new Set(cancionesFavoritas.map(c => c.genero))];
  
  // Buscar canciones similares por características musicales
  const cancionesSimilares = await Cancion.find({
    _id: { $nin: cancionesFavoritas.map(c => c._id) },
    genero: { $in: generosFavoritos },
    estado: 'activo'
  }).limit(50);
  
  // Calcular similitud y ordenar
  const cancionesConSimilitud = cancionesSimilares.map(cancion => {
    let similitudPromedio = 0;
    let contador = 0;
    
    cancionesFavoritas.forEach(favorita => {
      const similitud = cancion.calcularSimilitud(favorita);
      similitudPromedio += similitud;
      contador++;
    });
    
    return {
      ...cancion.toObject(),
      similitud: contador > 0 ? similitudPromedio / contador : 0
    };
  });
  
  return cancionesConSimilitud
    .sort((a, b) => b.similitud - a.similitud)
    .slice(0, 20);
}

// Función auxiliar para generar recomendaciones basadas en contenido
async function generarRecomendacionesContenido(cancionesFavoritas) {
  const Cancion = mongoose.model('Cancion');
  
  const generosFavoritos = [...new Set(cancionesFavoritas.map(c => c.genero))];
  const artistasFavoritos = [...new Set(cancionesFavoritas.map(c => c.artista))];
  
  return await Cancion.find({
    _id: { $nin: cancionesFavoritas.map(c => c._id) },
    $or: [
      { genero: { $in: generosFavoritos } },
      { artista: { $in: artistasFavoritos } }
    ],
    estado: 'activo'
  })
  .sort({ popularidad: -1, reproducciones: -1 })
  .limit(20);
}

// Función auxiliar para generar recomendaciones colaborativas
async function generarRecomendacionesColaborativas(usuarioId) {
  const Usuario = mongoose.model('User');
  const Cancion = mongoose.model('Cancion');
  
  // Encontrar usuarios similares
  const usuario = await Usuario.findById(usuarioId).populate('cancionesFavoritas');
  const usuariosSimilares = await Usuario.find({
    _id: { $ne: usuarioId },
    'cancionesFavoritas': { $in: usuario.cancionesFavoritas.map(c => c._id) }
  }).populate('cancionesFavoritas');
  
  // Obtener canciones de usuarios similares que el usuario actual no tiene
  const cancionesRecomendadas = [];
  const cancionesUsuario = usuario.cancionesFavoritas.map(c => c._id.toString());
  
  usuariosSimilares.forEach(usuarioSimilar => {
    usuarioSimilar.cancionesFavoritas.forEach(cancion => {
      if (!cancionesUsuario.includes(cancion._id.toString())) {
        cancionesRecomendadas.push(cancion);
      }
    });
  });
  
  // Eliminar duplicados y limitar resultados
  const cancionesUnicas = [...new Map(cancionesRecomendadas.map(c => [c._id.toString(), c])).values()];
  
  return cancionesUnicas.slice(0, 20);
}

module.exports = mongoose.model('Playlist', playlistSchema);

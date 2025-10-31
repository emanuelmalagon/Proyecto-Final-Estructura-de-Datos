const mongoose = require('mongoose');

const cancionSchema = new mongoose.Schema({
  titulo: {
    type: String,
    required: [true, 'El título es requerido'],
    trim: true,
    maxlength: [100, 'El título no puede exceder 100 caracteres']
  },
  artista: {
    type: String,
    required: [true, 'El artista es requerido'],
    trim: true,
    maxlength: [100, 'El nombre del artista no puede exceder 100 caracteres']
  },
  album: {
    type: String,
    trim: true,
    maxlength: [100, 'El nombre del álbum no puede exceder 100 caracteres']
  },
  genero: {
    type: String,
    required: [true, 'El género es requerido'],
    trim: true,
    maxlength: [50, 'El género no puede exceder 50 caracteres']
  },
  subgenero: {
    type: String,
    trim: true,
    maxlength: [50, 'El subgénero no puede exceder 50 caracteres']
  },
  año: {
    type: Number,
    required: [true, 'El año es requerido'],
    min: [1900, 'El año debe ser mayor a 1900'],
    max: [new Date().getFullYear() + 1, 'El año no puede ser futuro']
  },
  duracion: {
    type: Number, // en segundos
    required: [true, 'La duración es requerida'],
    min: [1, 'La duración debe ser mayor a 0 segundos']
  },
  urlAudio: {
    type: String,
    required: [true, 'La URL del audio es requerida']
  },
  urlImagen: {
    type: String,
    default: null
  },
  letra: {
    type: String,
    default: null
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  popularidad: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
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
  noMeGusta: {
    type: Number,
    default: 0,
    min: 0
  },
  caracteristicas: {
    tempo: {
      type: Number, // BPM
      min: 0,
      max: 300
    },
    energia: {
      type: Number,
      min: 0,
      max: 1
    },
    valencia: {
      type: Number, // positividad/negatividad
      min: 0,
      max: 1
    },
    danceability: {
      type: Number,
      min: 0,
      max: 1
    },
    instrumentalness: {
      type: Number,
      min: 0,
      max: 1
    },
    acousticness: {
      type: Number,
      min: 0,
      max: 1
    },
    loudness: {
      type: Number, // en dB
      min: -60,
      max: 0
    }
  },
  estado: {
    type: String,
    enum: ['activo', 'inactivo', 'pendiente_revision'],
    default: 'activo'
  },
  fechaSubida: {
    type: Date,
    default: Date.now
  },
  subidoPor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  ultimaReproduccion: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

// Índices para optimizar búsquedas
cancionSchema.index({ titulo: 'text', artista: 'text', album: 'text', genero: 'text' });
cancionSchema.index({ artista: 1 });
cancionSchema.index({ genero: 1 });
cancionSchema.index({ año: 1 });
cancionSchema.index({ popularidad: -1 });
cancionSchema.index({ reproducciones: -1 });
cancionSchema.index({ 'caracteristicas.tempo': 1 });
cancionSchema.index({ 'caracteristicas.energia': 1 });
cancionSchema.index({ 'caracteristicas.valencia': 1 });
cancionSchema.index({ tags: 1 });

// Método para calcular similitud con otra canción
cancionSchema.methods.calcularSimilitud = function(otraCancion) {
  const thisFeatures = this.caracteristicas;
  const otherFeatures = otraCancion.caracteristicas;
  
  if (!thisFeatures || !otherFeatures) return 0;
  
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
    if (thisFeatures[feature] !== undefined && otherFeatures[feature] !== undefined) {
      const diff = Math.abs(thisFeatures[feature] - otherFeatures[feature]);
      const normalizedDiff = feature === 'tempo' ? diff / 300 : diff; // Normalizar tempo
      similitud += weight * (1 - normalizedDiff);
      totalWeight += weight;
    }
  }
  
  return totalWeight > 0 ? similitud / totalWeight : 0;
};

// Método para actualizar popularidad
cancionSchema.methods.actualizarPopularidad = function() {
  const reproducciones = this.reproducciones || 0;
  const meGusta = this.meGusta || 0;
  const noMeGusta = this.noMeGusta || 0;
  
  // Fórmula para calcular popularidad (0-100)
  const totalInteracciones = reproducciones + meGusta + noMeGusta;
  if (totalInteracciones === 0) {
    this.popularidad = 0;
  } else {
    const ratioPositivo = meGusta / (meGusta + noMeGusta || 1);
    const factorReproducciones = Math.log(reproducciones + 1) / Math.log(1000);
    this.popularidad = Math.min(100, (ratioPositivo * 50) + (factorReproducciones * 50));
  }
  
  return this.popularidad;
};

module.exports = mongoose.model('Cancion', cancionSchema);

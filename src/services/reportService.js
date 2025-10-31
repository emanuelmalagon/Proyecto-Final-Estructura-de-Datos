const createCsvWriter = require('csv-writer').createObjectCsvWriter;
const User = require('../models/User');
const Cancion = require('../models/Cancion');
const Playlist = require('../models/Playlist');
const fs = require('fs');
const path = require('path');

class ReportService {
  constructor() {
    this.reportsDir = process.env.UPLOAD_PATH || './uploads/reports';
    this.ensureReportsDirectory();
  }

  // Asegurar que el directorio de reportes existe
  ensureReportsDirectory() {
    if (!fs.existsSync(this.reportsDir)) {
      fs.mkdirSync(this.reportsDir, { recursive: true }, (err) => {
        if (err) console.error('Error creando directorio de reportes:', err);
      });
    }
  }

  // Generar reporte de canciones favoritas del usuario
  async generateUserFavoritesReport(userId, options = {}) {
    try {
      const {
        incluirHistorial = false,
        incluirEstadisticas = true,
        formato = 'csv'
      } = options;

      const user = await User.findById(userId).populate('cancionesFavoritas');
      if (!user) {
        throw new Error('Usuario no encontrado');
      }

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `favoritas_${user.username}_${timestamp}.${formato}`;
      const filepath = path.join(this.reportsDir, filename);

      if (formato === 'csv') {
        await this.generateFavoritesCSV(user, filepath, { incluirHistorial, incluirEstadisticas });
      } else if (formato === 'json') {
        await this.generateFavoritesJSON(user, filepath, { incluirHistorial, incluirEstadisticas });
      }

      return {
        filename,
        filepath,
        size: fs.statSync(filepath).size,
        generado: new Date()
      };
    } catch (error) {
      console.error('Error generando reporte de favoritos:', error);
      throw error;
    }
  }

  // Generar CSV de canciones favoritas
  async generateFavoritesCSV(user, filepath, options) {
    const { incluirHistorial, incluirEstadisticas } = options;
    
    const headers = [
      { id: 'titulo', title: 'Título' },
      { id: 'artista', title: 'Artista' },
      { id: 'album', title: 'Álbum' },
      { id: 'genero', title: 'Género' },
      { id: 'año', title: 'Año' },
      { id: 'duracion', title: 'Duración (segundos)' },
      { id: 'duracionFormateada', title: 'Duración' },
      { id: 'popularidad', title: 'Popularidad' },
      { id: 'reproducciones', title: 'Reproducciones' }
    ];

    if (incluirHistorial) {
      headers.push(
        { id: 'fechaAgregada', title: 'Fecha Agregada' },
        { id: 'ultimaReproduccion', title: 'Última Reproducción' }
      );
    }

    const csvWriter = createCsvWriter({
      path: filepath,
      header: headers
    });

    const records = user.cancionesFavoritas.map(cancion => {
      const record = {
        titulo: cancion.titulo,
        artista: cancion.artista,
        album: cancion.album || '',
        genero: cancion.genero,
        año: cancion.año,
        duracion: cancion.duracion,
        duracionFormateada: this.formatDuration(cancion.duracion),
        popularidad: cancion.popularidad,
        reproducciones: cancion.reproducciones
      };

      if (incluirHistorial) {
        // Buscar en el historial de reproducción del usuario
        const historialItem = user.historialReproduccion.find(
          h => h.cancion.toString() === cancion._id.toString()
        );
        
        record.fechaAgregada = historialItem?.fechaReproduccion || 'N/A';
        record.ultimaReproduccion = cancion.ultimaReproduccion || 'N/A';
      }

      return record;
    });

    await csvWriter.writeRecords(records);

    // Agregar estadísticas al final del archivo si se solicitan
    if (incluirEstadisticas) {
      const estadisticas = this.calculateFavoritesStats(user.cancionesFavoritas);
      await this.appendStatsToCSV(filepath, estadisticas);
    }
  }

  // Generar JSON de canciones favoritas
  async generateFavoritesJSON(user, filepath, options) {
    const { incluirHistorial, incluirEstadisticas } = options;
    
    const reportData = {
      usuario: {
        username: user.username,
        email: user.email,
        fechaGeneracion: new Date()
      },
      cancionesFavoritas: user.cancionesFavoritas.map(cancion => ({
        titulo: cancion.titulo,
        artista: cancion.artista,
        album: cancion.album,
        genero: cancion.genero,
        año: cancion.año,
        duracion: cancion.duracion,
        duracionFormateada: this.formatDuration(cancion.duracion),
        popularidad: cancion.popularidad,
        reproducciones: cancion.reproducciones,
        urlImagen: cancion.urlImagen
      }))
    };

    if (incluirHistorial) {
      reportData.historialReproduccion = user.historialReproduccion.map(item => ({
        cancion: item.cancion,
        fechaReproduccion: item.fechaReproduccion,
        duracionEscuchada: item.duracionEscuchada
      }));
    }

    if (incluirEstadisticas) {
      reportData.estadisticas = this.calculateFavoritesStats(user.cancionesFavoritas);
    }

    fs.writeFileSync(filepath, JSON.stringify(reportData, null, 2));
  }

  // Calcular estadísticas de favoritos
  calculateFavoritesStats(cancionesFavoritas) {
    const stats = {
      totalCanciones: cancionesFavoritas.length,
      duracionTotal: 0,
      generos: {},
      artistas: {},
      años: {},
      popularidadPromedio: 0,
      reproduccionesTotales: 0
    };

    let popularidadSum = 0;
    let reproduccionesSum = 0;

    cancionesFavoritas.forEach(cancion => {
      // Duración total
      stats.duracionTotal += cancion.duracion;

      // Contar géneros
      stats.generos[cancion.genero] = (stats.generos[cancion.genero] || 0) + 1;

      // Contar artistas
      stats.artistas[cancion.artista] = (stats.artistas[cancion.artista] || 0) + 1;

      // Contar años
      stats.años[cancion.año] = (stats.años[cancion.año] || 0) + 1;

      // Sumar popularidad y reproducciones
      popularidadSum += cancion.popularidad || 0;
      reproduccionesSum += cancion.reproducciones || 0;
    });

    stats.popularidadPromedio = cancionesFavoritas.length > 0 
      ? (popularidadSum / cancionesFavoritas.length).toFixed(2) 
      : 0;
    
    stats.reproduccionesTotales = reproduccionesSum;
    stats.duracionTotalFormateada = this.formatDuration(stats.duracionTotal);

    // Top géneros, artistas y años
    stats.topGeneros = Object.entries(stats.generos)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([genero, count]) => ({ genero, count }));

    stats.topArtistas = Object.entries(stats.artistas)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([artista, count]) => ({ artista, count }));

    stats.topAños = Object.entries(stats.años)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([año, count]) => ({ año: parseInt(año), count }));

    return stats;
  }

  // Agregar estadísticas al final del CSV
  async appendStatsToCSV(filepath, estadisticas) {
    const statsText = `

ESTADÍSTICAS DEL REPORTE
========================
Total de canciones: ${estadisticas.totalCanciones}
Duración total: ${estadisticas.duracionTotalFormateada}
Popularidad promedio: ${estadisticas.popularidadPromedio}
Reproducciones totales: ${estadisticas.reproduccionesTotales}

Top Géneros:
${estadisticas.topGeneros.map(g => `- ${g.genero}: ${g.count}`).join('\n')}

Top Artistas:
${estadisticas.topArtistas.map(a => `- ${a.artista}: ${a.count}`).join('\n')}

Top Años:
${estadisticas.topAños.map(a => `- ${a.año}: ${a.count}`).join('\n')}
`;

    fs.appendFileSync(filepath, statsText);
  }

  // Generar reporte de actividad del usuario
  async generateUserActivityReport(userId, options = {}) {
    try {
      const {
        fechaDesde,
        fechaHasta,
        incluirPlaylists = true,
        incluirFavoritos = true,
        incluirHistorial = true
      } = options;

      const user = await User.findById(userId)
        .populate('cancionesFavoritas')
        .populate('playlists')
        .populate('siguiendo', 'username')
        .populate('seguidores', 'username');

      if (!user) {
        throw new Error('Usuario no encontrado');
      }

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `actividad_${user.username}_${timestamp}.json`;
      const filepath = path.join(this.reportsDir, filename);

      const reportData = {
        usuario: {
          username: user.username,
          email: user.email,
          fechaRegistro: user.createdAt,
          ultimaActividad: user.ultimaActividad
        },
        estadisticasGenerales: {
          totalFavoritas: user.cancionesFavoritas.length,
          totalPlaylists: user.playlists.length,
          totalSiguiendo: user.siguiendo.length,
          totalSeguidores: user.seguidores.length
        },
        fechaGeneracion: new Date()
      };

      if (incluirFavoritos) {
        reportData.cancionesFavoritas = user.cancionesFavoritas.map(cancion => ({
          titulo: cancion.titulo,
          artista: cancion.artista,
          genero: cancion.genero,
          año: cancion.año,
          duracion: cancion.duracion
        }));
      }

      if (incluirPlaylists) {
        reportData.playlists = user.playlists.map(playlist => ({
          nombre: playlist.nombre,
          descripcion: playlist.descripcion,
          tipo: playlist.tipo,
          totalCanciones: playlist.canciones.length,
          esPublica: playlist.configuracion.esPublica,
          fechaCreacion: playlist.fechaCreacion
        }));
      }

      if (incluirHistorial && user.historialReproduccion.length > 0) {
        let historialFiltrado = user.historialReproduccion;

        if (fechaDesde) {
          historialFiltrado = historialFiltrado.filter(
            h => new Date(h.fechaReproduccion) >= new Date(fechaDesde)
          );
        }

        if (fechaHasta) {
          historialFiltrado = historialFiltrado.filter(
            h => new Date(h.fechaReproduccion) <= new Date(fechaHasta)
          );
        }

        reportData.historialReproduccion = historialFiltrado.map(item => ({
          cancion: item.cancion,
          fechaReproduccion: item.fechaReproduccion,
          duracionEscuchada: item.duracionEscuchada
        }));
      }

      fs.writeFileSync(filepath, JSON.stringify(reportData, null, 2));

      return {
        filename,
        filepath,
        size: fs.statSync(filepath).size,
        generado: new Date()
      };
    } catch (error) {
      console.error('Error generando reporte de actividad:', error);
      throw error;
    }
  }

  // Generar reporte de canciones más populares
  async generatePopularSongsReport(options = {}) {
    try {
      const {
        limite = 100,
        genero,
        añoDesde,
        añoHasta,
        ordenar = 'popularidad'
      } = options;

      let query = { estado: 'activo' };

      if (genero) {
        query.genero = { $regex: genero, $options: 'i' };
      }

      if (añoDesde || añoHasta) {
        query.año = {};
        if (añoDesde) query.año.$gte = parseInt(añoDesde);
        if (añoHasta) query.año.$lte = parseInt(añoHasta);
      }

      let sortCriteria = {};
      switch (ordenar) {
        case 'reproducciones':
          sortCriteria = { reproducciones: -1 };
          break;
        case 'meGusta':
          sortCriteria = { meGusta: -1 };
          break;
        case 'popularidad':
        default:
          sortCriteria = { popularidad: -1 };
          break;
      }

      const canciones = await Cancion.find(query)
        .sort(sortCriteria)
        .limit(parseInt(limite));

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `canciones_populares_${timestamp}.csv`;
      const filepath = path.join(this.reportsDir, filename);

      const headers = [
        { id: 'titulo', title: 'Título' },
        { id: 'artista', title: 'Artista' },
        { id: 'album', title: 'Álbum' },
        { id: 'genero', title: 'Género' },
        { id: 'año', title: 'Año' },
        { id: 'duracion', title: 'Duración (segundos)' },
        { id: 'duracionFormateada', title: 'Duración' },
        { id: 'popularidad', title: 'Popularidad' },
        { id: 'reproducciones', title: 'Reproducciones' },
        { id: 'meGusta', title: 'Me Gusta' },
        { id: 'noMeGusta', title: 'No Me Gusta' }
      ];

      const csvWriter = createCsvWriter({
        path: filepath,
        header: headers
      });

      const records = canciones.map(cancion => ({
        titulo: cancion.titulo,
        artista: cancion.artista,
        album: cancion.album || '',
        genero: cancion.genero,
        año: cancion.año,
        duracion: cancion.duracion,
        duracionFormateada: this.formatDuration(cancion.duracion),
        popularidad: cancion.popularidad,
        reproducciones: cancion.reproducciones,
        meGusta: cancion.meGusta,
        noMeGusta: cancion.noMeGusta
      }));

      await csvWriter.writeRecords(records);

      return {
        filename,
        filepath,
        size: fs.statSync(filepath).size,
        generado: new Date(),
        totalCanciones: canciones.length
      };
    } catch (error) {
      console.error('Error generando reporte de canciones populares:', error);
      throw error;
    }
  }

  // Formatear duración en segundos a formato legible
  formatDuration(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    } else {
      return `${minutes}:${secs.toString().padStart(2, '0')}`;
    }
  }

  // Limpiar reportes antiguos (más de 30 días)
  async cleanupOldReports() {
    try {
      const files = fs.readdirSync(this.reportsDir);
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

      for (const file of files) {
        const filepath = path.join(this.reportsDir, file);
        const stats = fs.statSync(filepath);
        
        if (stats.mtime < thirtyDaysAgo) {
          fs.unlinkSync(filepath);
          console.log(`Reporte antiguo eliminado: ${file}`);
        }
      }
    } catch (error) {
      console.error('Error limpiando reportes antiguos:', error);
    }
  }
}

module.exports = new ReportService();

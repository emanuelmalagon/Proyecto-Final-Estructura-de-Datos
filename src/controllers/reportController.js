const reportService = require('../services/reportService');
const fs = require('fs');
const path = require('path');

// Generar reporte de canciones favoritas del usuario
const generateFavoritesReport = async (req, res) => {
  try {
    const userId = req.user._id;
    const {
      formato = 'csv',
      incluirHistorial = false,
      incluirEstadisticas = true
    } = req.query;

    const report = await reportService.generateUserFavoritesReport(userId, {
      incluirHistorial: incluirHistorial === 'true',
      incluirEstadisticas: incluirEstadisticas === 'true',
      formato
    });

    res.json({
      success: true,
      message: 'Reporte generado exitosamente',
      data: {
        reporte: {
          filename: report.filename,
          size: report.size,
          generado: report.generado,
          descargaUrl: `/api/reports/download/${report.filename}`
        }
      }
    });
  } catch (error) {
    console.error('Error generando reporte de favoritos:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Error interno del servidor'
    });
  }
};

// Generar reporte de actividad del usuario
const generateActivityReport = async (req, res) => {
  try {
    const userId = req.user._id;
    const {
      fechaDesde,
      fechaHasta,
      incluirPlaylists = true,
      incluirFavoritos = true,
      incluirHistorial = true
    } = req.query;

    const report = await reportService.generateUserActivityReport(userId, {
      fechaDesde,
      fechaHasta,
      incluirPlaylists: incluirPlaylists === 'true',
      incluirFavoritos: incluirFavoritos === 'true',
      incluirHistorial: incluirHistorial === 'true'
    });

    res.json({
      success: true,
      message: 'Reporte de actividad generado exitosamente',
      data: {
        reporte: {
          filename: report.filename,
          size: report.size,
          generado: report.generado,
          descargaUrl: `/api/reports/download/${report.filename}`
        }
      }
    });
  } catch (error) {
    console.error('Error generando reporte de actividad:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Error interno del servidor'
    });
  }
};

// Generar reporte de canciones populares (solo administradores)
const generatePopularSongsReport = async (req, res) => {
  try {
    const {
      limite = 100,
      genero,
      añoDesde,
      añoHasta,
      ordenar = 'popularidad'
    } = req.query;

    const report = await reportService.generatePopularSongsReport({
      limite: parseInt(limite),
      genero,
      añoDesde,
      añoHasta,
      ordenar
    });

    res.json({
      success: true,
      message: 'Reporte de canciones populares generado exitosamente',
      data: {
        reporte: {
          filename: report.filename,
          size: report.size,
          generado: report.generado,
          totalCanciones: report.totalCanciones,
          descargaUrl: `/api/reports/download/${report.filename}`
        }
      }
    });
  } catch (error) {
    console.error('Error generando reporte de canciones populares:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Error interno del servidor'
    });
  }
};

// Descargar reporte
const downloadReport = async (req, res) => {
  try {
    const { filename } = req.params;
    const reportsDir = process.env.UPLOAD_PATH || './uploads/reports';
    const filepath = path.join(reportsDir, filename);

    // Verificar que el archivo existe
    if (!fs.existsSync(filepath)) {
      return res.status(404).json({
        success: false,
        message: 'Archivo no encontrado'
      });
    }

    // Verificar que el archivo pertenece al usuario (para reportes de usuario)
    if (filename.includes('favoritas_') || filename.includes('actividad_')) {
      const userFilename = filename.split('_')[1]; // Extraer username del filename
      if (!filename.includes(req.user.username)) {
        return res.status(403).json({
          success: false,
          message: 'No tienes permisos para descargar este archivo'
        });
      }
    }

    // Configurar headers para descarga
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', 'application/octet-stream');

    // Enviar archivo
    const fileStream = fs.createReadStream(filepath);
    fileStream.pipe(res);

    // Limpiar archivo después de la descarga (opcional)
    fileStream.on('end', () => {
      // Opcional: eliminar archivo después de descarga
      // fs.unlinkSync(filepath);
    });

  } catch (error) {
    console.error('Error descargando reporte:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Obtener lista de reportes del usuario
const getUserReports = async (req, res) => {
  try {
    const reportsDir = process.env.UPLOAD_PATH || './uploads/reports';
    const files = fs.readdirSync(reportsDir);
    const userReports = [];

    for (const file of files) {
      // Filtrar solo reportes del usuario actual
      if (file.includes(req.user.username)) {
        const filepath = path.join(reportsDir, file);
        const stats = fs.statSync(filepath);
        
        userReports.push({
          filename: file,
          size: stats.size,
          creado: stats.birthtime,
          modificado: stats.mtime,
          descargaUrl: `/api/reports/download/${file}`
        });
      }
    }

    // Ordenar por fecha de creación (más recientes primero)
    userReports.sort((a, b) => new Date(b.creado) - new Date(a.creado));

    res.json({
      success: true,
      data: {
        reportes: userReports,
        total: userReports.length
      }
    });
  } catch (error) {
    console.error('Error obteniendo reportes del usuario:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Eliminar reporte
const deleteReport = async (req, res) => {
  try {
    const { filename } = req.params;
    const reportsDir = process.env.UPLOAD_PATH || './uploads/reports';
    const filepath = path.join(reportsDir, filename);

    // Verificar que el archivo existe
    if (!fs.existsSync(filepath)) {
      return res.status(404).json({
        success: false,
        message: 'Archivo no encontrado'
      });
    }

    // Verificar que el archivo pertenece al usuario
    if (!filename.includes(req.user.username)) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permisos para eliminar este archivo'
      });
    }

    // Eliminar archivo
    fs.unlinkSync(filepath);

    res.json({
      success: true,
      message: 'Reporte eliminado exitosamente'
    });
  } catch (error) {
    console.error('Error eliminando reporte:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Limpiar reportes antiguos (solo administradores)
const cleanupOldReports = async (req, res) => {
  try {
    await reportService.cleanupOldReports();

    res.json({
      success: true,
      message: 'Reportes antiguos eliminados exitosamente'
    });
  } catch (error) {
    console.error('Error limpiando reportes antiguos:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Obtener estadísticas de reportes (solo administradores)
const getReportStats = async (req, res) => {
  try {
    const reportsDir = process.env.UPLOAD_PATH || './uploads/reports';
    const files = fs.readdirSync(reportsDir);
    
    let totalSize = 0;
    let reportesPorTipo = {};
    let reportesPorUsuario = {};

    for (const file of files) {
      const filepath = path.join(reportsDir, file);
      const stats = fs.statSync(filepath);
      totalSize += stats.size;

      // Categorizar por tipo
      if (file.includes('favoritas_')) {
        reportesPorTipo.favoritas = (reportesPorTipo.favoritas || 0) + 1;
      } else if (file.includes('actividad_')) {
        reportesPorTipo.actividad = (reportesPorTipo.actividad || 0) + 1;
      } else if (file.includes('canciones_populares_')) {
        reportesPorTipo.populares = (reportesPorTipo.populares || 0) + 1;
      }

      // Categorizar por usuario
      const username = file.split('_')[1];
      if (username) {
        reportesPorUsuario[username] = (reportesPorUsuario[username] || 0) + 1;
      }
    }

    const stats = {
      totalReportes: files.length,
      tamañoTotal: totalSize,
      tamañoTotalFormateado: formatBytes(totalSize),
      reportesPorTipo,
      reportesPorUsuario,
      directorio: reportsDir
    };

    res.json({
      success: true,
      data: {
        estadisticas: stats
      }
    });
  } catch (error) {
    console.error('Error obteniendo estadísticas de reportes:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// Función auxiliar para formatear bytes
const formatBytes = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

module.exports = {
  generateFavoritesReport,
  generateActivityReport,
  generatePopularSongsReport,
  downloadReport,
  getUserReports,
  deleteReport,
  cleanupOldReports,
  getReportStats
};

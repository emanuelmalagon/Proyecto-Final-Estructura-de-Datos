# SyncUp - Backend API

Backend para SyncUp, una plataforma de streaming y descubrimiento social de música que permite a los usuarios gestionar su perfil, buscar canciones, recibir recomendaciones inteligentes y conectar con otros usuarios.

## 🚀 Características

### Funcionalidades del Usuario
- **RF-001**: Registro e inicio de sesión
- **RF-002**: Gestión de perfil y lista de canciones favoritas
- **RF-003**: Búsqueda de canciones con autocompletado
- **RF-004**: Búsqueda avanzada con filtros múltiples (artista, género, año)
- **RF-005**: Generación de playlist "Descubrimiento Semanal"
- **RF-006**: Generación de "Radio" a partir de una canción
- **RF-007**: Funcionalidades sociales (seguir/dejar de seguir usuarios)
- **RF-008**: Sugerencias de usuarios a seguir
- **RF-009**: Descarga de reportes CSV de canciones favoritas

### Funcionalidades del Administrador
- **RF-010**: Gestión del catálogo de canciones (agregar/actualizar/eliminar)
- **RF-011**: Gestión de usuarios (listar/eliminar)
- **RF-012**: Carga masiva de canciones desde archivo de texto plano

### Requerimientos sobre Entidades y Módulos del Sistema
- **RF-013**: Almacenar username (único), password, nombre, listaFavoritos (LinkedList<Cancion>)
- **RF-014**: Ser indexado en un HashMap<String, Usuario> para acceso O(1)
- **RF-015**: Implementar hashCode() y equals() basado en username
- **RF-016**: Almacenar id (único), titulo, artista, genero, año, duración
- **RF-017**: Funcionar como nodo en el Grafo De Similitud
- **RF-018**: Implementar hashCode() y equals() basado en id
- **RF-019**: Implementarse como un Grafo Ponderado No Dirigido
- **RF-020**: Soportar algoritmos de recorrido como Dijkstra para encontrar rutas de menor costo (mayor similitud)
- **RF-021**: Implementarse como un Grafo No Dirigido
- **RF-022**: Soportar recorridos BFS para encontrar "amigos de amigos"
- **RF-023**: Implementarse como un Árbol de Prefijos (Trie)
- **RF-024**: Devolver todas las palabras que comiencen con un prefijo dado

### Características Técnicas|
- **Autenticación JWT** con refresh tokens
- **Motor de recomendaciones híbrido** (colaborativo + basado en contenido)
- **Búsqueda avanzada** con operadores lógicos AND/OR
- **Sistema de playlists** con generación automática
- **Funcionalidades sociales** completas
- **Generación de reportes** en CSV y JSON
- **Rate limiting** y seguridad robusta

## 🛠️ Tecnologías

- **Node.js** - Runtime de JavaScript
- **Express.js** - Framework web
- **MongoDB** - Base de datos NoSQL
- **Mongoose** - ODM para MongoDB
- **JWT** - Autenticación
- **bcryptjs** - Encriptación de contraseñas
- **csv-writer** - Generación de reportes CSV
- **express-validator** - Validación de datos
- **helmet** - Seguridad HTTP
- **cors** - Configuración CORS

## 📦 Instalación

1. **Clonar el repositorio**
```bash
git clone <repository-url>
cd syncup-backend
```

2. **Instalar dependencias**
```bash
npm install
```

3. **Configurar variables de entorno**
```bash
cp env.example .env
```

Editar el archivo `.env` con tus configuraciones:
```env
MONGODB_URI=mongodb://localhost:27017/syncup
PORT=3000
JWT_SECRET=tu_jwt_secret_muy_seguro
JWT_EXPIRE=7d
NODE_ENV=development
```

4. **Iniciar MongoDB**
Asegúrate de que MongoDB esté ejecutándose en tu sistema.

5. **Ejecutar la aplicación**
```bash
# Desarrollo
npm run dev

# Producción
npm start
```

## 📚 API Endpoints

### Autenticación (`/api/auth`)
- `POST /register` - Registro de usuario
- `POST /login` - Inicio de sesión
- `POST /logout` - Cerrar sesión
- `GET /profile` - Obtener perfil
- `PUT /profile` - Actualizar perfil
- `PUT /change-password` - Cambiar contraseña
- `DELETE /account` - Eliminar cuenta

### Búsqueda (`/api/search`)
- `GET /songs` - Búsqueda básica de canciones
- `GET /songs/advanced` - Búsqueda avanzada
- `GET /autocomplete` - Autocompletado
- `GET /songs/features` - Búsqueda por características musicales
- `GET /songs/popular` - Canciones populares
- `GET /genres` - Géneros disponibles
- `GET /artists/popular` - Artistas populares

#### Trie Autocompletado (RF-023, RF-024)
- `POST /trie/initialize` - Inicializar Trie para autocompletado
- `GET /trie/buscar-prefijo` - Buscar palabras por prefijo (RF-024)
- `GET /trie/autocompletar` - Autocompletado usando Trie (RF-024)
- `GET /trie/stats` - Estadísticas del Trie (RF-023)
- `GET /trie/verificar/:palabra` - Verificar si una palabra existe (RF-023)

### Recomendaciones (`/api/recommendations`)
- `GET /` - Recomendaciones generales
- `GET /personalized` - Recomendaciones personalizadas
- `POST /weekly-discovery` - Generar descubrimiento semanal
- `POST /radio/:cancionId` - Generar radio
- `GET /similar/:cancionId` - Canciones similares
- `GET /users/suggest` - Sugerir usuarios
- `GET /genre/:genero` - Recomendaciones por género
- `GET /artist/:artista` - Recomendaciones por artista
- `GET /trending` - Tendencias musicales

### Social (`/api/social`)
- `POST /follow/:userId` - Seguir usuario
- `DELETE /follow/:userId` - Dejar de seguir
- `GET /following` - Usuarios seguidos
- `GET /followers` - Seguidores
- `GET /users/:userId` - Perfil público
- `GET /activity` - Actividad de seguidos
- `GET /users` - Buscar usuarios
- `GET /follow/:userId/status` - Estado de seguimiento
- `GET /stats` - Estadísticas sociales

### Playlists (`/api/playlists`)
- `POST /` - Crear playlist
- `GET /my` - Mis playlists
- `GET /:playlistId` - Obtener playlist
- `PUT /:playlistId` - Actualizar playlist
- `DELETE /:playlistId` - Eliminar playlist
- `POST /:playlistId/songs` - Agregar canción
- `DELETE /:playlistId/songs` - Remover canción
- `PUT /:playlistId/reorder` - Reordenar canciones
- `POST /weekly-discovery` - Generar descubrimiento semanal
- `POST /radio/:cancionId` - Generar radio
- `GET /public` - Playlists públicas
- `GET /search` - Buscar playlists

### Favoritos (`/api/favorites`)
- `POST /:cancionId` - Agregar a favoritos
- `DELETE /:cancionId` - Remover de favoritos
- `GET /` - Obtener favoritos
- `GET /:cancionId/status` - Estado de favorito
- `GET /stats` - Estadísticas de favoritos
- `GET /recommendations` - Recomendaciones basadas en favoritos

### Reportes (`/api/reports`)
- `POST /favorites` - Generar reporte de favoritos
- `POST /activity` - Generar reporte de actividad
- `POST /popular-songs` - Reporte de canciones populares (admin)
- `GET /download/:filename` - Descargar reporte
- `GET /my` - Mis reportes
- `DELETE /:filename` - Eliminar reporte
- `DELETE /cleanup` - Limpiar reportes antiguos (admin)
- `GET /stats` - Estadísticas de reportes (admin)

### Administración (`/api/admin`) - Requiere rol de administrador
- `POST /songs` - Crear nueva canción
- `GET /songs` - Obtener todas las canciones con filtros
- `GET /songs/:id` - Obtener canción por ID
- `PUT /songs/:id` - Actualizar canción
- `DELETE /songs/:id` - Eliminar canción
- `POST /songs/bulk-upload` - Carga masiva de canciones desde archivo
- `GET /users` - Obtener todos los usuarios con filtros
- `GET /users/:id` - Obtener usuario por ID
- `DELETE /users/:id` - Eliminar usuario
- `PATCH /users/:id/toggle-active` - Activar/desactivar usuario
- `GET /stats` - Estadísticas del sistema

### User HashMap (`/api/user-hashmap`) - Implementa RF-013, RF-014, RF-015
- `POST /initialize` - Inicializar HashMap de usuarios
- `GET /username/:username` - Obtener usuario por username (O(1))
- `GET /exists/:username` - Verificar existencia de usuario (O(1))
- `POST /compare` - Comparar usuarios usando equals()
- `GET /stats` - Estadísticas del HashMap
- `GET /search` - Buscar usuarios por patrón
- `GET /hash-range` - Obtener usuarios por rango de hash
- `GET /top-active` - Obtener usuarios más activos
- `POST /sync` - Sincronizar HashMap con base de datos
- `GET /all` - Obtener todos los usuarios del HashMap
- `GET /hash/:username` - Demostrar funcionamiento de hashCode()

### Trie Autocompletado (`/api/search/trie`) - Implementa RF-023, RF-024

#### RF-023: Árbol de Prefijos (Trie)
- `POST /initialize` - Inicializar Trie con palabras de canciones
- `GET /stats` - Estadísticas del Trie
- `GET /verificar/:palabra` - Verificar existencia de palabra

#### RF-024: Búsqueda por Prefijo
- `GET /buscar-prefijo?prefijo=xxx` - Buscar todas las palabras con prefijo
- `GET /autocompletar?q=xxx&tipo=titulo` - Autocompletado eficiente

### Grafos (`/api/grafos`) - Implementa RF-016 a RF-022

#### Grafo de Similitud (RF-016, RF-017, RF-018, RF-019, RF-020)
- `POST /similitud/initialize` - Inicializar Grafo de Similitud
- `GET /similitud/similares/:cancionId` - Encontrar canciones similares (Dijkstra - RF-020)
- `GET /similitud/camino/:cancionInicioId/:cancionDestinoId` - Camino más corto entre canciones (Dijkstra - RF-020)
- `GET /similitud/vecinos/:cancionId` - Obtener vecinos de una canción
- `GET /similitud/stats` - Estadísticas del Grafo de Similitud (RF-019)
- `GET /similitud/verificar-no-dirigido` - Verificar que el grafo es no dirigido (RF-019)
- `GET /similitud/hashcode/:cancionId` - Demostrar hashCode() de Cancion (RF-018)
- `POST /similitud/compare` - Comparar canciones usando equals() (RF-018)

#### Grafo Social (RF-021, RF-022)
- `POST /social/initialize` - Inicializar Grafo Social
- `GET /social/amigos-de-amigos/:usuarioId` - Encontrar amigos de amigos (BFS - RF-022)
- `GET /social/camino/:usuarioInicioId/:usuarioDestinoId` - Camino más corto entre usuarios (BFS - RF-022)
- `GET /social/amigos-directos/:usuarioId` - Obtener amigos directos
- `GET /social/sugerencias-amigos/:usuarioId` - Sugerencias de amigos (RF-022)
- `GET /social/stats` - Estadísticas del Grafo Social (RF-021)
- `GET /social/verificar-no-dirigido` - Verificar que el grafo es no dirigido (RF-021)
- `GET /social/componentes-conexos` - Obtener comunidades (componentes conexos - RF-022)
- `GET /social/usuarios-influyentes` - Usuarios más influyentes (RF-022)

#### Formato de archivo para carga masiva
Para la carga masiva de canciones, el archivo debe ser un archivo de texto plano (.txt) con el siguiente formato:
```
titulo|artista|album|genero|año|duracion|urlAudio
Canción 1|Artista 1|Álbum 1|Rock|2023|180|https://example.com/song1.mp3
Canción 2|Artista 2||Pop|2022|200|https://example.com/song2.mp3
```

**Campos requeridos:**
- `titulo`: Título de la canción
- `artista`: Nombre del artista
- `genero`: Género musical
- `año`: Año de lanzamiento (1900 - año actual + 1)
- `duracion`: Duración en segundos
- `urlAudio`: URL del archivo de audio

**Campos opcionales:**
- `album`: Nombre del álbum (puede estar vacío)

## 🏗️ Entidades y Módulos del Sistema

### Entidad Usuario (RF-013, RF-014, RF-015)

La entidad Usuario implementa los siguientes requerimientos:

#### RF-013: Almacenamiento de Datos
- ✅ **username**: Campo único para identificación
- ✅ **password**: Contraseña encriptada con bcrypt
- ✅ **nombre**: Almacenado en `profile.nombre`
- ✅ **listaFavoritos**: Implementado como `cancionesFavoritas` (Array de ObjectId)

#### RF-014: HashMap para Acceso O(1)
- ✅ **HashMap<String, Usuario>**: Implementado con `Map` de JavaScript
- ✅ **Acceso O(1)**: Búsqueda por username en tiempo constante
- ✅ **Indexación**: Usuarios indexados por username como clave
- ✅ **Sincronización**: HashMap sincronizable con base de datos

#### RF-015: Métodos hashCode() y equals()
- ✅ **hashCode()**: Genera hash consistente basado en username
- ✅ **equals()**: Compara usuarios basándose en username
- ✅ **Distribución**: Análisis de distribución de hashes
- ✅ **Colisiones**: Detección y reporte de colisiones

### Características Técnicas del HashMap

```javascript
// Ejemplo de uso del HashMap
const userHashMapService = require('./services/userHashMapService');

// Inicializar HashMap
await userHashMapService.initialize();

// Acceso O(1) por username
const user = userHashMapService.getByUsername('johndoe');

// Verificar existencia O(1)
const exists = userHashMapService.hasUsername('johndoe');

// Comparar usuarios
const areEqual = userHashMapService.equals(user1, user2);

// Obtener hash
const hash = userHashMapService.hashCode('johndoe');
```

### Ventajas del HashMap

1. **Rendimiento O(1)**: Acceso directo por username
2. **Memoria Eficiente**: Almacenamiento optimizado en memoria
3. **Búsquedas Rápidas**: Sin necesidad de consultas a base de datos
4. **Sincronización**: Mantiene consistencia con MongoDB
5. **Escalabilidad**: Soporte para grandes volúmenes de usuarios

### Entidad Canción (RF-016, RF-017, RF-018)

La entidad Canción implementa los siguientes requerimientos:

#### RF-016: Almacenamiento de Datos
- ✅ **id**: Identificador único (ObjectId de MongoDB)
- ✅ **titulo**: Título de la canción
- ✅ **artista**: Nombre del artista
- ✅ **genero**: Género musical
- ✅ **año**: Año de lanzamiento
- ✅ **duración**: Duración en segundos

#### RF-017: Nodo en Grafo de Similitud
- ✅ **Integración**: Cada canción funciona como nodo en el grafo
- ✅ **Conexiones**: Aristas basadas en similitud musical
- ✅ **Pesos**: Similitud calculada por características musicales
- ✅ **Métodos auxiliares**: 
  - `getIdAsString()`: Obtiene el id como string para uso en grafo
  - `puedeSerNodo()`: Verifica si la canción tiene características para ser nodo

#### RF-018: Métodos hashCode() y equals()
- ✅ **hashCode()**: Genera hash consistente basado en id (método de instancia)
- ✅ **equals()**: Compara canciones basándose en id (método de instancia)
- ✅ **Consistencia**: Hash estable para operaciones de grafo
- ✅ **Integración**: También disponible en grafoSimilitudService para compatibilidad

### Grafo de Similitud (RF-019, RF-020)

#### RF-019: Grafo Ponderado No Dirigido
- ✅ **Estructura**: `Map<idCancion, Map<idCancion, peso>>`
- ✅ **Pesos**: Similitud musical (0-1), calculada por características musicales
- ✅ **No Dirigido**: Conexiones bidireccionales y simétricas
  - Si existe arista (A, B) con peso w, existe (B, A) con peso w
  - Verificación de simetría disponible mediante endpoint
- ✅ **Umbral**: Filtro de similitud mínima (0.3 por defecto)
- ✅ **Operaciones**:
  - Agregar/remover nodos (canciones)
  - Obtener vecinos de un nodo
  - Calcular estadísticas del grafo
  - Verificar propiedades del grafo (simetría)

#### RF-020: Algoritmo Dijkstra
- ✅ **Implementación**: Algoritmo completo de Dijkstra para encontrar rutas óptimas
- ✅ **Optimización**: Encuentra camino de menor costo (mayor similitud acumulada)
- ✅ **Funcionamiento**:
  - La distancia se calcula como `1 - similitud`
  - Menor distancia = Mayor similitud
  - Retorna el camino completo y la similitud total
- ✅ **Aplicaciones**:
  - Recomendaciones de canciones similares
  - Encontrar camino de mayor similitud entre dos canciones
  - Búsqueda de rutas en el grafo de similitud
- ✅ **Complejidad**: O(V²) donde V es el número de nodos

### Grafo Social (RF-021, RF-022)

#### RF-021: Grafo No Dirigido
- ✅ **Estructura**: `Map<idUsuario, Set<idUsuario>>`
- ✅ **Conexiones**: Basadas en relaciones de seguimiento
- ✅ **Bidireccional**: Si A sigue a B, A y B están conectados
  - Si existe conexión (A, B), existe conexión (B, A)
  - Verificación de simetría disponible mediante endpoint
- ✅ **Operaciones**:
  - Agregar/remover conexiones manteniendo simetría
  - Verificar si dos usuarios están conectados
  - Obtener amigos directos de un usuario
  - Obtener estadísticas del grafo
  - Verificar propiedades del grafo (simetría)

#### RF-022: Recorrido BFS
- ✅ **Implementación**: Breadth-First Search completo
- ✅ **Funcionamiento**:
  - Explora el grafo nivel por nivel desde un usuario inicial
  - Nivel 0: Usuario inicial
  - Nivel 1: Amigos directos
  - Nivel 2: Amigos de amigos
  - Nivel N: Usuarios a N grados de separación
- ✅ **Aplicaciones**:
  - Encontrar "amigos de amigos"
  - Sugerencias de amigos
  - Encontrar camino más corto entre usuarios
  - Análisis de componentes conexos (comunidades)
- ✅ **Complejidad**: O(V + E) donde V es número de usuarios y E es número de conexiones

### Trie Autocompletado (RF-023, RF-024)

#### RF-023: Árbol de Prefijos (Trie)
- ✅ **Estructura**: Árbol donde cada nodo representa un carácter
- ✅ **Nodos**: Cada nodo tiene hijos que representan los caracteres siguientes
- ✅ **Eficiencia**: Búsqueda O(m) donde m es la longitud del prefijo
- ✅ **Aplicación**: Autocompletado eficiente de títulos, artistas, álbumes, géneros
- ✅ **Operaciones**:
  - Insertar palabras en el Trie
  - Buscar palabras por prefijo
  - Verificar existencia de palabras
  - Eliminar palabras del Trie
  - Obtener estadísticas del Trie

#### RF-024: Búsqueda por Prefijo
- ✅ **Implementación**: Método `buscarPorPrefijo()` que encuentra todas las palabras
- ✅ **Funcionamiento**:
  - Navega por el Trie hasta el nodo correspondiente al prefijo
  - Desde ese nodo, recorre todos los caminos para encontrar palabras completas
  - Retorna todas las palabras que comienzan con el prefijo dado
- ✅ **Aplicaciones**:
  - Autocompletado en tiempo real
  - Búsqueda de sugerencias
  - Filtrado eficiente de resultados
- ✅ **Complejidad**: O(m + k) donde m es longitud del prefijo y k es número de resultados

### Características Técnicas de los Grafos

```javascript
// Ejemplo de uso del Grafo de Similitud
const grafoSimilitudService = require('./services/grafoSimilitudService');
const Cancion = require('./models/Cancion');

// RF-016: Crear una canción con todos los campos requeridos
const cancion = new Cancion({
  titulo: 'Bohemian Rhapsody',
  artista: 'Queen',
  genero: 'Rock',
  año: 1975,
  duracion: 355
});

// RF-017: Verificar si puede ser nodo en el grafo
if (cancion.puedeSerNodo()) {
  const idCancion = cancion.getIdAsString();
  // Usar como nodo en el grafo
}

// RF-018: Usar hashCode() y equals()
const hash = cancion.hashCode();
const otraCancion = await Cancion.findById(otroId);
const sonIguales = cancion.equals(otraCancion);

// RF-019: Inicializar grafo ponderado no dirigido
await grafoSimilitudService.initialize();

// RF-019: Verificar que el grafo es no dirigido (simétrico)
const verificacion = grafoSimilitudService.verificarNoDirigido();
console.log('Grafo es no dirigido:', verificacion.esNoDirigido);

// RF-019: Obtener estadísticas del grafo
const stats = grafoSimilitudService.getEstadisticas();
console.log(`Nodos: ${stats.nodos}, Aristas: ${stats.aristas}`);

// RF-020: Encontrar canciones similares usando Dijkstra
const similares = await grafoSimilitudService.encontrarCancionesSimilares(cancion);

// RF-020: Encontrar camino más corto (mayor similitud) entre dos canciones usando Dijkstra
const camino = await grafoSimilitudService.encontrarCaminoMasCorto(cancion1, cancion2);
console.log(`Camino encontrado: ${camino.found}`);
console.log(`Similitud total: ${camino.similarity}`);
console.log(`Algoritmo: ${camino.algoritmo}`);

// RF-020: Usar Dijkstra directamente
const resultadoDijkstra = grafoSimilitudService.dijkstra(cancion1, cancion2);
console.log(`Distancia: ${resultadoDijkstra.distance}`);
console.log(`Camino: ${resultadoDijkstra.path.join(' -> ')}`);

// Ejemplo de uso del Grafo Social
const grafoSocialService = require('./services/grafoSocialService');

// RF-021: Inicializar grafo social no dirigido
await grafoSocialService.initialize();

// RF-021: Verificar que el grafo es no dirigido (simétrico)
const verificacion = grafoSocialService.verificarNoDirigido();
console.log('Grafo es no dirigido:', verificacion.esNoDirigido);

// RF-021: Obtener estadísticas del grafo
const stats = grafoSocialService.getEstadisticas();
console.log(`Usuarios: ${stats.usuarios}, Conexiones: ${stats.conexiones}`);

// RF-022: Encontrar amigos de amigos usando BFS
const amigosDeAmigos = await grafoSocialService.encontrarAmigosDeAmigos(usuario, 2);
console.log(`Total amigos encontrados: ${amigosDeAmigos.totalAmigos}`);
console.log(`Amigos directos: ${amigosDeAmigos.resumen.amigosDirectos}`);
console.log(`Amigos de amigos: ${amigosDeAmigos.resumen.amigosDeAmigos}`);

// RF-022: Usar BFS directamente para encontrar amigos por nivel
const resultadoBFS = grafoSocialService.bfsAmigosDeAmigos(usuario, 2);
console.log(`Algoritmo: ${resultadoBFS.algoritmo}`);
console.log(`Nivel máximo: ${resultadoBFS.nivelMaximo}`);

// RF-022: Encontrar camino más corto entre usuarios usando BFS
const camino = grafoSocialService.encontrarCaminoMasCorto(usuario1, usuario2);
console.log(`Camino encontrado: ${camino.encontrado}`);
console.log(`Distancia: ${camino.distancia}`);
console.log(`Camino: ${camino.camino.join(' -> ')}`);

// Ejemplo de uso del Trie Autocompletado
const trieAutocompletadoService = require('./services/trieAutocompletadoService');

// RF-023: Inicializar Trie para autocompletado
await trieAutocompletadoService.initialize('titulo');
console.log(`Trie inicializado con ${trieAutocompletadoService.contarPalabras()} palabras`);

// RF-023: Obtener estadísticas del Trie
const stats = trieAutocompletadoService.getEstadisticas();
console.log(`Total nodos: ${stats.totalNodos}, Altura: ${stats.altura}`);

// RF-024: Buscar todas las palabras que comienzan con un prefijo
const palabras = trieAutocompletadoService.buscarPorPrefijo('bohe', 10);
console.log(`Palabras encontradas: ${palabras.length}`);

// RF-024: Autocompletado usando Trie
const sugerencias = await trieAutocompletadoService.autocompletar('queen', 5);
console.log(`Sugerencias: ${sugerencias.length}`);

// RF-023: Verificar si una palabra existe
const existe = trieAutocompletadoService.buscarPalabra('Bohemian Rhapsody');
console.log(`Palabra existe: ${existe}`);
```

### Ventajas de las Estructuras de Datos

1. **Trie (Árbol de Prefijos)**:
   - Búsqueda eficiente por prefijo O(m) donde m es longitud del prefijo
   - Autocompletado rápido en tiempo real
   - Optimizado para búsquedas de texto
   - Uso eficiente de memoria para palabras con prefijos comunes

2. **Grafo de Similitud**:
   - Recomendaciones precisas basadas en similitud musical
   - Algoritmo Dijkstra para rutas óptimas
   - Conexiones ponderadas por características musicales

3. **Grafo Social**:
   - Descubrimiento de conexiones sociales
   - Algoritmo BFS para exploración por niveles
   - Identificación de comunidades y usuarios influyentes

## 🔧 Configuración

### Variables de Entorno
```env
# Base de datos
MONGODB_URI=mongodb://localhost:27017/syncup
DB_NAME=syncup

# Servidor
PORT=3000
NODE_ENV=development

# JWT
JWT_SECRET=tu_jwt_secret_muy_seguro
JWT_EXPIRE=7d

# Archivos
UPLOAD_PATH=./uploads
MAX_FILE_SIZE=10485760

# Rate limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Recomendaciones
RECOMMENDATION_ALGORITHM=hybrid
SIMILARITY_THRESHOLD=0.7
```

## 🏗️ Arquitectura

### Modelos de Datos
- **User**: Usuarios con perfiles, favoritos y relaciones sociales
- **Cancion**: Canciones con características musicales y metadatos
- **Playlist**: Playlists con configuración y estadísticas

### Servicios
- **RecommendationService**: Motor de recomendaciones híbrido
- **ReportService**: Generación de reportes CSV/JSON

### Middleware
- **Autenticación JWT**: Verificación de tokens
- **Validación**: Validación de datos de entrada
- **Rate Limiting**: Control de velocidad de requests
- **Seguridad**: Helmet, CORS, validaciones

## 🧪 Testing

```bash
# Ejecutar tests
npm test

# Tests con coverage
npm run test:coverage
```

## 📊 Monitoreo

- **Health Check**: `GET /api/health`
- **Info API**: `GET /api/info`
- **Logs**: Console logging con timestamps
- **Rate Limiting**: Control automático de requests

## 🚀 Despliegue

### Producción
1. Configurar variables de entorno de producción
2. Configurar MongoDB Atlas o servidor MongoDB
3. Configurar reverse proxy (nginx)
4. Configurar SSL/TLS
5. Configurar monitoreo y logs

### Docker (Opcional)
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

## 📝 Licencia

MIT License - ver archivo LICENSE para detalles.

## 🤝 Contribución

1. Fork el proyecto
2. Crear rama para feature (`git checkout -b feature/AmazingFeature`)
3. Commit cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abrir Pull Request

## 📞 Soporte

Para soporte técnico o preguntas, contactar al equipo de desarrollo.

---

**SyncUp API v1.0.0** - Plataforma de streaming y descubrimiento social de música

# Revisión del cargue del catálogo público

**Seguimiento:** la separación de lógica y presentación del frontend ya fue implementada. Véase [Distribución del catálogo público](DISTRIBUCION_CATALOGO_PUBLICO.md). Los hallazgos funcionales y de rendimiento siguientes describen el comportamiento conservado por instrucción de realizar solo distribución.

Frontend revisado sobre `master`; backend revisado sobre `main`. Se inspeccionó el flujo del listado público mostrado en `/productos`, sin modificar código de aplicación ni reglas de negocio y sin acceder a datos productivos.

## Resultado

El backend respeta sus capas de lectura. En frontend `master`, `Productos.tsx` todavía mezcla presentación, carga, estado, filtros, paginación y carrito. Además, existe una carrera entre respuestas, trabajo redundante y ausencia de paginación de servidor. Mostrar 12 productos por página no limita a 12 los productos consultados y descargados.

Al inicio el frontend estaba en un commit separado de `master` (`26aa51f`); sus hooks extraídos no representan la implementación de `master` (`acc760d`). Se cambió a `master` y se revisó y reprodujo el flujo de esa rama. El backend quedó en `main`.

## Hallazgos

### Prioridad alta: una respuesta antigua puede reemplazar la categoría visible

En `src/app/presentation/pages/productos/Productos.tsx:112`, `cargarProductos` inicia peticiones sin abortarlas ni verificar una versión de consulta. Cada respuesta ejecuta `setProductos(data)` y cada finalización ejecuta `setLoading(false)`.

Se reprodujo con el bloque de lógica real de `Productos` en `master`, React y servicios simulados: al cambiar A → B, responder B y luego responder A, la categoría visible sigue siendo B pero la lista final muestra el producto de A. La traza está en `reports/revision-cargue-master-carrera.json`. Una respuesta antigua también puede vaciar la lista por error o apagar el indicador de una consulta aún pendiente.

### 1. El backend enriquece todo antes de filtrar la categoría

En `server-mabs/src/services/productos/productoService.js:1136`, `listarVentas` obtiene todas las relaciones activas; luego agrega media y precios/reglas. El filtro de categoría, tipo y estado se aplica al final, en memoria.

`server-mabs/src/repositories/productos/productoVentaRelacionRepository.js:42` no recibe categoría ni aplica `limit` o `skip`. Cambiar de categoría repite el procesamiento global, aunque la respuesta final contenga pocos productos. Se recomienda llevar los criterios de selección al repository, preservando los casos de categoría directa, subcategoría y padre.

### 2. Se consulta padre e hijas cuando el backend ya incluye las hijas

`src/app/presentation/pages/productos/Productos.tsx:112` construye padre más subcategorías y llama `listarParaCatalogoCategorias`. Esta función, en `src/app/services/productosService.ts:987`, ejecuta una petición por ID y deduplica después.

El backend ya acepta la categoría directa, la subcategoría o su `categoriaPadreId` en `productoService.js:1172`. Para esas relaciones, consultar padre y cada hija es redundante y multiplica el trabajo del hallazgo anterior. Antes de sustituirlo por una sola petición deben fijarse regresiones del conjunto, orden e imágenes, incluidos registros heredados con jerarquía incompleta.

### 3. La carga de categorías puede repetir la consulta inicial

`Productos` consulta productos al montar. Cuando termina `listarCategorias`, cambia el arreglo de categorías, cambia `cargarProductos` y se vuelve a ejecutar el efecto.

La reproducción de la lógica real con servicios/React simulados mostró:

- Dos solicitudes para A: una antes y otra después de disponer del arreglo de categorías.
- Una tercera solicitud al cambiar a B; las respuestas antiguas de A todavía pueden sobrescribir B.

La traza de `master` está en `reports/revision-cargue-master-carrera.json`. Esto demuestra las invocaciones en ese orden de respuestas; la deduplicación HTTP en vuelo puede evitar alguna petición de red cuando ambas coinciden temporalmente.

### 4. Paginación, búsqueda y orden son locales

`Productos.tsx:143` filtra y ordena el listado recibido y luego toma 12 elementos. El controller del backend solo consume `categoria` y `destacado`; devuelve `total: data.length`.

Para limitar la descarga, paginación, búsqueda y orden deben funcionar juntos en backend. Aplicar búsqueda local únicamente a una página descargada cambiaría los resultados actuales y no es una sustitución equivalente.

## Lo que ya está correctamente distribuido

- `ProductCard` recibe datos y eventos de la página; el transporte HTTP está en `productosService`.
- El backend conserva la separación entre HTTP, negocio y persistencia.
- Backend: route → controller → service → interfaces → repositories → models.
- El backend calcula el precio final con reglas e impuestos. El mapper del frontend prioriza ese importe; conserva un fallback de descuentos para respuestas heredadas.
- El servicio de media consulta por lote y excluye el binario (`-data`).
- El DTO público es explícito y no devuelve el usuario creador, aunque el repository todavía lo puebla innecesariamente para esta ruta.
- Pendiente de separación en frontend: extraer carga/coordinación a hooks, transformaciones puras a módulos del dominio y dejar el JSX en la vista. En `master` tampoco hay recarga silenciosa: una actualización vuelve a activar `loading`, reinicia la página y, si falla, vacía productos.

## Verificación y límites

- Backend `main`: 164/164 pruebas de endpoints de productos aprobadas, con repositories simulados.
- Frontend `master`: 72/72 pruebas de contratos de productos aprobadas.
- No se ejecutaron escrituras ni consultas contra MongoDB real; no se midieron tiempos, tamaño de respuesta ni planes `explain`.
- Las pruebas existentes no verifican el número de consultas ni paginación de servidor. La revisión no certifica rendimiento productivo.

Prioridad: impedir respuestas obsoletas; separar el estado de la vista; eliminar peticiones redundantes con regresiones de equivalencia; filtrar antes de enriquecer en backend; introducir paginación conjunta con búsqueda y orden, conservando permisos, precios y criterios de publicación.

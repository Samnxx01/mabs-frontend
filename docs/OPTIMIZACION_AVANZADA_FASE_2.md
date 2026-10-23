# Optimizacion avanzada: fase 2

2026-10-23. Cambios locales, sin commits ni actualizaciones de paquetes.

## Mediciones antes/despues

Builds production con la misma instrumentacion local ANALYZE=true. Tamano minificado y gzip real por archivo, en kB decimales; los datos del treemap por modulo son bytes renderizados antes de minificacion y no deben sumarse como tamanos de descarga.

| Metrica | Antes | Despues | Variacion |
|---|---:|---:|---:|
| Chunk principal | 1140.63 kB | 1064.81 kB | -6.65% |
| Chunk mas grande | 1143.03 kB | 1064.81 kB | -6.84% |
| JavaScript estatico inicial gzip | 345.07 kB | 324.70 kB | -5.90% |
| Imports mixtos | 1 | 0 | -1 |
| Tiempo Vite con analisis | 36.08 s | 38.45 s | 6.57% |
| Solicitudes JS estaticas del grafo de entrada | 1 | 1 | 0 |
| Solicitudes iniciales reales de navegador | No medidas | No medidas | Pendiente |
| Chunk ECharts diferido | 1143.03 kB | 606.93 kB | -46.90% |
| ECharts gzip | 384.25 kB | 209.10 kB | -45.58% |

Entrada actual: assets/index-CJhZgoNj.js. Grafo estatico de home, incluyendo entrada y dependencias de Home: 1178.95 kB -> 1103.13 kB, gzip 360.14 kB -> 339.76 kB, 13 -> 13 chunks. Es una medida del grafo emitido, no una captura de Network: excluye importaciones que se disparan en efectos, respuestas del backend, New Relic, CSS, imagenes y cache HTTP. No se midieron LCP, INP ni tiempo de descarga/ejecucion en dispositivos. El tiempo Vite incluye visualizador y varia con red/CPU; el script SEO anterior a Vite no esta incluido.

## Composicion comprobada de los dos chunks originales

El de 1140.63 kB era inicial; el de 1143.03 kB era ECharts diferido, solicitado por los KPI de membresias. Reducir ECharts beneficia esas pantallas; no se atribuye esa reduccion al arranque publico.

Principales dependencias del inicial, bytes renderizados previos a minificacion:

- react-dom: 653811 bytes
- Aplicacion: 489722 bytes
- @newrelic/browser-agent: 284284 bytes
- sweetalert2: 170368 bytes
- axios: 161850 bytes
- tailwind-merge: 102703 bytes
- react-router: 86239 bytes
- dompurify: 84362 bytes
- sonner: 68153 bytes
- @radix-ui/react-select: 54844 bytes

Principales dependencias del chunk de graficos original:

- echarts: 2497269 bytes
- zrender: 566353 bytes
- size-sensor: 10563 bytes
- echarts-for-react: 10311 bytes
- fast-deep-equal: 1511 bytes

0 IDs de modulo con codigo renderizado en mas de un chunk final; esto no descarta implementaciones equivalentes entre paquetes diferentes. Las dependencias se comparten por Rollup sin introducir manualChunks. El principal sigue incluyendo React, router, Axios, UI publica, sockets y New Relic por sus usos activos. No se modifica la integracion de observabilidad.

## Cambios aplicados

1. splashLogoCache.ts contiene las mismas dos Maps de cache y peticiones pendientes y una unica funcion de invalidacion, sin dependencia de API ni listeners. splashLogoService.ts las consume y reexporta la funcion existente; api.ts importa esa funcion directamente. Se elimina el import mixto y el ciclo de ejecucion con la API sin duplicar solicitudes, caches ni listeners. TTL, particion auth/anon, fallback anonimo, forceRefresh y eventos se conservan. La invalidacion por 401 ahora ocurre sin esperar la resolucion de import().
2. Navbar.tsx y confirmarCerrarSesion.ts importan el wrapper SweetAlert dentro de sus acciones asincronas. Opciones, tema y resultado se conservan. El wrapper publico sigue intacto. El primer uso requiere descargar el chunk; no se cambia el estado de sesion ni el flujo de confirmacion.
3. CommissionChart.tsx utiliza echarts/core con barras, lineas y pie, Grid, Legend, Tooltip, LabelLayout, UniversalTransition y CanvasRenderer. Esos son los elementos de las opciones de ambos KPI; se conservan options, dimensiones, notMerge y lazyUpdate. Se ubica fuera del glob de paginas y componentes admin, para no registrarlo accidentalmente como ruta.
4. vite.config.js (el proyecto usa JS, no TS) integra visualizer de forma optativa con ANALYZE=true, sin quitar plugins. stats.html y stats.json se escriben fuera de dist y estan ignorados por Git; contienen rutas internas y no deben desplegarse. stats-before.html/json conservan la referencia local.
5. seo-build-config.mjs comparte resolucion de URL entre generar-seo.mjs y el plugin HTML: variables de proceso primero, despues dotenv del modo. Se mantienen endpoints y validaciones existentes, asi como la conservacion de archivos si la API falla.

## Rutas y dependencias administrativas

LayoutRoutes, MembershipRoutes, PrivateRoute y el registro del sidebar conservan el codigo de la primera fase. No se alteran URLs, guardas, proveedores ni pagos. Modulos administrativos con codigo renderizado en el grafo estatico de entrada: 0. Dos antiguos archivos vacios de gobernanza pueden figurar con cero bytes: no son pantallas cargadas. Los catalogos/servicios compartidos que el codigo publico utiliza siguen presentes. El manifiesto de endpoints ya se importa dinamicamente y no se cambio. No se detectaron imports de jsPDF en src: no se agrego una carga PDF inexistente.

## SEO y despliegue Azure

La causa era que el proceso Node previo a Vite no cargaba dotenv; Vite si lo hacia. No se han modificado .env ni credenciales. La compilacion final genero public/robots.txt y public/sitemap.xml desde los endpoints ya configurados y los copio a dist. Antes no existian esos dos archivos locales; se comprobo esa ausencia antes de generar. index.html fuente se conserva y el plugin existente sigue generando metadatos/canonicas. Las URLs y el dominio se toman de la API, no se inventan.

Estrategia de despliegue:

- Ejecutar npm ci y npm run build en el entorno de build, con SEO_API_URL definida apuntando a la API real accesible desde ese entorno. VITE_API_URL sigue siendo la configuracion publica del navegador. No guardar secretos en ninguna variable VITE_. SEO_API_URL es exclusivamente del proceso Node.
- Un ajuste definido solo en el servidor App Service despues de subir dist no vuelve a generar archivos. Si se compila en CI, inyectar la variable en ese job; si se compila en Azure, debe existir en ese mismo proceso.
- Produccion es el modo por defecto. Para otro modo, establecer SEO_MODE con el mismo valor que --mode de Vite (por ejemplo SEO_MODE=staging y npm run build -- --mode staging).
- Si la API solo esta disponible en produccion, realizar esta etapa en un agente con acceso de red a ella antes de empaquetar dist. Si esta temporalmente inaccesible, se conservan archivos existentes; comprobar su vigencia antes de publicar. No generar en el navegador ni hacer accesos autenticados para SEO publico.
- Desplegar solo dist y los archivos del servidor que requiera el mecanismo actual. Excluir stats*.html/json. Verificar /robots.txt, /sitemap.xml, titulo, descripcion y canonical del HTML servido tras el despliegue. No se desplego ni cambio configuracion remota de Azure.

## Validacion y limites

- npm run build final exitoso con todos los plugins originales; cero advertencias de imports mixtos.
- 14 pruebas aprobadas: deduplicacion/cache TTL/fallback auth/eventos de logo, configuracion SEO, membresias, atribucion y servidor Azure. Los tests nuevos usan red simulada para la cache y archivos dotenv temporales para configuracion; el build SEO si consulto la API configurada.
- TypeScript: 387 diagnosticos antes y despues, cero nuevos comparando mensajes y archivos sin numeros de linea. El proyecto sigue sin typecheck limpio por problemas previos.
- git diff --check sin errores en los archivos editados.
- Quedan advertencias por chunks >500 kB (principal y graficos), anotaciones PURE de Zod y 87 endpoints con URL/metodo dinamico del analizador existente. No se sube chunkSizeWarningLimit ni se desactivan diagnosticos.
- No se probaron interactivamente Home, catalogo, detalle, carrito/checkout, login/registro/recuperacion, admin, permisos, membresias, recarga directa ni envio real de telemetria. No se declaran esas funciones verificadas de extremo a extremo.
- Pruebas manuales pendientes: recorrer esas rutas con y sin sesion; comprobar confirmaciones de navbar/cierre de sesion; KPI con barras, pie y linea (incluido un solo punto), tooltips, leyendas, resize y tema; cambiar logo y revisar favicon/navbar; validar New Relic en un dominio no local con su configuracion habitual. Medir Network sin cache y Web Vitals antes de afirmar una mejora de experiencia real.
- Alternativas pospuestas por riesgo: diferir New Relic o sockets alteraria el momento de captura; modificar proveedores, reglas de sesion, carrito/checkout o catalogos de permisos requiere pruebas funcionales con backend. No se aplica automaticamente.

HTTP smoke adicional con el servidor local y dist: 11 URLs directas de SPA respondieron 200 con el HTML base, y robots.txt/sitemap.xml coinciden con public. Esto verifica el fallback del servidor, no renderizado React ni acceso autorizado. Se verifico por SHA-256 que index.html fuente sigue intacto y que los tamanos de stats.json coinciden con los archivos finales.

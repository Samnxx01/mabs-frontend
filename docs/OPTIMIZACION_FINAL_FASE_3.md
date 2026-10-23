# Optimizacion final de rendimiento - fase 3

Fecha: 2026-10-23. Todos los cambios son locales; no se crearon commits, despliegues ni actualizaciones de dependencias.

## Comparacion verificable

Builds production con ANALYZE=true y plugins originales. kB decimales de los archivos emitidos; gzip medido por archivo con zlib.

| Metrica | Antes | Despues | Variacion |
|---|---:|---:|---:|
| Chunk principal / JS estatico inicial | 1064.81 kB | 1027.30 kB | -3.52% |
| CommissionChart diferido | 606.93 kB | 606.94 kB | 0.00% |
| GobernanzaTenantInlinePanel diferido | 376.38 kB | 364.51 kB | -3.16% |
| JavaScript estatico inicial gzip | 324.71 kB | 312.75 kB | -3.68% |
| JS descargado local, home, ventana 15 s sin compresion | 1103.13 kB | 1065.63 kB | -3.40% |
| Solicitudes de scripts observadas en Chrome | 14 | 14 | 0 |
| Advertencias Vite (imports mixtos / PURE / tamano) | 0 / 2 / 1 | 0 / 2 / 1 | Sin nuevas |
| Auditoria de produccion, vulnerabilidades | 0 | 0 | 0 |
| endpointsPorVista diferido | 383.06 kB | 383.06 kB | 0 |
| Archivos JS totales emitidos | 558 | 574 | +16 |

El motor de graficos no se redujo: se evita solicitarlo durante carga/error de datos de KPI. Los 16 archivos adicionales son resultado del reparto automatico de dependencias compartidas y los nuevos limites, no de manualChunks. No aumentan las solicitudes iniciales observadas. Su primer uso puede requerir una descarga adicional; los placeholders locales mantienen visible el resto de la pantalla.

## Medicion real de navegador y sus limites

Se uso Chrome headless mediante CDP, perfil temporal nuevo sin credenciales, cache desactivada, viewport 1365x900, CPU x4, latencia 150 ms y descarga limitada a 200000 bytes/s. Ruta /public/render/home, ventana 15 s, cobertura precisa activada en ambos casos. El servidor local no comprime JavaScript: los bytes transferidos no equivalen al gzip que serviria produccion. Hay 13 scripts locales y el widget externo de Wompi, que se conserva.

| Observacion local | Antes | Despues |
|---|---:|---:|
| FCP | 7548 ms | 7384 ms |
| LCP observado al cerrar la ventana | 8928 ms | 8452 ms |
| CDP ScriptDuration | 780.63 ms | 828.61 ms |
| Caracteres JS cubiertos por ejecucion, rangos CDP | 389405 | 386433 |
| Exceso sobre 50 ms de long tasks durante la ventana | 353 ms | 379 ms |
| Excepciones JavaScript no capturadas | 0 | 0 |

Son muestras individuales exploratorias; no se calculan percentiles ni se afirma una mejora de produccion. La pagina observada mostro contenido vacio/sin datos de catalogo y sin logo, por lo que no representa una tienda completa con imagenes y respuestas reales. FCP/LCP fueron menores, pero ScriptDuration y el bloqueo observado fueron mayores: NO se demostro una mejora de ejecucion/fluidez. Se debe repetir en un entorno con backend accesible, datos y varias muestras antes de concluir sobre rendimiento del usuario. Una primera muestra optimizada simultanea con TypeScript fue descartada de la tabla por contencion de CPU; se conserva en stats-browser-phase3-after-busy.json para trazabilidad.

El exceso de long tasks no es el TBT de Lighthouse (no se midio TTI); INP no se midio porque no hubo interacciones. No se publican valores inventados para esas metricas. El script reutilizable es scripts/measure-public-page.mjs. Chrome no utilizo el perfil habitual del usuario.

## Auditoria de composicion

### Entrada publica

Archivo original: assets/index-bgXp6T6p.js. Archivo final: assets/index-BmBNMlN7.js. Ambos son el unico chunk del grafo estatico de entrada. Principales grupos originales por bytes renderizados antes de minificacion (no sumables como descarga):

- react-dom: 653811 bytes
- Aplicacion: 489399 bytes
- @newrelic/browser-agent: 284200 bytes
- axios: 161850 bytes
- tailwind-merge: 102703 bytes
- react-router: 86239 bytes
- dompurify: 84362 bytes
- sonner: 68153 bytes
- @radix-ui/react-select: 54844 bytes
- engine.io-client: 50860 bytes

La utilidad checkoutSessionCache importaba DATOS_FACTURACION_INVITADO_KEY desde el archivo del modal. Esa dependencia hacia que se incluyeran el modal, el servicio de terceros y dependencias de formulario/select, aun con mini carrito cerrado. La constante pasa a billingStorageKey.ts y el modal la reexporta con el mismo nombre y valor. La utilidad importa el dato y los tipos por separado. No se cambia ninguna instruccion de lectura/escritura de sesion ni la estructura de datos.

Navbar ahora resuelve MiniCartContent con lazy dentro de los dos contenedores existentes (dropdown y panel). No se modificaron MiniCartContent, Carrito.tsx, Checkout.tsx ni sus callbacks. El modal conserva su implementacion completa; solo cambia de donde importa y reexporta la constante. La separacion se verifica con un test que comprueba que importar la utilidad no carga la UI.

No se modifican New Relic, sockets, providers, clientes HTTP, rutas, guards, SEO o mecanismos de sesion. Esas dependencias globales se conservan por sus requisitos de comportamiento.

### CommissionChart

Usa ECharts core con barras, lineas y pie, componentes Grid/Legend/Tooltip, renderer Canvas y features registradas en la fase anterior. El archivo sigue midiendo aproximadamente 607 kB; retirar features sin comprobar interacciones se descarta. Los consumidores son Comisiones (KPIGlobal/KPIUsuarioMembresia) y MembershipDashboard (KPIUsuarioMembresia, ruta de dashboard protegida existente). Las URLs administrativas concretas siguen gobernadas por el backend.

DeferredCommissionChart introduce un unico loader compartido por todos los graficos. Los KPI no lo montan mientras cargan, presentan error o no tienen datos; al montar conserva props, opciones, filtros, notMerge, lazyUpdate y altura del placeholder. No se mueven calculos ni peticiones. Una comparacion AST con el contenido original confirma que el cuerpo de ambos KPI sigue identico, excluyendo imports.

### GobernanzaTenantInlinePanel

El nombre del chunk no refleja un unico componente: el archivo homonimo es un reexport de GobenanzaModuloInlinePanel y Rollup agrupaba ParametrosGobernanza, formularios y configuracion conectados por el grafo. Los mayores modulos originales renderizados eran:

- app/presentation/pages/admin/ParametrosGobernanza.tsx: 287239 bytes
- app/presentation/pages/admin/gobernanza/permisosCatalogLogic.ts: 38127 bytes
- app/presentation/pages/admin/gobernanza/GobernanzaHerenciaSelectionBuilder.tsx: 37346 bytes
- app/presentation/pages/admin/gobernanza/runEndpointLogic.ts: 36897 bytes
- app/presentation/pages/admin/gobernanza/GobernanzaModuloConfigView.tsx: 32765 bytes
- app/presentation/pages/admin/gobernanza/useGobernanzaModuloParametrizar.ts: 28850 bytes
- app/presentation/pages/admin/gobernanza/useGobernanzaModuloMenu.ts: 18184 bytes
- app/presentation/pages/admin/gobernanza/reglas-forms/ReglasEliminarDiosForm.tsx: 16613 bytes

GobernanzaModuloDinamico solo solicita GobernanzaModuloConfigView para variant=config; la variante operational evita ese subgrafo. Se mantienen todos los hooks, contextos y controles de acceso originales. ConfigView conserva su exportacion nombrada y agrega default para que el loader y el analizador estatico puedan resolver el mismo componente sin un adaptador .then opaco. Su chunk diferido mide 21.84 kB. La configuracion de gobernanza puede necesitar una solicitud mas en primer uso; no se presenta la reduccion del chunk contenedor como ahorro para rutas publicas (ya no lo descargaban). No se divide ParametrosGobernanza ni sus operaciones sensibles.

### endpointsPorVista

Sigue bajo import() memoizado en manifiestoEndpoints.ts. Se pide cuando la sincronizacion de endpoints requiere obtenerEndpointsEstaticos, con las condiciones existentes de auto-vinculo/manual; no se cambia esa politica ni se presupone que una regla de rol sustituya al backend. No se solicito en la home anonima medida. Sus 383 kB minificados son solo 12.58 kB gzip y no forman parte de la entrada.

La compilacion intermedia mostro una reduccion aparente porque el analizador no resolvia el lazy con exportacion nombrada de configuracion. Ese cambio se corrigio y no se contabiliza como optimizacion. La comparacion por componente confirma 5223 asociaciones exactamente iguales y cero componentes modificados (stats-phase3-manifest-check.json). El chunk final conserva el mismo hash assets/endpointsPorVista-C5mVXbt0.js. No se modifica el generador ni se eliminan/transforman asociaciones repetidas legitimas entre vistas.

## Aislamiento, duplicados y rutas

No hay modulos administrativos con codigo renderizado en el grafo estatico de entrada ni solicitudes de CommissionChart, gobernanza o endpointsPorVista en la home observada. No se encontraron IDs de modulo con codigo renderizado duplicado entre chunks antes o despues; esto no descarta logica equivalente en paquetes distintos. La descarga compartida se resuelve por Rollup sin duplicar providers, contextos o caches.

La navegacion anonima a /admin fue redirigida a /public/render/home sin excepciones observadas. Esto no valida una sesion administrativa, permisos de un tenant ni acceso al backend. Las rutas y guards no fueron editadas.

## Validacion

- Build de produccion final exitoso con visualizador actualizado (stats.html y stats.json). Referencia local: stats-phase3-before.html/json. No publicar estos reportes con dist.
- npm audit --omit=dev antes/despues: cero vulnerabilidades. No se ejecutaron fixes ni se modificaron paquetes.
- 15 pruebas aprobadas: nueva frontera de facturacion, cache/logo, configuracion SEO, membresias, atribucion y servidor.
- TypeScript mantiene 387 diagnosticos previos, cero nuevos por archivo/mensaje; no se declara el proyecto libre de errores de tipos.
- Comparacion de implementaciones KPI y modal por AST: cuerpos identicos excluyendo imports, reexports y la constante extraida.
- Asociaciones de endpoints identicas por componente; constructor de mapa, autorizacion y API intactos.
- git diff --check sin errores en archivos editados. El proyecto no tiene scripts lint/typecheck y ESLint existente no cubre TS/TSX; se ejecuto tsc directamente.

Quedan dos advertencias PURE de Zod y el aviso de chunks >500 kB para entrada/graficos; imports mixtos y advertencias de ciclos entre chunks: cero. El analizador mantiene 87 llamadas dinamicas no resolubles estaticamente. No se alteran limites ni se ocultan advertencias.

## Archivos de esta fase

- src/app/presentation/components/navbar/Navbar.tsx
- src/app/presentation/components/charts/DeferredCommissionChart.tsx (nuevo)
- src/app/presentation/pages/admin/ParametrizacionMembresia/comisiones/KPIGlobal.tsx
- src/app/presentation/pages/admin/ParametrizacionMembresia/comisiones/KPIUsuarioMembresia.tsx
- src/app/presentation/pages/admin/gobernanza/GobernanzaModuloDinamico.tsx
- src/app/presentation/pages/admin/gobernanza/GobernanzaModuloConfigView.tsx
- src/app/utils/billingStorageKey.ts (nuevo)
- src/app/utils/checkoutSessionCache.ts
- src/app/presentation/components/carrito/DatosFacturacionInvitadoModal.tsx (solo import/reexport de constante)
- scripts/billing-storage-boundary.test.mjs (nuevo)
- scripts/measure-public-page.mjs (nuevo)
- docs/OPTIMIZACION_FINAL_FASE_3.md (este informe)

Los cambios anteriores del usuario y fases previas permanecen locales. No se modifican configuracion SEO, archivos dotenv, configuracion New Relic ni dependencias.

## Pendientes antes de produccion

Probar en navegador con datos y cuentas autorizadas: apertura de mini carrito no vacio en dropdown/panel; cantidad y retiro de productos; facturacion/checkout sin completar pagos reales; KPI con datos/error/filtros y cambios de fecha; tooltips, leyendas y resize; config y operational de gobernanza por roles/tenants; acceso directo, recarga, login/recuperacion y membresias; entrega real de telemetria. Son pruebas pendientes, no funcionalidades declaradas validadas.

Repetir mediciones con contenido real y varias muestras, medir INP con interacciones y TBT mediante Lighthouse si esta disponible. Mantener compresion HTTP, cache por hash y despliegue coordinado de chunks; no se cambio la infraestructura. Se descarta diferir New Relic/Wompi, reconstruir providers o fragmentar permisos para conseguir una cifra arbitraria, por sus riesgos funcionales y de observabilidad.

# Auditoria web-perf de Cloudflare

Fecha: 2026-11-12 (America/Bogota).
URL: https://mabsbygabs.com/public/render/home
Guia: https://github.com/cloudflare/skills/blob/main/skills/web-perf/SKILL.md

## Segundo fix: cache y actualizaciones (2026-11-13)

La consulta publica previa al cambio confirmo ausencia de Cache-Control, ETag
y Last-Modified en home, version.json, assets JS/CSS y favicon.

Implementado en scripts/azure-static-server.mjs:

- Assets con hash bajo /assets/: public, max-age=31536000, immutable.
- HTML, rutas SPA y recursos sin hash: no-cache, con ETag y Last-Modified.
- version.json: no-store; no se responde 304 al consultar la version.
- If-None-Match tiene prioridad sobre If-Modified-Since. Una coincidencia
  devuelve 304 sin cuerpo; conserva Vary cuando hay variantes comprimidas.
- Un asset inexistente devuelve 404 no-store, sin reemplazarlo por index.html.
- La politica de archivos estaticos no se aplica al proxy de API o Socket.IO.

Validacion: 14 pruebas aprobadas, 0 fallidas, incluyendo cambio de HTML entre
despliegues, revalidacion GET/HEAD, version.json, chunks ausentes, compresion,
proxy y empaquetado. El workflow de Azure incluye la nueva prueba de cache.

Estado de este segundo fix: preparado y probado localmente. Falta desplegar
y verificar las cabeceras publicas. La compresion ya estaba verificada en
produccion; ese resultado se conserva en la siguiente seccion.

## Verificacion publica completada: 2026-11-13

La pagina publica responde HTTP 200. Se probaron las variantes identity,
Brotli y gzip de los recursos referenciados por el HTML actual.

| Recurso publicado | Original | Brotli recibido | gzip recibido |
| --- | ---: | ---: | ---: |
| index-JtJ5XB0Z.js | 1,029,935 | 308,864 | 313,361 |
| index-B-vSK5HZ.css | 149,255 | 23,280 | 24,468 |

Las respuestas comprimidas devolvieron Content-Encoding correcto y
Vary: Accept-Encoding. Al descomprimir se obtuvo exactamente el contenido
original, verificado byte a byte. HEAD devolvio HTTP 200, codificacion Brotli
y cuerpo vacio para ambos recursos.

Total publicado comprobado: 1,179,190 bytes originales frente a 332,144 bytes
con Brotli (71.8% menos transferencia). No es una medicion de tiempo de carga.

El build completo finalizo con codigo 0. Pasaron 10 pruebas locales de servidor,
compresion, empaquetado, configuracion SEO y cache de logo. Se genero tambien
el servidor empaquetado con npm run package:server tras el build.

Estado actual: compresion verificada en produccion. La navegacion renderizada,
el checkout y Core Web Vitals no se comprobaron mediante un navegador en esta
validacion. No se realizaron pagos ni cambios sobre el sitio publico.

## Avance: compresion implementada en el repositorio

El servidor Node usado por el workflow de Azure ahora negocia Brotli y gzip
para archivos de texto de al menos 1024 bytes. Respeta q=0, envia Vary:
Accept-Encoding, omite Content-Length al comprimir y mantiene HEAD sin cuerpo.
Las rutas de API y Socket.IO conservan su proxy y no pasan por esta compresion.

Se corrigio el empaquetado: el servidor se genera con sus imports locales
incluidos, porque el despliegue anterior copiaba el archivo aislado sin el
modulo de consola privada que importa. `npm run package:server` genera el
artefacto y el workflow lo incorpora al ZIP de Azure.

Validacion local: 8 pruebas aprobadas (negociacion, integridad, HEAD, fallback
SPA, archivos pequenos, imagenes, proxy y servidor empaquetado).

Medicion HTTP contra el servidor empaquetado con los assets actuales de dist:

| Recurso local | Original | gzip recibido | Brotli recibido |
| --- | ---: | ---: | ---: |
| index-DsxOrywT.js | 1,042,312 | 317,678 | 312,941 |
| index-hSG19CaI.css | 151,042 | 25,092 | 23,923 |

Se descomprimieron las respuestas y se verifico su igualdad byte a byte con
los originales. Estos recursos son del build local y no sustituyen la
evidencia del despliegue publico que sigue debajo.

Estado de esta primera fase: implementado y probado localmente. La verificacion
publica posterior figura al inicio del informe. No se modifico la configuracion de cache,
Wompi ni los iconos en este fix.

## Alcance y metodo

Se consultaron mediante GET el HTML publicado y sus recursos JS, CSS e icono.
Las peticiones a los recursos anunciaron `Accept-Encoding: gzip, deflate, br`.
Se reviso tambien el codigo local relacionado con el arranque y el hosting.
No se modifico produccion, no se iniciaron sesiones y no se ejecutaron pagos.

Chrome DevTools MCP no esta disponible y el navegador integrado devolvio
`The browser access host is unavailable`. Por ello no hay traza, captura de
accesibilidad ni mediciones de experiencia visual. Esta es una auditoria
parcial de codigo y respuestas HTTP, no una ejecucion de Lighthouse.

## Core Web Vitals

| Metrica | Resultado |
| --- | --- |
| LCP | No medido |
| CLS | No medido |
| INP | No medido |

El HTML devolvio HTTP 200; una solicitud obtuvo las cabeceras en 421 ms.
Este tiempo incluye condiciones de red del entorno de analisis y no es un
TTFB medido en el navegador de un visitante ni un percentil de usuarios reales.

## Recursos publicados verificados

| Recurso | Bytes recibidos sin compresion | gzip calculado localmente |
| --- | ---: | ---: |
| `/assets/index-vY-ulSJT.js` | 1,029,935 | 313,414 |
| `/assets/index-Cp8X8EBz.css` | 149,213 | 24,445 |
| `/assets/favicon.png` | 784,544 | 767,547 |

Las tres respuestas devolvieron HTTP 200 y `Content-Length` correspondiente
al contenido sin comprimir. No devolvieron `Content-Encoding`, `Cache-Control`,
`ETag` ni `Last-Modified` en las consultas realizadas. La ausencia de una
politica explicita no demuestra que el navegador nunca use cache.

## Prioridades

1. **Alta: compresion de JS y CSS.** Configurar gzip o Brotli en el hosting o
   proxy que realmente sirve la pagina. gzip sobre las mismas respuestas reduce
   JS y CSS combinados de 1,179,148 a 337,859 bytes: ahorro potencial de 841,289
   bytes (71.3%). Es ahorro de transferencia calculado, no de tiempo de render.
2. **Alta: script sincronico de Wompi.** El HTML carga
   `https://checkout.wompi.co/widget.js` sin `async` ni `defer`. Esto bloquea el
   parser hasta resolver el script. Revisar sus consumidores y cargarlo cuando
   se necesite en checkout; validar pagos antes de cambiar el orden de ejecucion.
   Impacto temporal pendiente de traza.
3. **Media: icono grande.** El favicon de 784,544 bytes tambien se declara como
   apple-touch-icon. Preparar archivos con dimensiones apropiadas para cada uso
   y comparar su peso. No se cuantifica ahorro sin generar y verificar variantes.
4. **Media: cache de recursos versionados.** Evaluar cache prolongada e
   `immutable` para nombres con hash. HTML y archivos sin version en el nombre
   necesitan una politica distinta que permita actualizar despliegues.
5. **Por medir: arranque condicionado por paleta.** `src/main.tsx` espera
   `sincronizarPaletaAntesDeMontarReact(15000)` antes de montar React. El helper
   restaura la cache, pero igualmente espera la consulta publica de colores.
   Es una dependencia de red en la ruta de arranque. No implica que la pagina
   tarde siempre 15 segundos: ese es el timeout configurado. Medir con red
   degradada antes de alterar la exigencia de branding actual.

## Aspectos ya presentes

- React 19 y Vite 7; mapas de codigo desactivados en la configuracion de build.
- El registro de paginas usa `import.meta.glob` perezoso; no se propone agregar
  division de rutas que ya existe.
- HeroBanner reserva relacion de aspecto y dimensiones, y prioriza la primera
  imagen. No hay evidencia de CLS medido que justifique modificarlo.
- El bundle desplegado difiere del bundle local observado anteriormente; los
  tamanos de esta auditoria corresponden a los recursos publicados consultados.

## Validacion posterior

Tras cualquier ajuste: verificar compresion y cabeceras en la URL publicada,
probar una nueva version de assets sin cache obsoleta y validar checkout.
Con un navegador de trazas disponible: medir carga fria movil, LCP, CLS,
interacciones para INP y cadenas de red. Inspeccionar accesibilidad en el DOM
renderizado. No asignar una puntuacion Lighthouse hasta ejecutarlo.

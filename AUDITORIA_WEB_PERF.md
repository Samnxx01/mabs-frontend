# Auditoria web-perf de Cloudflare

Fecha: 2026-11-12 (America/Bogota).
URL: https://mabsbygabs.com/public/render/home
Guia: https://github.com/cloudflare/skills/blob/main/skills/web-perf/SKILL.md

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

Estado: implementado y probado localmente; pendiente de desplegar y comprobar
Content-Encoding en la URL publica. No se modifico la configuracion de cache,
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

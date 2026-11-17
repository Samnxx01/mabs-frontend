# MABS: revision de seguridad Cloudflare

Fecha: 2026-11-13, America/Bogota. Guia: skill oficial cloudflare.
Alcance: consultas DNS, solicitudes HEAD a dominios publicos conocidos y lectura
del codigo local. No se alteraron DNS, certificados, cuentas, WAF ni aplicacion.
No se consultaron archivos .env, no hubo pruebas de carga ni pagos.

## Resultado principal

El frontend principal no muestra un proxy de Cloudflare en las consultas:
sus nameservers son Squarespace, devuelve IPs fuera de los rangos publicados
de Cloudflare y no devuelve CF-Ray ni Server: cloudflare.
No se observa una barrera WAF propia de Cloudflare delante de ese recorrido.
Esto no afirma que Azure carezca de otras protecciones.

La API devuelve Server: cloudflare y CF-Ray. Render documenta proteccion DDoS
con Cloudflare incorporada. Es coherente con ese proveedor, pero no acredita
reglas WAF o rate limiting configuradas en una cuenta de Cloudflare de MABS.

## Evidencia publica

| Destino | Resultado observado |
| --- | --- |
| mabsbygabs.com | NS nsd1/2/3/4.squarespacedns.com; A 20.118.56.58 y 13.89.172.7 |
| www.mabsbygabs.com | ENOTFOUND en consultas A/CNAME y HTTPS |
| api.mabsbygabs.com | CNAME server-mabs-1.onrender.com; A 216.24.57.18 y 216.24.57.16 |
| https://mabsbygabs.com/public/render/login | HEAD 200, Cache-Control: no-cache, sin CF-Ray |
| http://mabsbygabs.com/public/render/login | HEAD 301 al mismo path con HTTPS |
| https://api.mabsbygabs.com/api/health | HEAD 200, CF-Ray, Server: cloudflare |
| https://server-mabs-1.onrender.com/api/health | HEAD 200, CF-Ray, Server: cloudflare |
| https://mabsproduction-cpd0ajatdgfgdabf.centralus-01.azurewebsites.net/public/render/login | HEAD 200 |

Las cuatro IPs A anteriores se compararon con https://www.cloudflare.com/ips-v4
y ninguna pertenece a esos rangos. En la API, las cabeceras y la documentacion
de Render tienen mas valor que una clasificacion basada solo en IPs publicadas.

Las conexiones HTTPS realizadas negociaron TLS 1.3 con certificados que el
cliente verifico para su hostname:

- Frontend: DigiCert Inc, vencimiento 2027-04-14 UTC.
- API: Google Trust Services, vencimiento 2027-01-14 UTC.
- Render directo: Google Trust Services, vencimiento 2026-12-20 UTC.
- Azure directo: Microsoft Corporation, vencimiento 2027-01-21 UTC.

No se probaron todas las versiones TLS ni suites criptograficas. Esto tampoco
permite conocer el modo Full (strict) de una cuenta de Cloudflare.

## Hallazgos y prioridad

### Alta: determinar y proteger todo el recorrido

El arranque de Azure usa BACKEND_ORIGIN y su fallback es el dominio onrender.
Agregar un WAF al dominio api.mabsbygabs.com no protegeria por si solo ese salto
si Azure continua enviando trafico directamente a onrender.

Accion: definir los dominios que deben pasar por una zona Cloudflare propia,
documentar el destino efectivo de Azure y preparar el onboarding DNS conservando
MX, TXT de correo/verificacion y DNSSEC. Confirmar certificados del origen
antes de configurar Full (strict). No migrar nameservers a ciegas.

### Alta: las direcciones alternativas del origen responden

Azure directo y Render directo respondieron. Si se agregan reglas solamente
en el dominio propio, esas rutas alternativas pueden quedar fuera de ellas.
No se demostro acceso a datos privados ni bypass de autenticacion.

Accion: revisar restricciones de acceso disponibles en Azure/Render y disenar
la autenticacion de los saltos entre proxies. No confiar exclusivamente en Host,
Origin, Referer o la existencia de una cabecera CF-* enviada por un cliente.
Cloudflare documenta alternativas de restriccion y autenticacion del origen;
su aplicabilidad depende del hosting y del flujo de Wompi.

### Alta: comprobar el estado real de rate limiting

El codigo monta limitadores de login por IP, fallos por cuenta e IP+cuenta,
registro y recuperacion. Su activacion exige que estado, tope y ventana esten
guardados. Sin esa configuracion no limitan. No se consulto la DB ni el panel,
por lo que no se afirma que esten activos o apagados en produccion.

MemoryStore mantiene contadores por proceso; no los comparte entre replicas.
Ademas, trust proxy=1 debe contrastarse con Azure, Render y cualquier proxy
nuevo para que req.ip represente al visitante correcto. No se probo suplantacion.

Accion: revisar parametrizacion y telemetria; definir limites con trafico real.
Combinar limites de borde por IP con limites de aplicacion por cuenta. No fijar
umbrales definitivos sin revisar volumen, NAT y reintentos legitimos.

### Media: cabeceras del documento frontend

La respuesta del login no devolvio HSTS, CSP, X-Content-Type-Options,
X-Frame-Options, Referrer-Policy ni Permissions-Policy entre las cabeceras
consultadas. La API si devuelve HSTS, nosniff, SAMEORIGIN, Referrer-Policy
y una CSP restrictiva para JSON.

Accion: preparar las cabeceras del servidor del frontend. Antes de imponer CSP,
inventariar Google, Wompi, Turnstile y New Relic y comenzar con Report-Only.
Evaluar HSTS sin includeSubDomains/preload hasta comprobar todos los subdominios.

### Baja: decidir si se soporta www

www no resolvio durante la revision. Si se usa en enlaces o en el widget,
configurar DNS, certificado y redireccion canonica; si no se usa, mantener el
dominio raiz como unico dominio publicado. No implica una vulnerabilidad por si solo.

## Reglas preparables despues de confirmar zona, proxy y plan

Ejemplo de filtro de rate limiting para login, sin aplicar ni asignar umbrales:

```text
(http.host in {"mabsbygabs.com" "api.mabsbygabs.com"}
 and http.request.method eq "POST"
 and http.request.uri.path in {"/api/login/cliente" "/api/login/google"})
```

Crear grupos separados para /api/registro/client y
/api/recuperacion/seguridad/password/todos, con limites derivados de sus usos.
La disponibilidad de reglas, contadores y acciones depende del plan.

No imponer un Challenge Page a todo /api: devuelve HTML y puede romper fetch
de la SPA. Los webhooks /api/wompi/webhook y /api/productos/webhook requieren
tratamiento especifico y firma en el backend, no CAPTCHA interactivo. La firma
es estricta por defecto en el codigo; no se inspecciono su valor desplegado.
Socket.IO necesita conservar handshake HTTP y upgrade WebSocket. Cualquier
excepcion WAF debe ser acotada, sin omitir autenticacion de la aplicacion.

## Plan de cierre

1. Confirmar zona/plan en la cuenta y el recorrido real. No hay conexion al panel
   de Cloudflare en esta sesion; no se conocen reglas ni eventos activos.
2. Preparar proxy, certificados y proteccion del origen en pruebas; documentar
   rollback y preservar correo/DNSSEC. Probar acceso, registro y recuperacion.
3. Revisar estado de limitadores e IP real; simular umbrales en entorno de prueba.
4. Preparar reglas WAF y de rate limiting para los endpoints exactos. Validar
   webhooks con firmas de prueba y reconexion Socket.IO.
5. Activar gradualmente con monitoreo de bloqueos, 403/429 y falsos positivos.

Estado: diagnostico pasivo completado; cambios de infraestructura no aplicados.
No es una prueba de penetracion, una garantia de ausencia de vulnerabilidades
ni una certificacion del WAF de la cuenta.

## Fuentes

- Skill: https://github.com/cloudflare/skills/blob/main/skills/cloudflare/SKILL.md
- Proxy DNS: https://developers.cloudflare.com/dns/proxy-status/
- Origen: https://developers.cloudflare.com/fundamentals/security/protect-your-origin-server/
- DDoS de Render: https://render.com/docs/ddos-protection
- Rate limiting: https://developers.cloudflare.com/waf/rate-limiting-rules/
- Full (strict): https://developers.cloudflare.com/ssl/origin-configuration/ssl-modes/full-strict/
- Challenges y APIs: https://developers.cloudflare.com/cloudflare-challenges/challenge-types/challenge-pages/
- Codigo local: scripts/azure-startup.sh (frontend); src/app.js,
  src/routes/registerUsuariosRoutes.js, src/middlewares/rate-limit/rateLimiters.js,
  src/helpers/seguridad/configSeguridadRuntime.js y
  src/middlewares/wompi/verificarFirmawompi.js (backend).

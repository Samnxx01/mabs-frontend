# Parámetros de navegación

La SPA conserva su ubicación operativa en `history.state.masked`, compatible con el React Router instalado. La barra de direcciones muestra la ruta sin query. El contexto se conserva al navegar, recargar y usar Atrás/Adelante.

## Flujos cubiertos

- Registro: rol de invitado en estado de navegación.
- Activación de cuentas: nombre, resultado y destino de retorno.
- Recuperación de contraseña: query de recuperación y token de `/recuperar/:token`.
- Membresía: invitación de `/membresia/pago/:token`, renovación, correo y contexto de compra.
- Wompi: referencia, identificador de transacción y parámetros del retorno, también en fragmentos.
- Catálogo: categoría, búsqueda y filtros.
- Administración y Gobernanza: acciones, pestañas y referencias recibidas por query.

Los consumidores que leían directamente `window.location.search/hash` ahora usan `getNavigationSearch()` y `getNavigationHash()`. Los componentes que usan los hooks de React Router conservan su comportamiento.

## Límites

Este cambio oculta los datos en la barra del navegador; no cifra el historial ni sustituye validaciones del backend. Los parámetros de solicitudes API y enlaces externos necesarios para protocolos de pago/correo se conservan. Un enlace externo recibido se procesa y después se oculta al iniciar la SPA; la primera petición al servidor todavía contiene ese enlace original.

Para compartir una invitación, recuperación o atribución se debe usar el enlace generado para ese flujo: copiar la dirección limpia no copia su contexto interno.

## Verificación

Se probaron con el historial real de React Router: entrada por enlace, cambios de filtros y acciones, estado de navegación, recarga, Atrás/Adelante, limpieza de contexto anterior, retorno Wompi, tokens de recuperación/invitación y rechazo de cambios de origen.

22 pruebas relacionadas aprobadas y compilación Vite correcta. No se desplegó ni se modificaron configuraciones de producción como parte de este ajuste.

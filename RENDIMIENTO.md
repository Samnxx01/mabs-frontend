# Reglas de velocidad, consumo de servidor y estabilidad (frontend)

Aplican a todo código nuevo o modificado de `mabs-frontend`. Complementan `../AGENTS.md`.
Las del backend están en `../server-mabs/RENDIMIENTO.md`.

## Parámetros

Valores iniciales propuestos, no medidos en este proyecto. Ajustarlos aquí cuando haya mediciones.
Los límites de paginación deben coincidir con los del backend.

| Parámetro | Valor |
|---|---|
| `LIMITE_PAGINA_DEFECTO` | 50 |
| `LIMITE_PAGINA_MAXIMO` | 200 |
| `DEBOUNCE_BUSQUEDA` | 300 ms |
| `TIMEOUT_PETICION` | 30 s (consultas; no escrituras ni descargas) |
| `REINTENTOS_LECTURA` | 2, con espera creciente |
| `TTL_CACHE_DEFECTO` | 30 s |

## Velocidad

- Listas grandes: paginadas o virtualizadas.
- Pantallas y librerías pesadas (ECharts, jsPDF): carga diferida (`lazy` o `import()`).
- Peticiones independientes en paralelo; sin cascadas innecesarias.
- Evitar renders repetidos: estado cerca de donde se usa y contextos sin valores recreados en cada
  render. Memorizar solo donde haya un costo demostrable.

## Consumo de servidor

- No pedir dos veces el mismo dato: reutilizar la caché de services e invalidarla al escribir.
  La llave distingue usuario y tenant, y se limpia al cerrar sesión.
- Las búsquedas al escribir usan `DEBOUNCE_BUSQUEDA`.
- Sin consultas periódicas cuando exista un evento de socket. Un evento recarga solo lo afectado.
- No traer listados completos para filtrar o contar en el navegador.

## Estabilidad

- Todo efecto limpia timers, listeners y suscripciones de socket.
- Cancelar o descartar respuestas obsoletas al cambiar de filtro o de pantalla.
- Toda pantalla con datos maneja carga, vacío y error.
- Los botones que escriben se bloquean mientras la petición está en curso.
- Reintentar solo lecturas. Nunca repetir solo un pago o una creación.
- Las peticiones HTTP pasan por `services`, no por componentes.

## Límites

- Optimizar no autoriza a quitar validaciones ni permisos.
- No cambiar contratos públicos, reglas de negocio ni el aspecto de las pantallas.

## Cómo se comprueba

- Antes de optimizar: indicar archivo, línea y cómo se midió.
- Después: comparar con la misma medida (peticiones, renders, tamaño del bundle) y correr
  `npm run lint` y `npm run validate:layers`. Sin medición, decir que la mejora es esperada.

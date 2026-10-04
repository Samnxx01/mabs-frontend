/**
 * Suprime la redirección al inicio de `LayoutRoutes` mientras una pantalla ejecuta una operación que
 * cambia herencias/reglas en el servidor (p. ej. «Sincronizar»). Esas operaciones emiten eventos de
 * gobernanza que recargan las rutas autorizadas; si en ese instante la ruta actual aún no figura
 * (el servidor está recalculando), el router expulsaba al usuario y le hacía perder el formulario.
 *
 * Los eventos del servidor llegan por socket DESPUÉS de que responde la petición, por eso la guardia
 * se mantiene unos segundos extra tras terminar la operación.
 */
const GRACIA_POST_OPERACION_MS = 10_000;

let operacionesActivas = 0;
let suprimidaHasta = 0;

export const redireccionRutasSuprimida = (): boolean =>
  operacionesActivas > 0 || Date.now() < suprimidaHasta;

/** Envuelve una operación async para que, mientras corre y unos segundos después, no haya redirección. */
export const conGuardiaRedireccion = <A extends unknown[], R>(
  operacion: (...args: A) => Promise<R>,
): ((...args: A) => Promise<R>) => async (...args: A): Promise<R> => {
  operacionesActivas += 1;
  try {
    return await operacion(...args);
  } finally {
    operacionesActivas -= 1;
    suprimidaHasta = Date.now() + GRACIA_POST_OPERACION_MS;
  }
};

/**
 * Abre la ventana de gracia sin envolver una operación: para pantallas que ya terminaron su petición
 * y están a punto de emitir `admin-routes-updated` (p. ej. crear/editar una ruta en Gestión de Rutas).
 */
export const iniciarGraciaRedireccion = (): void => {
  suprimidaHasta = Date.now() + GRACIA_POST_OPERACION_MS;
};

/** Espera tras la gracia antes de volver a verificar si la ruta actual sigue sin identificarse. */
export const REVERIFICACION_TRAS_GRACIA_MS = GRACIA_POST_OPERACION_MS + 500;

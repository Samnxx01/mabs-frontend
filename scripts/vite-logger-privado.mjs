import '../src/app/observability/instalarConsolaPrivada.js';

/** Vite escribe tambien fuera de console: usar este logger evita imprimir sus URLs y stacks. */
export function crearLoggerVitePrivado() {
  const errores = new WeakSet();
  return {
    hasWarned: false,
    info(mensaje) { console.info('[VITE]', mensaje); },
    warn(mensaje) { this.hasWarned = true; console.warn('[VITE]', mensaje); },
    warnOnce(mensaje) { this.warn(mensaje); },
    error(mensaje, opciones = {}) {
      this.hasWarned = true;
      if (opciones.error && typeof opciones.error === 'object') errores.add(opciones.error);
      console.error('[VITE]', mensaje);
    },
    clearScreen() {},
    hasErrorLogged(error) { return Boolean(error && typeof error === 'object' && errores.has(error)); },
  };
}

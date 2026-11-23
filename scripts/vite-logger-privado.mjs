/** Logger del proceso de compilacion. No instala el logger de sesiones del navegador. */
export function sanearDiagnosticoBuild(mensaje, entorno = process.env) {
  let texto = String(mensaje ?? '');
  for (const [clave, valor] of Object.entries(entorno)) {
    if (/SECRET|TOKEN|PASSWORD|CREDENTIAL|CONNECTION|(?:API|PRIVATE|ACCESS)_?KEY|MONGODB_URI/i.test(clave) && typeof valor === 'string' && valor.length >= 4) {
      texto = texto.split(valor).join('[SECRETO]');
    }
  }
  return texto.replace(/https?:\/\/[^\s"'<>]+/gi, '[URL]')
    .replace(/Bearer\s+[A-Za-z0-9_.:\/-]+/gi, 'Bearer [SECRETO]')
    .replace(/((?:password|token|secret|api[_-]?key)\s*[=:]\s*)[^\s,;]+/gi, '$1[SECRETO]');
}

export function crearLoggerVitePrivado(destino = console) {
  const errores = new WeakSet();
  const avisos = new Set();
  return {
    hasWarned: false,
    info(mensaje) { destino.info('[VITE]', sanearDiagnosticoBuild(mensaje)); },
    warn(mensaje) { this.hasWarned = true; destino.warn('[VITE]', sanearDiagnosticoBuild(mensaje)); },
    warnOnce(mensaje) { if (!avisos.has(mensaje)) { avisos.add(mensaje); this.warn(mensaje); } },
    error(mensaje, opciones = {}) {
      this.hasWarned = true;
      if (opciones.error && typeof opciones.error === 'object') errores.add(opciones.error);
      destino.error('[VITE]', sanearDiagnosticoBuild(mensaje));
    },
    clearScreen() {},
    hasErrorLogged(error) { return Boolean(error && typeof error === 'object' && errores.has(error)); },
  };
}
